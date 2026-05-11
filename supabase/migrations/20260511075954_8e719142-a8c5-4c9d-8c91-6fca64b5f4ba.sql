
-- 1. admin_notifications: restrict INSERT to service_role only
DROP POLICY IF EXISTS "System can insert alerts" ON public.admin_notifications;
CREATE POLICY "Service role inserts alerts"
ON public.admin_notifications
FOR INSERT
TO service_role
WITH CHECK (true);

-- 2. course_reviews: revoke SELECT on sensitive columns from anon/authenticated.
-- The public-facing view course_reviews_public exposes only safe columns.
REVOKE SELECT (student_email, student_user_id) ON public.course_reviews FROM anon, authenticated;

-- 3. Convert public views to security_invoker so they enforce caller's RLS
ALTER VIEW public.instructors_public      SET (security_invoker = true);
ALTER VIEW public.course_lessons_public   SET (security_invoker = true);
ALTER VIEW public.course_tutors_public    SET (security_invoker = true);
ALTER VIEW public.app_settings_public     SET (security_invoker = true);
ALTER VIEW public.course_reviews_public   SET (security_invoker = true);

-- 4. payoneer_accounts: encrypt secrets at rest using vault key
-- Reuse existing handover_encryption_key vault secret.
ALTER TABLE public.payoneer_accounts
  ADD COLUMN IF NOT EXISTS sandbox_api_key_encrypted bytea,
  ADD COLUMN IF NOT EXISTS live_api_key_encrypted    bytea,
  ADD COLUMN IF NOT EXISTS webhook_secret_encrypted  bytea;

DO $$
DECLARE v_key text;
BEGIN
  SELECT decrypted_secret INTO v_key
  FROM vault.decrypted_secrets WHERE name = 'handover_encryption_key' LIMIT 1;

  IF v_key IS NOT NULL THEN
    UPDATE public.payoneer_accounts
       SET sandbox_api_key_encrypted = CASE WHEN sandbox_api_key IS NOT NULL AND length(sandbox_api_key)>0
                                            THEN extensions.pgp_sym_encrypt(sandbox_api_key, v_key) END,
           live_api_key_encrypted    = CASE WHEN live_api_key IS NOT NULL AND length(live_api_key)>0
                                            THEN extensions.pgp_sym_encrypt(live_api_key, v_key) END,
           webhook_secret_encrypted  = CASE WHEN webhook_secret IS NOT NULL AND length(webhook_secret)>0
                                            THEN extensions.pgp_sym_encrypt(webhook_secret, v_key) END;
  END IF;
END $$;

ALTER TABLE public.payoneer_accounts
  DROP COLUMN IF EXISTS sandbox_api_key,
  DROP COLUMN IF EXISTS live_api_key,
  DROP COLUMN IF EXISTS webhook_secret;

-- Helper: get vault key
CREATE OR REPLACE FUNCTION public._get_payoneer_encryption_key()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = vault, public
AS $$
  SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'handover_encryption_key' LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public._get_payoneer_encryption_key() FROM PUBLIC, anon, authenticated;

