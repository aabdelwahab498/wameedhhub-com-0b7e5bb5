
ALTER TABLE public.pricing_plans
  ADD COLUMN IF NOT EXISTS service_type text NOT NULL DEFAULT 'website';

UPDATE public.pricing_plans SET service_type = 'website' WHERE service_type IS NULL OR service_type = '';

ALTER TABLE public.pricing_plans
  ADD CONSTRAINT pricing_plans_service_type_check
  CHECK (service_type IN ('website','web_app','mobile_app'));

CREATE INDEX IF NOT EXISTS idx_pricing_plans_service_type ON public.pricing_plans(service_type);
