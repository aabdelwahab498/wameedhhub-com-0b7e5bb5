-- ============== Campaign expenses ==============
CREATE TABLE public.campaign_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.ad_campaigns(id) ON DELETE SET NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'usd',
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  category TEXT NOT NULL DEFAULT 'ads',
  description TEXT,
  receipt_url TEXT,
  recorded_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_campaign_expenses_campaign ON public.campaign_expenses(campaign_id);
CREATE INDEX idx_campaign_expenses_date ON public.campaign_expenses(expense_date DESC);

ALTER TABLE public.campaign_expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage campaign expenses" ON public.campaign_expenses
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Campaign managers view their expenses" ON public.campaign_expenses
  FOR SELECT TO authenticated
  USING (campaign_id IN (SELECT id FROM public.ad_campaigns WHERE manager_id = auth.uid()));

CREATE TRIGGER trg_campaign_expenses_updated
  BEFORE UPDATE ON public.campaign_expenses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============== Member monthly subscriptions (fixed) ==============
CREATE TABLE public.member_monthly_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  monthly_amount_cents INTEGER NOT NULL DEFAULT 0 CHECK (monthly_amount_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'usd',
  active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.member_monthly_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage subscriptions" ON public.member_monthly_subscriptions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members view own subscription" ON public.member_monthly_subscriptions
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TRIGGER trg_member_subs_updated
  BEFORE UPDATE ON public.member_monthly_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============== Member contributions (subscription payments + voluntary) ==============
CREATE TYPE public.contribution_type AS ENUM ('subscription', 'voluntary');
CREATE TYPE public.contribution_status AS ENUM ('pending', 'paid', 'waived');

CREATE TABLE public.member_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  contribution_type public.contribution_type NOT NULL DEFAULT 'subscription',
  period_month DATE NOT NULL, -- first day of the month e.g. 2026-04-01
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'usd',
  status public.contribution_status NOT NULL DEFAULT 'pending',
  paid_at TIMESTAMPTZ,
  notes TEXT,
  recorded_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_member_contrib_user_period ON public.member_contributions(user_id, period_month DESC);

ALTER TABLE public.member_contributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage contributions" ON public.member_contributions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members view own contributions" ON public.member_contributions
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Members add voluntary contributions" ON public.member_contributions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND contribution_type = 'voluntary');

CREATE TRIGGER trg_member_contrib_updated
  BEFORE UPDATE ON public.member_contributions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============== Monthly profit distributions ==============
CREATE TYPE public.payout_status AS ENUM ('pending', 'paid');

CREATE TABLE public.monthly_profit_distributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  period_month DATE NOT NULL,
  tasks_completed INTEGER NOT NULL DEFAULT 0,
  share_percentage NUMERIC(6,3) NOT NULL DEFAULT 0,
  amount_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'usd',
  status public.payout_status NOT NULL DEFAULT 'pending',
  paid_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, period_month)
);
CREATE INDEX idx_payouts_period ON public.monthly_profit_distributions(period_month DESC);

ALTER TABLE public.monthly_profit_distributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage payouts" ON public.monthly_profit_distributions
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members view own payouts" ON public.monthly_profit_distributions
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TRIGGER trg_payouts_updated
  BEFORE UPDATE ON public.monthly_profit_distributions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============== RPC: monthly finance summary (admin) ==============
CREATE OR REPLACE FUNCTION public.admin_monthly_finance_summary(_period_month DATE)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_month_start DATE := date_trunc('month', _period_month)::date;
  v_month_end DATE := (date_trunc('month', _period_month) + interval '1 month')::date;
  v_revenue_cents BIGINT;
  v_expenses_cents BIGINT;
  v_contributions_cents BIGINT;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admins only';
  END IF;

  SELECT COALESCE(SUM(amount), 0) INTO v_revenue_cents
  FROM public.payments
  WHERE status = 'succeeded'
    AND created_at >= v_month_start AND created_at < v_month_end;

  SELECT COALESCE(SUM(amount_cents), 0) INTO v_expenses_cents
  FROM public.campaign_expenses
  WHERE expense_date >= v_month_start AND expense_date < v_month_end;

  SELECT COALESCE(SUM(amount_cents), 0) INTO v_contributions_cents
  FROM public.member_contributions
  WHERE status = 'paid'
    AND period_month >= v_month_start AND period_month < v_month_end;

  RETURN jsonb_build_object(
    'period_month', v_month_start,
    'revenue_cents', v_revenue_cents,
    'expenses_cents', v_expenses_cents,
    'contributions_cents', v_contributions_cents,
    'net_profit_cents', v_revenue_cents - v_expenses_cents
  );
END;
$$;

-- ============== RPC: compute task-based profit shares for a month ==============
CREATE OR REPLACE FUNCTION public.admin_generate_monthly_payouts(_period_month DATE)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_month_start DATE := date_trunc('month', _period_month)::date;
  v_month_end DATE := (date_trunc('month', _period_month) + interval '1 month')::date;
  v_total_tasks INTEGER;
  v_summary jsonb;
  v_net_profit BIGINT;
  r RECORD;
  v_share NUMERIC;
  v_amount BIGINT;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admins only';
  END IF;

  v_summary := public.admin_monthly_finance_summary(_period_month);
  v_net_profit := (v_summary->>'net_profit_cents')::bigint;

  IF v_net_profit <= 0 THEN
    -- Clear pending payouts for the month
    DELETE FROM public.monthly_profit_distributions
    WHERE period_month = v_month_start AND status = 'pending';
    RETURN jsonb_build_object('net_profit_cents', v_net_profit, 'distributed', 0);
  END IF;

  SELECT COUNT(*) INTO v_total_tasks
  FROM public.tasks
  WHERE status = 'done'
    AND assigned_to IS NOT NULL
    AND completed_at >= v_month_start AND completed_at < v_month_end;

  IF v_total_tasks = 0 THEN
    RETURN jsonb_build_object('net_profit_cents', v_net_profit, 'distributed', 0, 'reason', 'no_tasks');
  END IF;

  FOR r IN
    SELECT assigned_to AS user_id, COUNT(*)::int AS tasks_done
    FROM public.tasks
    WHERE status = 'done'
      AND assigned_to IS NOT NULL
      AND completed_at >= v_month_start AND completed_at < v_month_end
    GROUP BY assigned_to
  LOOP
    v_share := ROUND((r.tasks_done::numeric / v_total_tasks::numeric) * 100, 3);
    v_amount := FLOOR(v_net_profit * (r.tasks_done::numeric / v_total_tasks::numeric));

    INSERT INTO public.monthly_profit_distributions
      (user_id, period_month, tasks_completed, share_percentage, amount_cents, status)
    VALUES (r.user_id, v_month_start, r.tasks_done, v_share, v_amount, 'pending')
    ON CONFLICT (user_id, period_month) DO UPDATE
      SET tasks_completed = EXCLUDED.tasks_completed,
          share_percentage = EXCLUDED.share_percentage,
          amount_cents = CASE WHEN public.monthly_profit_distributions.status = 'paid'
                              THEN public.monthly_profit_distributions.amount_cents
                              ELSE EXCLUDED.amount_cents END,
          updated_at = now();
  END LOOP;

  RETURN jsonb_build_object('net_profit_cents', v_net_profit, 'total_tasks', v_total_tasks);
END;
$$;