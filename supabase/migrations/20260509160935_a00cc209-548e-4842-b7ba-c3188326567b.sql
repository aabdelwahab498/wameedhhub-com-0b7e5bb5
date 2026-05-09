CREATE TABLE IF NOT EXISTS public.auth_resend_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  ok BOOLEAN NOT NULL DEFAULT true,
  reason TEXT,
  ip TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auth_resend_attempts_email_time
  ON public.auth_resend_attempts (email, created_at DESC);

ALTER TABLE public.auth_resend_attempts ENABLE ROW LEVEL SECURITY;

-- No policies for anon/authenticated → only service_role (used by edge function) can read/write.
-- Admins can read for diagnostics.
CREATE POLICY "Admins can read resend attempts"
ON public.auth_resend_attempts
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));