-- ============================================
-- 1. Add team_member role to app_role enum
-- ============================================
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumlabel = 'team_member' 
    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role')
  ) THEN
    ALTER TYPE public.app_role ADD VALUE 'team_member';
  END IF;
END $$;

-- ============================================
-- 2. Enable pgcrypto for encryption
-- ============================================
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ============================================
-- 3. Store encryption key in Vault
-- ============================================
DO $$
DECLARE
  v_key_exists boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM vault.secrets WHERE name = 'team_wallet_encryption_key'
  ) INTO v_key_exists;
  
  IF NOT v_key_exists THEN
    PERFORM vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'base64'),
      'team_wallet_encryption_key',
      'Encryption key for team member wallet sensitive data'
    );
  END IF;
END $$;

-- ============================================
-- 4. Helper: get encryption key from vault
-- ============================================
CREATE OR REPLACE FUNCTION public._get_wallet_encryption_key()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = vault, public
AS $$
  SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'team_wallet_encryption_key' LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public._get_wallet_encryption_key() FROM PUBLIC, anon, authenticated;

-- ============================================
-- 5. team_member_profiles table (non-sensitive contact info)
-- ============================================
CREATE TABLE IF NOT EXISTS public.team_member_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  full_name text,
  gmail text NOT NULL,
  phone text,
  whatsapp text,
  notes text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.team_member_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage team profiles"
  ON public.team_member_profiles FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members view own profile"
  ON public.team_member_profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Members update own profile"
  ON public.team_member_profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE TRIGGER trg_team_profiles_updated_at
  BEFORE UPDATE ON public.team_member_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================
