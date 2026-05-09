
ALTER TABLE public.pricing_market_prices
  ADD COLUMN IF NOT EXISTS paddle_price_id_monthly text,
  ADD COLUMN IF NOT EXISTS paddle_price_id_yearly text;

ALTER TABLE public.pricing_plans
  DROP COLUMN IF EXISTS paddle_price_id_monthly,
  DROP COLUMN IF EXISTS paddle_price_id_yearly;
