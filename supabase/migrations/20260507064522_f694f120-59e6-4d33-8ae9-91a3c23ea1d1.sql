
ALTER TABLE public.team_member_wallets ADD COLUMN IF NOT EXISTS instapay_link text;

CREATE OR REPLACE FUNCTION public.upsert_team_wallet(
  _wallet_id uuid,
  _user_id uuid,
  _wallet_type wallet_type,
  _account_number text,
  _label text DEFAULT NULL,
  _bank_name text DEFAULT NULL,
  _swift_code text DEFAULT NULL,
  _holder_name text DEFAULT NULL,
  _is_primary boolean DEFAULT false,
  _instapay_link text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
  v_key text;
  v_encrypted bytea;
  v_last_four text;
BEGIN
  IF _user_id <> auth.uid() AND NOT has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  v_key := current_setting('app.wallet_encryption_key', true);
  IF v_key IS NULL OR v_key = '' THEN
    v_key := 'wameedh_default_wallet_key_change_me';
  END IF;

  v_encrypted := pgp_sym_encrypt(_account_number, v_key);
  v_last_four := right(regexp_replace(_account_number, '\s+', '', 'g'), 4);

  IF _is_primary THEN
    UPDATE public.team_member_wallets SET is_primary = false WHERE user_id = _user_id;
  END IF;

  IF _wallet_id IS NULL THEN
    INSERT INTO public.team_member_wallets (
      user_id, wallet_type, account_number_encrypted, last_four,
      label, bank_name, swift_code, holder_name, is_primary, instapay_link
    ) VALUES (
      _user_id, _wallet_type, v_encrypted, v_last_four,
      _label, _bank_name, _swift_code, _holder_name, _is_primary, _instapay_link
    ) RETURNING id INTO v_id;
  ELSE
    UPDATE public.team_member_wallets SET
      wallet_type = _wallet_type,
      account_number_encrypted = v_encrypted,
      last_four = v_last_four,
      label = _label,
      bank_name = _bank_name,
      swift_code = _swift_code,
      holder_name = _holder_name,
      is_primary = _is_primary,
      instapay_link = _instapay_link,
      updated_at = now()
    WHERE id = _wallet_id
    RETURNING id INTO v_id;
  END IF;

  RETURN v_id;
END;
$$;