-- 6. wallet_type enum
-- ============================================
DO $$ BEGIN
  CREATE TYPE public.wallet_type AS ENUM (
    'instapay',
    'vodafone_cash',
    'etisalat_cash',
    'orange_cash',
    'we_cash',
    'bank_account',
    'wire_transfer',
    'card'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================
-- 7. team_member_wallets table - sensitive data ENCRYPTED
-- ============================================
CREATE TABLE IF NOT EXISTS public.team_member_wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  wallet_type public.wallet_type NOT NULL,
  label text,
  -- Encrypted account number / IBAN / card number / phone wallet number
  account_number_encrypted bytea NOT NULL,
  -- Last 4 digits stored in clear for display/identification only
  last_four text,
  -- For wire transfers: bank name, SWIFT etc (non-sensitive metadata)
  bank_name text,
  swift_code text,
  holder_name text,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_team_wallets_user ON public.team_member_wallets(user_id);

ALTER TABLE public.team_member_wallets ENABLE ROW LEVEL SECURITY;

-- Admins can list/select metadata (but encrypted column is meaningless without decrypt fn)
CREATE POLICY "Admins manage wallets"
  ON public.team_member_wallets FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members view own wallets"
  ON public.team_member_wallets FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Members insert own wallets"
  ON public.team_member_wallets FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Members update own wallets"
  ON public.team_member_wallets FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Members delete own wallets"
  ON public.team_member_wallets FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

CREATE TRIGGER trg_team_wallets_updated_at
  BEFORE UPDATE ON public.team_member_wallets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================
-- 8. Encrypt/Decrypt helper functions
-- ============================================

-- Insert wallet with automatic encryption
CREATE OR REPLACE FUNCTION public.upsert_team_wallet(
  _wallet_id uuid,
  _user_id uuid,
  _wallet_type public.wallet_type,
  _account_number text,
  _label text DEFAULT NULL,
  _bank_name text DEFAULT NULL,
  _swift_code text DEFAULT NULL,
  _holder_name text DEFAULT NULL,
  _is_primary boolean DEFAULT false
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_key text;
  v_id uuid;
  v_last_four text;
BEGIN
  -- Authorization: only admin or the wallet owner
  IF NOT (public.has_role(auth.uid(), 'admin') OR auth.uid() = _user_id) THEN
    RAISE EXCEPTION 'Not authorized to manage this wallet';
  END IF;

  IF _account_number IS NULL OR length(trim(_account_number)) < 3 THEN
    RAISE EXCEPTION 'Account number is required';
  END IF;

  v_key := public._get_wallet_encryption_key();
  v_last_four := right(regexp_replace(_account_number, '\s+', '', 'g'), 4);

  IF _wallet_id IS NULL THEN
    INSERT INTO public.team_member_wallets (
      user_id, wallet_type, label, account_number_encrypted, last_four,
      bank_name, swift_code, holder_name, is_primary
    ) VALUES (
      _user_id, _wallet_type, _label,
      extensions.pgp_sym_encrypt(_account_number, v_key),
      v_last_four, _bank_name, _swift_code, _holder_name, _is_primary
    ) RETURNING id INTO v_id;
  ELSE
    UPDATE public.team_member_wallets SET
      wallet_type = _wallet_type,
      label = _label,
      account_number_encrypted = extensions.pgp_sym_encrypt(_account_number, v_key),
      last_four = v_last_four,
      bank_name = _bank_name,
      swift_code = _swift_code,
      holder_name = _holder_name,
      is_primary = _is_primary,
      updated_at = now()
    WHERE id = _wallet_id
    RETURNING id INTO v_id;
  END IF;

  -- Ensure only one primary per user
  IF _is_primary AND v_id IS NOT NULL THEN
    UPDATE public.team_member_wallets
    SET is_primary = false
    WHERE user_id = _user_id AND id <> v_id AND is_primary = true;
  END IF;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_team_wallet(uuid, uuid, public.wallet_type, text, text, text, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upsert_team_wallet(uuid, uuid, public.wallet_type, text, text, text, text, text, boolean) TO authenticated;

-- Decrypt wallet account number (admin or owner only)
CREATE OR REPLACE FUNCTION public.get_wallet_account_number(_wallet_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_key text;
  v_owner uuid;
  v_encrypted bytea;
BEGIN
  SELECT user_id, account_number_encrypted INTO v_owner, v_encrypted
  FROM public.team_member_wallets WHERE id = _wallet_id;

  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'Wallet not found';
  END IF;

  IF NOT (public.has_role(auth.uid(), 'admin') OR auth.uid() = v_owner) THEN
    RAISE EXCEPTION 'Not authorized to view this wallet';
  END IF;

  v_key := public._get_wallet_encryption_key();
  RETURN extensions.pgp_sym_decrypt(v_encrypted, v_key);
END;
$$;

REVOKE ALL ON FUNCTION public.get_wallet_account_number(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_wallet_account_number(uuid) TO authenticated;

-- ============================================
-- 9. Admin helper: list users with their roles, profile, wallet count
-- ============================================
CREATE OR REPLACE FUNCTION public.admin_list_team_members()
RETURNS TABLE (
  user_id uuid,
  email text,
  roles public.app_role[],
  full_name text,
  gmail text,
  phone text,
  whatsapp text,
  active boolean,
  wallet_count bigint,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admins only';
  END IF;

  RETURN QUERY
  SELECT
    u.id,
    u.email::text,
    COALESCE(array_agg(DISTINCT ur.role) FILTER (WHERE ur.role IS NOT NULL), ARRAY[]::public.app_role[]),
    p.full_name,
    p.gmail,
    p.phone,
    p.whatsapp,
    COALESCE(p.active, true),
    (SELECT count(*) FROM public.team_member_wallets w WHERE w.user_id = u.id),
    u.created_at
  FROM auth.users u
  LEFT JOIN public.user_roles ur ON ur.user_id = u.id
  LEFT JOIN public.team_member_profiles p ON p.user_id = u.id
  GROUP BY u.id, u.email, u.created_at, p.full_name, p.gmail, p.phone, p.whatsapp, p.active
  ORDER BY u.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_team_members() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_team_members() TO authenticated;

-- ============================================
-- 10. Admin: assign / remove role
-- ============================================
CREATE OR REPLACE FUNCTION public.admin_set_user_role(_user_id uuid, _role public.app_role, _grant boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admins only';
  END IF;

  IF _grant THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role)
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    DELETE FROM public.user_roles WHERE user_id = _user_id AND role = _role;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_user_role(uuid, public.app_role, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(uuid, public.app_role, boolean) TO authenticated;

-- Add unique constraint for ON CONFLICT to work
DO $$ BEGIN
  ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);
EXCEPTION WHEN duplicate_table THEN NULL; WHEN duplicate_object THEN NULL; END $$;