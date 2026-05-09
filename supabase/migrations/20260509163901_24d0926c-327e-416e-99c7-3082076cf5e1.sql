-- Server-side rate limiting for failed sign-in attempts (per email + IP)
CREATE TABLE IF NOT EXISTS public.auth_login_attempts (
  id BIGSERIAL PRIMARY KEY,
  email_norm TEXT NOT NULL,
  ip TEXT,
  success BOOLEAN NOT NULL DEFAULT false,
  user_agent TEXT,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auth_login_attempts_email_time
  ON public.auth_login_attempts (email_norm, attempted_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_login_attempts_ip_time
  ON public.auth_login_attempts (ip, attempted_at DESC);

ALTER TABLE public.auth_login_attempts ENABLE ROW LEVEL SECURITY;

-- Only service_role can read/write; deny everyone else
CREATE POLICY "deny all to public on login attempts"
  ON public.auth_login_attempts
  FOR ALL
  TO authenticated, anon
  USING (false)
  WITH CHECK (false);

-- Cleanup helper: keep last 30 days only
CREATE OR REPLACE FUNCTION public.cleanup_old_login_attempts()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.auth_login_attempts
  WHERE attempted_at < now() - interval '30 days';
$$;
