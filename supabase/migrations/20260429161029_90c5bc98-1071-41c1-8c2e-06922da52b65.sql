
-- 1. Add renewal & coupon fields to subscription_orders
ALTER TABLE public.subscription_orders
  ADD COLUMN IF NOT EXISTS current_period_start TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS next_renewal_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS auto_renew BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS coupon_id UUID,
  ADD COLUMN IF NOT EXISTS coupon_code TEXT,
  ADD COLUMN IF NOT EXISTS discount_amount_cents BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subtotal_amount_cents BIGINT NOT NULL DEFAULT 0;

-- Add 'expired' and 'cancelled' to subscription_order_status if not present
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'expired' AND enumtypid = (SELECT oid FROM pg_type WHERE typname='subscription_order_status')) THEN
    ALTER TYPE public.subscription_order_status ADD VALUE 'expired';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'cancelled' AND enumtypid = (SELECT oid FROM pg_type WHERE typname='subscription_order_status')) THEN
    ALTER TYPE public.subscription_order_status ADD VALUE 'cancelled';
  END IF;
END$$;

-- 2. Create discount coupon types
DO $$ BEGIN
  CREATE TYPE public.coupon_type AS ENUM ('percentage', 'fixed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.coupon_applies_to AS ENUM ('setup', 'monthly', 'both');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. discount_coupons table
CREATE TABLE IF NOT EXISTS public.discount_coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  coupon_type public.coupon_type NOT NULL DEFAULT 'percentage',
  value NUMERIC NOT NULL DEFAULT 0,
  applies_to public.coupon_applies_to NOT NULL DEFAULT 'both',
  allowed_plan_ids UUID[] DEFAULT NULL,
  allowed_market_ids UUID[] DEFAULT NULL,
  max_redemptions INT,
  redemption_count INT NOT NULL DEFAULT 0,
  per_user_limit INT DEFAULT 1,
  starts_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_discount_coupons_code ON public.discount_coupons (code);

ALTER TABLE public.discount_coupons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage coupons"
  ON public.discount_coupons FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Public can view active coupons for validation"
  ON public.discount_coupons FOR SELECT TO anon, authenticated
  USING (active = true);

-- 4. coupon_redemptions table
CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id UUID NOT NULL REFERENCES public.discount_coupons(id) ON DELETE CASCADE,
  subscription_order_id UUID,
  client_user_id UUID,
  client_email TEXT,
  discount_amount_cents BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_coupon ON public.coupon_redemptions (coupon_id);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_user ON public.coupon_redemptions (client_user_id);

ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view all redemptions"
  ON public.coupon_redemptions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Clients view own redemptions"
  ON public.coupon_redemptions FOR SELECT TO authenticated
  USING (client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email'));

CREATE POLICY "Clients create own redemptions"
  ON public.coupon_redemptions FOR INSERT TO authenticated
  WITH CHECK (client_user_id = auth.uid());

-- 5. Invoices
DO $$ BEGIN
  CREATE TYPE public.invoice_status AS ENUM ('draft', 'issued', 'paid', 'void');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  subscription_order_id UUID,
  client_user_id UUID,
  client_email TEXT NOT NULL,
  client_name TEXT,
  currency TEXT NOT NULL DEFAULT 'USD',
  subtotal_cents BIGINT NOT NULL DEFAULT 0,
  discount_cents BIGINT NOT NULL DEFAULT 0,
  total_cents BIGINT NOT NULL DEFAULT 0,
  setup_cents BIGINT NOT NULL DEFAULT 0,
  monthly_cents BIGINT NOT NULL DEFAULT 0,
  billing TEXT,
  plan_name TEXT,
  market_name TEXT,
  coupon_code TEXT,
  status public.invoice_status NOT NULL DEFAULT 'issued',
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  pdf_url TEXT,
  meta JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_invoices_order ON public.invoices (subscription_order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_user ON public.invoices (client_user_id);

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage invoices"
  ON public.invoices FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Clients view own invoices"
  ON public.invoices FOR SELECT TO authenticated
  USING (client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email'));

-- 6. Updated-at triggers
DROP TRIGGER IF EXISTS trg_discount_coupons_updated_at ON public.discount_coupons;
CREATE TRIGGER trg_discount_coupons_updated_at
  BEFORE UPDATE ON public.discount_coupons
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS trg_invoices_updated_at ON public.invoices;
CREATE TRIGGER trg_invoices_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 7. Invoice number generator
CREATE OR REPLACE FUNCTION public.generate_invoice_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_year TEXT := to_char(now(), 'YYYY');
  v_count INT;
  v_num TEXT;
BEGIN
  SELECT count(*) + 1 INTO v_count FROM public.invoices
  WHERE issued_at >= date_trunc('year', now());
  v_num := 'INV-' || v_year || '-' || lpad(v_count::text, 5, '0');
  RETURN v_num;
END;
$$;

-- 8. Validate & apply coupon function
CREATE OR REPLACE FUNCTION public.validate_coupon(
  _code TEXT,
  _plan_id UUID,
  _market_id UUID,
  _setup_cents BIGINT,
  _monthly_cents BIGINT,
  _user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c RECORD;
  v_user_uses INT;
  v_setup_discount BIGINT := 0;
  v_monthly_discount BIGINT := 0;
  v_total_discount BIGINT := 0;
BEGIN
  SELECT * INTO c FROM public.discount_coupons
  WHERE upper(code) = upper(_code) AND active = true;

  IF c.id IS NULL THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'not_found');
  END IF;

  IF c.starts_at IS NOT NULL AND c.starts_at > now() THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'not_started');
  END IF;
  IF c.expires_at IS NOT NULL AND c.expires_at < now() THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'expired');
  END IF;
  IF c.max_redemptions IS NOT NULL AND c.redemption_count >= c.max_redemptions THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'limit_reached');
  END IF;
  IF c.allowed_plan_ids IS NOT NULL AND NOT (_plan_id = ANY(c.allowed_plan_ids)) THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'plan_not_allowed');
  END IF;
  IF c.allowed_market_ids IS NOT NULL AND NOT (_market_id = ANY(c.allowed_market_ids)) THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'market_not_allowed');
  END IF;

  IF _user_id IS NOT NULL AND c.per_user_limit IS NOT NULL THEN
    SELECT count(*) INTO v_user_uses FROM public.coupon_redemptions
    WHERE coupon_id = c.id AND client_user_id = _user_id;
    IF v_user_uses >= c.per_user_limit THEN
      RETURN jsonb_build_object('valid', false, 'reason', 'per_user_limit');
    END IF;
  END IF;

  -- Compute discount
  IF c.applies_to IN ('setup','both') THEN
    IF c.coupon_type = 'percentage' THEN
      v_setup_discount := floor(_setup_cents * c.value / 100);
    ELSE
      v_setup_discount := least(_setup_cents, (c.value*100)::bigint);
    END IF;
  END IF;
  IF c.applies_to IN ('monthly','both') THEN
    IF c.coupon_type = 'percentage' THEN
      v_monthly_discount := floor(_monthly_cents * c.value / 100);
    ELSE
      v_monthly_discount := least(_monthly_cents, (c.value*100)::bigint);
    END IF;
  END IF;
  v_total_discount := v_setup_discount + v_monthly_discount;

  RETURN jsonb_build_object(
    'valid', true,
    'coupon_id', c.id,
    'code', c.code,
    'coupon_type', c.coupon_type,
    'value', c.value,
    'applies_to', c.applies_to,
    'setup_discount_cents', v_setup_discount,
    'monthly_discount_cents', v_monthly_discount,
    'total_discount_cents', v_total_discount
  );
