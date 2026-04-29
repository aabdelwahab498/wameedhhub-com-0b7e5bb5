-- Subscription orders: تسجل كل اختيار باقة من العميل
CREATE TYPE public.subscription_order_status AS ENUM (
  'pending_payment', 'awaiting_review', 'active', 'cancelled', 'expired'
);

CREATE TYPE public.subscription_billing AS ENUM ('monthly', 'yearly');

CREATE TABLE public.subscription_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_user_id UUID,
  client_email TEXT NOT NULL,
  client_name TEXT,
  client_phone TEXT,
  plan_id UUID NOT NULL REFERENCES public.pricing_plans(id) ON DELETE RESTRICT,
  market_id UUID NOT NULL REFERENCES public.pricing_markets(id) ON DELETE RESTRICT,
  billing public.subscription_billing NOT NULL DEFAULT 'monthly',
  setup_amount_cents BIGINT NOT NULL DEFAULT 0,
  monthly_amount_cents BIGINT NOT NULL DEFAULT 0,
  total_amount_cents BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  status public.subscription_order_status NOT NULL DEFAULT 'pending_payment',
  payment_proof_id UUID,
  stripe_session_id TEXT,
  payment_id UUID,
  notes TEXT,
  activated_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sub_orders_client ON public.subscription_orders(client_user_id);
CREATE INDEX idx_sub_orders_email ON public.subscription_orders(client_email);
CREATE INDEX idx_sub_orders_status ON public.subscription_orders(status);

ALTER TABLE public.subscription_orders ENABLE ROW LEVEL SECURITY;

-- Admins manage everything
CREATE POLICY "Admins manage subscription orders"
ON public.subscription_orders FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Clients view own orders (by user_id OR by email)
CREATE POLICY "Clients view own orders"
ON public.subscription_orders FOR SELECT TO authenticated
USING (
  client_user_id = auth.uid()
  OR client_email = (auth.jwt() ->> 'email')
);

-- Authenticated users can create their own order
CREATE POLICY "Clients create own orders"
ON public.subscription_orders FOR INSERT TO authenticated
WITH CHECK (
  client_user_id = auth.uid()
  AND status = 'pending_payment'
);

-- Clients can update their own pending order (e.g. attach proof)
CREATE POLICY "Clients update own pending orders"
ON public.subscription_orders FOR UPDATE TO authenticated
USING (client_user_id = auth.uid() AND status IN ('pending_payment', 'awaiting_review'))
WITH CHECK (client_user_id = auth.uid());

-- Trigger: updated_at
CREATE TRIGGER update_subscription_orders_updated_at
BEFORE UPDATE ON public.subscription_orders
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Trigger: notify admin on new order
CREATE OR REPLACE FUNCTION public.notify_new_subscription_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (type, title, body, link)
  VALUES (
    'system',
    'New subscription order',
    coalesce(NEW.client_name, NEW.client_email) || ' selected a plan',
    '/admin/subscriptions'
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_new_subscription_order
AFTER INSERT ON public.subscription_orders
FOR EACH ROW EXECUTE FUNCTION public.notify_new_subscription_order();