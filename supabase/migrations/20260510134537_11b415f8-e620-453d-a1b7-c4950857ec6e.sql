-- Payoneer orders table
CREATE TABLE public.payoneer_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  user_email TEXT NOT NULL,
  user_name TEXT,
  
  -- What was purchased
  item_type TEXT NOT NULL CHECK (item_type IN ('subscription_plan', 'course', 'service', 'one_time')),
  item_ref_id UUID,
  item_code TEXT,
  description TEXT,
  
  -- Money
  amount_cents BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  
  -- Mode
  mode TEXT NOT NULL DEFAULT 'one_time' CHECK (mode IN ('one_time', 'subscription')),
  billing_interval TEXT CHECK (billing_interval IN ('month', 'year')),
  
  -- Status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'refunded', 'cancelled')),
  
  -- Payoneer references
  payoneer_session_id TEXT,
  payoneer_payment_id TEXT,
  payoneer_customer_id TEXT,
  payoneer_customer_token TEXT,
  payoneer_subscription_id TEXT,
  
  -- Environment
  environment TEXT NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'live')),
  
  -- URLs
  checkout_url TEXT,
  
  -- Linked resources
  related_subscription_order_id UUID REFERENCES public.subscription_orders(id) ON DELETE SET NULL,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_payoneer_orders_user ON public.payoneer_orders(user_id);
CREATE INDEX idx_payoneer_orders_status ON public.payoneer_orders(status);
CREATE INDEX idx_payoneer_orders_session ON public.payoneer_orders(payoneer_session_id);
CREATE INDEX idx_payoneer_orders_payment ON public.payoneer_orders(payoneer_payment_id);
CREATE INDEX idx_payoneer_orders_subscription ON public.payoneer_orders(payoneer_subscription_id);

ALTER TABLE public.payoneer_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own payoneer orders"
ON public.payoneer_orders FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage payoneer orders"
ON public.payoneer_orders FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_payoneer_orders_updated
BEFORE UPDATE ON public.payoneer_orders
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Payoneer webhook events log
CREATE TABLE public.payoneer_webhook_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id TEXT,
  event_type TEXT NOT NULL,
  environment TEXT NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'live')),
  status TEXT NOT NULL DEFAULT 'processed' CHECK (status IN ('processed', 'failed', 'duplicate')),
  payload JSONB,
  error_message TEXT,
  signature_valid BOOLEAN,
  payoneer_session_id TEXT,
  payoneer_payment_id TEXT,
  related_order_id UUID REFERENCES public.payoneer_orders(id) ON DELETE SET NULL,
  occurred_at TIMESTAMPTZ,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  next_retry_at TIMESTAMPTZ,
  retry_count INT NOT NULL DEFAULT 0,
  retry_exhausted BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX idx_payoneer_webhook_event_id ON public.payoneer_webhook_events(event_id);
CREATE INDEX idx_payoneer_webhook_status ON public.payoneer_webhook_events(status);
CREATE INDEX idx_payoneer_webhook_created ON public.payoneer_webhook_events(created_at DESC);

ALTER TABLE public.payoneer_webhook_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view payoneer webhook events"
ON public.payoneer_webhook_events FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Extend subscription_orders & subscriptions
ALTER TABLE public.subscription_orders
  ADD COLUMN IF NOT EXISTS payment_provider TEXT NOT NULL DEFAULT 'paddle' CHECK (payment_provider IN ('paddle', 'payoneer', 'manual')),
  ADD COLUMN IF NOT EXISTS payoneer_subscription_id TEXT,
  ADD COLUMN IF NOT EXISTS payoneer_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS payoneer_customer_token TEXT;

CREATE INDEX IF NOT EXISTS idx_sub_orders_payoneer_sub ON public.subscription_orders(payoneer_subscription_id);

-- subscriptions table (if exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='subscriptions') THEN
    EXECUTE 'ALTER TABLE public.subscriptions
      ADD COLUMN IF NOT EXISTS payment_provider TEXT NOT NULL DEFAULT ''paddle'',
      ADD COLUMN IF NOT EXISTS payoneer_subscription_id TEXT,
      ADD COLUMN IF NOT EXISTS payoneer_customer_id TEXT,
      ADD COLUMN IF NOT EXISTS payoneer_customer_token TEXT';
  END IF;
END $$;