END;
$$;

-- 9. Auto-expire subscriptions function (called by cron later or manually)
CREATE OR REPLACE FUNCTION public.process_subscription_renewals()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expired INT := 0;
  v_renewed INT := 0;
BEGIN
  -- Mark expired subscriptions
  UPDATE public.subscription_orders
  SET status = 'expired', updated_at = now()
  WHERE status = 'active'
    AND current_period_end IS NOT NULL
    AND current_period_end < now()
    AND auto_renew = false;
  GET DIAGNOSTICS v_expired = ROW_COUNT;

  -- For auto_renew = true active subscriptions whose period ended, advance the period
  UPDATE public.subscription_orders
  SET current_period_start = current_period_end,
      current_period_end = CASE WHEN billing = 'yearly'
                                 THEN current_period_end + interval '1 year'
                                 ELSE current_period_end + interval '1 month' END,
      next_renewal_at = CASE WHEN billing = 'yearly'
                              THEN current_period_end + interval '1 year'
                              ELSE current_period_end + interval '1 month' END,
      updated_at = now()
  WHERE status = 'active'
    AND auto_renew = true
    AND current_period_end IS NOT NULL
    AND current_period_end < now();
  GET DIAGNOSTICS v_renewed = ROW_COUNT;

  -- Notify admins about subscriptions expiring within 3 days (no duplicate within 24h)
  INSERT INTO public.notifications (type, title, body, link)
  SELECT 'system',
         'Subscription expiring soon',
         coalesce(s.client_name, s.client_email) || ' • expires ' || to_char(s.current_period_end, 'YYYY-MM-DD'),
         '/admin/subscriptions'
  FROM public.subscription_orders s
  WHERE s.status = 'active'
    AND s.current_period_end BETWEEN now() AND now() + interval '3 days'
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.body LIKE '%' || s.client_email || '%'
        AND n.title = 'Subscription expiring soon'
        AND n.created_at > now() - interval '24 hours'
    );

  RETURN jsonb_build_object('expired', v_expired, 'renewed', v_renewed);
END;
$$;

-- 10. When activating a subscription, set period dates if missing
CREATE OR REPLACE FUNCTION public.set_subscription_period_on_activation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'active' AND (OLD.status IS NULL OR OLD.status <> 'active') THEN
    IF NEW.activated_at IS NULL THEN NEW.activated_at := now(); END IF;
    IF NEW.current_period_start IS NULL THEN NEW.current_period_start := now(); END IF;
    IF NEW.current_period_end IS NULL THEN
      NEW.current_period_end := CASE WHEN NEW.billing = 'yearly'
                                       THEN now() + interval '1 year'
                                       ELSE now() + interval '1 month' END;
    END IF;
    IF NEW.next_renewal_at IS NULL THEN
      NEW.next_renewal_at := NEW.current_period_end;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_subscription_period ON public.subscription_orders;
CREATE TRIGGER trg_subscription_period
  BEFORE UPDATE ON public.subscription_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_subscription_period_on_activation();
