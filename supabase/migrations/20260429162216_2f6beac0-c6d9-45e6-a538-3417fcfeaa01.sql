-- Phase 4: Analytics, Notifications Center & Advanced Admin Controls

-- 1) Extend notification_type enum to support client-targeted notifications
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid WHERE t.typname='notification_type' AND e.enumlabel='client_message') THEN
    ALTER TYPE notification_type ADD VALUE 'client_message';
  END IF;
END $$;

-- 2) Add target_user_id to notifications so we can deliver to specific clients (NULL = admin broadcast, existing behavior)
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS target_user_id uuid,
  ADD COLUMN IF NOT EXISTS target_email text;

CREATE INDEX IF NOT EXISTS idx_notifications_target_user ON public.notifications(target_user_id) WHERE target_user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_target_email ON public.notifications(target_email) WHERE target_email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_created ON public.notifications(created_at DESC);

-- Allow clients to view & mark read their own notifications
DROP POLICY IF EXISTS "Clients view own notifications" ON public.notifications;
CREATE POLICY "Clients view own notifications" ON public.notifications
  FOR SELECT TO authenticated
  USING (target_user_id = auth.uid() OR target_email = (auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS "Clients update own notifications" ON public.notifications;
CREATE POLICY "Clients update own notifications" ON public.notifications
  FOR UPDATE TO authenticated
  USING (target_user_id = auth.uid() OR target_email = (auth.jwt() ->> 'email'))
  WITH CHECK (target_user_id = auth.uid() OR target_email = (auth.jwt() ->> 'email'));

-- 3) Subscription audit trail
CREATE TABLE IF NOT EXISTS public.subscription_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_order_id uuid NOT NULL,
  action text NOT NULL, -- e.g. 'extended', 'cancelled', 'plan_changed', 'refunded', 'reactivated', 'note'
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  performed_by uuid,
  performed_by_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.subscription_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage audit log" ON public.subscription_audit_log
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'))
  WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Clients view own subscription audit" ON public.subscription_audit_log
  FOR SELECT TO authenticated
  USING (subscription_order_id IN (
    SELECT id FROM public.subscription_orders
    WHERE client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email')
  ));

CREATE INDEX IF NOT EXISTS idx_sub_audit_order ON public.subscription_audit_log(subscription_order_id, created_at DESC);

-- 4) Admin functions for subscription lifecycle controls
CREATE OR REPLACE FUNCTION public.admin_extend_subscription(_order_id uuid, _days int, _note text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_old timestamptz; v_new timestamptz;
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF _days = 0 THEN RAISE EXCEPTION 'days must be non-zero'; END IF;

  SELECT current_period_end INTO v_old FROM public.subscription_orders WHERE id=_order_id;
  IF v_old IS NULL THEN v_old := now(); END IF;
  v_new := v_old + (_days || ' days')::interval;

  UPDATE public.subscription_orders
  SET current_period_end = v_new,
      next_renewal_at = v_new,
      expires_at = v_new,
      status = CASE WHEN status = 'expired' THEN 'active'::subscription_order_status ELSE status END,
      updated_at = now()
  WHERE id=_order_id;

  INSERT INTO public.subscription_audit_log(subscription_order_id, action, details, performed_by)
  VALUES (_order_id, 'extended', jsonb_build_object('days',_days,'old_end',v_old,'new_end',v_new,'note',_note), auth.uid());

  RETURN jsonb_build_object('ok',true,'new_end',v_new);
END; $$;

CREATE OR REPLACE FUNCTION public.admin_cancel_subscription(_order_id uuid, _reason text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;

  UPDATE public.subscription_orders
  SET status = 'cancelled'::subscription_order_status,
      cancelled_at = now(),
      auto_renew = false,
      updated_at = now()
  WHERE id=_order_id;

  INSERT INTO public.subscription_audit_log(subscription_order_id, action, details, performed_by)
  VALUES (_order_id, 'cancelled', jsonb_build_object('reason',_reason), auth.uid());

  RETURN jsonb_build_object('ok',true);
END; $$;

CREATE OR REPLACE FUNCTION public.admin_change_subscription_plan(_order_id uuid, _new_plan_id uuid, _note text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_old uuid;
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;

  SELECT plan_id INTO v_old FROM public.subscription_orders WHERE id=_order_id;

  UPDATE public.subscription_orders
  SET plan_id = _new_plan_id, updated_at = now()
  WHERE id=_order_id;

  INSERT INTO public.subscription_audit_log(subscription_order_id, action, details, performed_by)
  VALUES (_order_id, 'plan_changed', jsonb_build_object('old_plan',v_old,'new_plan',_new_plan_id,'note',_note), auth.uid());

  RETURN jsonb_build_object('ok',true);
END; $$;

CREATE OR REPLACE FUNCTION public.admin_reactivate_subscription(_order_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_billing subscription_billing; v_new_end timestamptz;
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;

  SELECT billing INTO v_billing FROM public.subscription_orders WHERE id=_order_id;
  v_new_end := CASE WHEN v_billing='yearly' THEN now()+interval '1 year' ELSE now()+interval '1 month' END;

  UPDATE public.subscription_orders
  SET status='active'::subscription_order_status,
      current_period_start = now(),
      current_period_end = v_new_end,
      next_renewal_at = v_new_end,
      cancelled_at = NULL,
      auto_renew = true,
      updated_at = now()
  WHERE id=_order_id;

  INSERT INTO public.subscription_audit_log(subscription_order_id, action, details, performed_by)
  VALUES (_order_id, 'reactivated', jsonb_build_object('new_end',v_new_end), auth.uid());

  RETURN jsonb_build_object('ok',true,'new_end',v_new_end);
END; $$;

-- 5) Analytics aggregation function (simple & direct)
CREATE OR REPLACE FUNCTION public.admin_revenue_analytics()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE
  v_mrr_cents bigint := 0;
  v_arr_cents bigint := 0;
  v_total_revenue_cents bigint := 0;
  v_active_subs int := 0;
  v_pending_orders int := 0;
  v_total_orders int := 0;
  v_paid_orders int := 0;
  v_monthly jsonb;
  v_top_customers jsonb;
  v_top_plans jsonb;
  v_markets jsonb;
BEGIN
  IF NOT has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;

  -- MRR: sum monthly_amount_cents of active subs (yearly = monthly_amount/12 already; we treat as recurring monthly)
  SELECT
    COALESCE(SUM(CASE WHEN billing='yearly' THEN monthly_amount_cents ELSE monthly_amount_cents END),0),
    COUNT(*)
  INTO v_mrr_cents, v_active_subs
  FROM public.subscription_orders WHERE status='active';

  v_arr_cents := v_mrr_cents * 12;

  -- Total revenue from issued invoices
  SELECT COALESCE(SUM(total_cents),0) INTO v_total_revenue_cents
  FROM public.invoices WHERE status IN ('issued','paid');

  SELECT COUNT(*) INTO v_pending_orders FROM public.subscription_orders WHERE status IN ('pending_payment','awaiting_review');
  SELECT COUNT(*) INTO v_total_orders FROM public.subscription_orders;
  SELECT COUNT(*) INTO v_paid_orders FROM public.subscription_orders WHERE status='active';

  -- Monthly revenue (last 6 months) from invoices
  SELECT COALESCE(jsonb_agg(row_to_json(t) ORDER BY t.month), '[]'::jsonb) INTO v_monthly
  FROM (
    SELECT to_char(date_trunc('month', issued_at),'YYYY-MM') AS month,
           SUM(total_cents)::bigint AS revenue_cents,
           COUNT(*)::int AS invoice_count
    FROM public.invoices
    WHERE issued_at >= now() - interval '6 months'
    GROUP BY 1
  ) t;

  -- Top 5 customers by total spent
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_top_customers
  FROM (
    SELECT client_email,
           MAX(client_name) AS client_name,
           SUM(total_cents)::bigint AS total_spent_cents,
           COUNT(*)::int AS invoice_count
    FROM public.invoices
    WHERE status IN ('issued','paid')
    GROUP BY client_email
    ORDER BY total_spent_cents DESC
    LIMIT 5
  ) t;

  -- Top plans by active subs
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_top_plans
  FROM (
    SELECT p.name_en AS plan_name,
           COUNT(s.*)::int AS subs_count,
           SUM(s.monthly_amount_cents)::bigint AS mrr_cents
    FROM public.subscription_orders s
    JOIN public.pricing_plans p ON p.id = s.plan_id
    WHERE s.status='active'
    GROUP BY p.name_en
    ORDER BY subs_count DESC
    LIMIT 5
  ) t;

  -- Markets distribution
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb) INTO v_markets
  FROM (
    SELECT m.name_en AS market_name,
           m.code AS market_code,
           COUNT(s.*)::int AS subs_count,
           SUM(s.monthly_amount_cents)::bigint AS mrr_cents
    FROM public.subscription_orders s
    JOIN public.pricing_markets m ON m.id = s.market_id
    WHERE s.status='active'
    GROUP BY m.name_en, m.code
    ORDER BY subs_count DESC
  ) t;

  RETURN jsonb_build_object(
    'mrr_cents', v_mrr_cents,
    'arr_cents', v_arr_cents,
    'total_revenue_cents', v_total_revenue_cents,
    'active_subscriptions', v_active_subs,
    'pending_orders', v_pending_orders,
    'total_orders', v_total_orders,
    'conversion_rate', CASE WHEN v_total_orders>0 THEN round((v_paid_orders::numeric / v_total_orders::numeric)*100, 2) ELSE 0 END,
    'monthly_revenue', v_monthly,
    'top_customers', v_top_customers,
    'top_plans', v_top_plans,
    'markets_distribution', v_markets
  );
END; $$;

-- 6) Trigger: notify CLIENT on subscription status changes & invoice issued
CREATE OR REPLACE FUNCTION public.notify_client_on_subscription_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF TG_OP='UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.notifications(type,title,body,link,target_user_id,target_email)
    VALUES (
      'system',
      CASE NEW.status::text
        WHEN 'active' THEN 'تم تفعيل اشتراكك ✓'
        WHEN 'cancelled' THEN 'تم إلغاء اشتراكك'
        WHEN 'expired' THEN 'انتهت صلاحية اشتراكك'
        WHEN 'awaiting_review' THEN 'جاري مراجعة دفعتك'
        ELSE 'تحديث على اشتراكك'
      END,
      'حالة الاشتراك: ' || NEW.status::text,
      '/dashboard',
      NEW.client_user_id,
      NEW.client_email
    );
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_notify_client_sub_change ON public.subscription_orders;
CREATE TRIGGER trg_notify_client_sub_change
AFTER UPDATE ON public.subscription_orders
FOR EACH ROW EXECUTE FUNCTION public.notify_client_on_subscription_change();

CREATE OR REPLACE FUNCTION public.notify_client_on_invoice()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  INSERT INTO public.notifications(type,title,body,link,target_user_id,target_email)
  VALUES (
    'system',
    'فاتورة جديدة: ' || NEW.invoice_number,
    'إجمالي ' || (NEW.total_cents/100.0)::text || ' ' || NEW.currency,
    '/dashboard',
    NEW.client_user_id,
    NEW.client_email
  );
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_notify_client_invoice ON public.invoices;
CREATE TRIGGER trg_notify_client_invoice
AFTER INSERT ON public.invoices
FOR EACH ROW EXECUTE FUNCTION public.notify_client_on_invoice();

-- 7) Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
