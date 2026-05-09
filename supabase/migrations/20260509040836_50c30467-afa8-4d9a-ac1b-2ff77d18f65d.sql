
ALTER TABLE public.subscription_orders
  DROP COLUMN IF EXISTS stripe_session_id,
  DROP COLUMN IF EXISTS payment_id,
  ADD COLUMN IF NOT EXISTS paddle_subscription_id text UNIQUE,
  ADD COLUMN IF NOT EXISTS paddle_customer_id text,
  ADD COLUMN IF NOT EXISTS payment_environment text,
  ADD COLUMN IF NOT EXISTS renewal_reminder_7_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS renewal_reminder_3_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS renewal_reminder_1_sent_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_sub_orders_paddle_sub ON public.subscription_orders(paddle_subscription_id);
CREATE INDEX IF NOT EXISTS idx_sub_orders_renewal ON public.subscription_orders(next_renewal_at) WHERE status = 'active';
