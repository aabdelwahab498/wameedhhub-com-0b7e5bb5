ALTER TABLE public.manual_payment_methods 
ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'EGP';

CREATE INDEX IF NOT EXISTS idx_manual_payment_methods_type_currency 
ON public.manual_payment_methods(method_type, currency, position) 
WHERE is_active = true;