-- Admin RPC: upsert payoneer account (encrypts secrets)
CREATE OR REPLACE FUNCTION public.admin_upsert_payoneer_account(
  _id uuid,
  _display_name text,
  _merchant_id text,
  _sandbox_api_key text,
  _live_api_key text,
  _webhook_secret text,
  _environment text,
  _currency text,
  _api_base_url text,
  _is_active boolean,
  _is_default boolean,
  _notes text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_key text; v_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admins only';
  END IF;
  v_key := public._get_payoneer_encryption_key();
  IF v_key IS NULL THEN
    RAISE EXCEPTION 'Encryption key not configured';
  END IF;

  IF _is_default THEN
    UPDATE public.payoneer_accounts SET is_default = false WHERE id IS DISTINCT FROM _id;
  END IF;

  IF _id IS NULL THEN
    INSERT INTO public.payoneer_accounts (
      display_name, merchant_id,
      sandbox_api_key_encrypted, live_api_key_encrypted, webhook_secret_encrypted,
      environment, currency, api_base_url, is_active, is_default, notes, created_by
    ) VALUES (
      _display_name, _merchant_id,
      CASE WHEN _sandbox_api_key IS NOT NULL AND length(_sandbox_api_key)>0
           THEN extensions.pgp_sym_encrypt(_sandbox_api_key, v_key) END,
      CASE WHEN _live_api_key IS NOT NULL AND length(_live_api_key)>0
           THEN extensions.pgp_sym_encrypt(_live_api_key, v_key) END,
      CASE WHEN _webhook_secret IS NOT NULL AND length(_webhook_secret)>0
           THEN extensions.pgp_sym_encrypt(_webhook_secret, v_key) END,
      COALESCE(_environment,'sandbox'), COALESCE(_currency,'USD'),
      _api_base_url, COALESCE(_is_active,true), COALESCE(_is_default,false), _notes, auth.uid()
    ) RETURNING id INTO v_id;
  ELSE
    UPDATE public.payoneer_accounts SET
      display_name = _display_name,
      merchant_id  = _merchant_id,
      sandbox_api_key_encrypted = CASE
        WHEN _sandbox_api_key IS NULL THEN sandbox_api_key_encrypted
        WHEN length(_sandbox_api_key)=0 THEN NULL
        ELSE extensions.pgp_sym_encrypt(_sandbox_api_key, v_key) END,
      live_api_key_encrypted = CASE
        WHEN _live_api_key IS NULL THEN live_api_key_encrypted
        WHEN length(_live_api_key)=0 THEN NULL
        ELSE extensions.pgp_sym_encrypt(_live_api_key, v_key) END,
      webhook_secret_encrypted = CASE
        WHEN _webhook_secret IS NULL THEN webhook_secret_encrypted
        WHEN length(_webhook_secret)=0 THEN NULL
        ELSE extensions.pgp_sym_encrypt(_webhook_secret, v_key) END,
      environment = COALESCE(_environment, environment),
      currency    = COALESCE(_currency, currency),
      api_base_url = _api_base_url,
      is_active   = COALESCE(_is_active, is_active),
      is_default  = COALESCE(_is_default, is_default),
      notes       = _notes,
      updated_at  = now()
    WHERE id = _id RETURNING id INTO v_id;
  END IF;
  RETURN v_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_upsert_payoneer_account(uuid,text,text,text,text,text,text,text,text,boolean,boolean,text) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.admin_upsert_payoneer_account(uuid,text,text,text,text,text,text,text,text,boolean,boolean,text) TO authenticated;

-- Admin RPC: reveal a single decrypted secret (admin only)
CREATE OR REPLACE FUNCTION public.admin_reveal_payoneer_secret(_account_id uuid, _field text)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE v_key text; v_enc bytea;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admins only';
  END IF;
  v_key := public._get_payoneer_encryption_key();

  IF _field = 'sandbox_api_key' THEN
    SELECT sandbox_api_key_encrypted INTO v_enc FROM public.payoneer_accounts WHERE id = _account_id;
  ELSIF _field = 'live_api_key' THEN
    SELECT live_api_key_encrypted INTO v_enc FROM public.payoneer_accounts WHERE id = _account_id;
  ELSIF _field = 'webhook_secret' THEN
    SELECT webhook_secret_encrypted INTO v_enc FROM public.payoneer_accounts WHERE id = _account_id;
  ELSE
    RAISE EXCEPTION 'Invalid field';
  END IF;

  IF v_enc IS NULL THEN RETURN NULL; END IF;
  RETURN extensions.pgp_sym_decrypt(v_enc, v_key);
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_reveal_payoneer_secret(uuid,text) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.admin_reveal_payoneer_secret(uuid,text) TO authenticated;
