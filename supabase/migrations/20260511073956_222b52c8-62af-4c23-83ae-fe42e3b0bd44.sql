CREATE TABLE public.payoneer_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  display_name TEXT NOT NULL,
  merchant_id TEXT NOT NULL,
  sandbox_api_key TEXT,
  live_api_key TEXT,
  webhook_secret TEXT,
  environment TEXT NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'live')),
  currency TEXT NOT NULL DEFAULT 'USD',
  api_base_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_default BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_payoneer_accounts_one_default
  ON public.payoneer_accounts(is_default) WHERE is_default = true;

ALTER TABLE public.payoneer_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage payoneer accounts"
ON public.payoneer_accounts FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_payoneer_accounts_updated
BEFORE UPDATE ON public.payoneer_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();