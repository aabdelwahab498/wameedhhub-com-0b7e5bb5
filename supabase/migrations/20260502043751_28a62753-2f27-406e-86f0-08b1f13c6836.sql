
-- Ensure pgcrypto for encryption (lives in extensions schema in Supabase)
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 1. Project kind on projects
DO $$ BEGIN
  CREATE TYPE public.project_kind AS ENUM ('website', 'web_app', 'mobile_app', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS project_kind public.project_kind NOT NULL DEFAULT 'website';

-- 2. Handover encryption key (Vault)
DO $$
DECLARE v_exists boolean;
BEGIN
  SELECT EXISTS(SELECT 1 FROM vault.secrets WHERE name = 'handover_encryption_key') INTO v_exists;
  IF NOT v_exists THEN
    PERFORM vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'handover_encryption_key');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public._get_handover_encryption_key()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = vault, public
AS $$
  SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'handover_encryption_key' LIMIT 1;
$$;

-- 3. Handover packages
CREATE TABLE IF NOT EXISTS public.project_handovers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL UNIQUE REFERENCES public.projects(id) ON DELETE CASCADE,
  welcome_title text NOT NULL DEFAULT 'Your project is ready 🎉',
  welcome_message text,
  version text DEFAULT 'v1.0',
  delivered_by_name text DEFAULT 'WAMEEDH',
  delivered_at timestamptz NOT NULL DEFAULT now(),
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.project_handovers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage handovers" ON public.project_handovers
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Clients view own handover" ON public.project_handovers
  FOR SELECT TO authenticated
  USING (
    is_published = true
    AND project_id IN (
      SELECT id FROM public.projects
      WHERE client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email')
    )
  );

CREATE TRIGGER trg_handovers_updated_at BEFORE UPDATE ON public.project_handovers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 4. Access links
DO $$ BEGIN
  CREATE TYPE public.handover_link_kind AS ENUM ('live_url','admin_panel','app_download','staging','repo','other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.handover_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  handover_id uuid NOT NULL REFERENCES public.project_handovers(id) ON DELETE CASCADE,
  kind public.handover_link_kind NOT NULL DEFAULT 'live_url',
  label text NOT NULL,
  url text NOT NULL,
  description text,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.handover_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage handover links" ON public.handover_links
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Clients view own handover links" ON public.handover_links
  FOR SELECT TO authenticated
  USING (handover_id IN (
    SELECT h.id FROM public.project_handovers h
    JOIN public.projects p ON p.id = h.project_id
    WHERE p.client_user_id = auth.uid() OR p.client_email = (auth.jwt() ->> 'email')
  ));

-- 5. Files
CREATE TABLE IF NOT EXISTS public.handover_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  handover_id uuid NOT NULL REFERENCES public.project_handovers(id) ON DELETE CASCADE,
  label text NOT NULL,
  file_url text NOT NULL,
  file_size_bytes bigint,
  mime_type text,
  description text,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.handover_files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage handover files" ON public.handover_files
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Clients view own handover files" ON public.handover_files
  FOR SELECT TO authenticated
  USING (handover_id IN (
    SELECT h.id FROM public.project_handovers h
    JOIN public.projects p ON p.id = h.project_id
    WHERE p.client_user_id = auth.uid() OR p.client_email = (auth.jwt() ->> 'email')
  ));

-- 6. Encrypted credentials
CREATE TABLE IF NOT EXISTS public.handover_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  handover_id uuid NOT NULL REFERENCES public.project_handovers(id) ON DELETE CASCADE,
  label text NOT NULL,
  username text,
  url text,
  notes text,
  secret_encrypted bytea NOT NULL,
  position int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.handover_credentials ENABLE ROW LEVEL SECURITY;

-- Admin can fully manage; clients can list (without secret) only their own.
CREATE POLICY "Admins manage credentials" ON public.handover_credentials
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Clients list own credentials metadata" ON public.handover_credentials
  FOR SELECT TO authenticated
  USING (handover_id IN (
    SELECT h.id FROM public.project_handovers h
    JOIN public.projects p ON p.id = h.project_id
    WHERE p.client_user_id = auth.uid() OR p.client_email = (auth.jwt() ->> 'email')
  ));

CREATE TRIGGER trg_handover_creds_updated_at BEFORE UPDATE ON public.handover_credentials
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- 7. Audit log
DO $$ BEGIN
  CREATE TYPE public.handover_audit_action AS ENUM (
    'view_handover','reveal_credential','download_file','open_link','complete_step','uncomplete_step','support_request'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.handover_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  handover_id uuid NOT NULL REFERENCES public.project_handovers(id) ON DELETE CASCADE,
  action public.handover_audit_action NOT NULL,
  performed_by uuid,
  performed_email text,
  target_id uuid,
  target_label text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_handover_audit_handover ON public.handover_audit_log(handover_id, created_at DESC);

ALTER TABLE public.handover_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view audit" ON public.handover_audit_log
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Clients view own audit" ON public.handover_audit_log
  FOR SELECT TO authenticated
  USING (handover_id IN (
    SELECT h.id FROM public.project_handovers h
    JOIN public.projects p ON p.id = h.project_id
    WHERE p.client_user_id = auth.uid() OR p.client_email = (auth.jwt() ->> 'email')
  ));

-- Inserts only via SECURITY DEFINER RPCs (no INSERT policy)

-- 8. Onboarding steps + completion
CREATE TABLE IF NOT EXISTS public.handover_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  handover_id uuid NOT NULL REFERENCES public.project_handovers(id) ON DELETE CASCADE,
  position int NOT NULL DEFAULT 0,
  title text NOT NULL,
  description text,
  video_url text,
  link_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.handover_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage steps" ON public.handover_steps
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Clients view own steps" ON public.handover_steps
  FOR SELECT TO authenticated
  USING (handover_id IN (
    SELECT h.id FROM public.project_handovers h
    JOIN public.projects p ON p.id = h.project_id
    WHERE p.client_user_id = auth.uid() OR p.client_email = (auth.jwt() ->> 'email')
  ));

CREATE TABLE IF NOT EXISTS public.handover_step_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  step_id uuid NOT NULL REFERENCES public.handover_steps(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(step_id, user_id)
);

ALTER TABLE public.handover_step_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own step completion" ON public.handover_step_completions
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins view all completions" ON public.handover_step_completions
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 9. Support requests
DO $$ BEGIN
  CREATE TYPE public.handover_support_kind AS ENUM ('support','problem','training');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.handover_support_status AS ENUM ('open','in_progress','resolved','closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.handover_support_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  handover_id uuid NOT NULL REFERENCES public.project_handovers(id) ON DELETE CASCADE,
  kind public.handover_support_kind NOT NULL DEFAULT 'support',
  subject text NOT NULL,
  message text NOT NULL,
  client_user_id uuid,
  client_email text NOT NULL,
  status public.handover_support_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.handover_support_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage support requests" ON public.handover_support_requests
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Clients submit support for own handover" ON public.handover_support_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    client_user_id = auth.uid()
    AND handover_id IN (
      SELECT h.id FROM public.project_handovers h
      JOIN public.projects p ON p.id = h.project_id
      WHERE p.client_user_id = auth.uid() OR p.client_email = (auth.jwt() ->> 'email')
    )
  );

CREATE POLICY "Clients view own support requests" ON public.handover_support_requests
  FOR SELECT TO authenticated
  USING (client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email'));

CREATE TRIGGER trg_handover_support_updated_at BEFORE UPDATE ON public.handover_support_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Notify admins on new support request
CREATE OR REPLACE FUNCTION public.notify_new_handover_support()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (type, title, body, link)
  VALUES (
    'system',
    '🆘 Client handover support: ' || NEW.kind::text,
    COALESCE(NEW.client_email,'') || ' • ' || NEW.subject,
    '/admin/projects'
  );
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_notify_new_handover_support ON public.handover_support_requests;
CREATE TRIGGER trg_notify_new_handover_support AFTER INSERT ON public.handover_support_requests
  FOR EACH ROW EXECUTE FUNCTION public.notify_new_handover_support();

-- 10. Helper: check whether user can access a handover
CREATE OR REPLACE FUNCTION public.can_access_handover(_handover_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (
      SELECT 1 FROM public.project_handovers h
      JOIN public.projects p ON p.id = h.project_id
      WHERE h.id = _handover_id
        AND (p.client_user_id = auth.uid() OR p.client_email = (auth.jwt() ->> 'email'))
    )
$$;

-- 11. Save credential (admin only)
CREATE OR REPLACE FUNCTION public.admin_upsert_handover_credential(
  _id uuid, _handover_id uuid, _label text, _username text, _url text,
  _notes text, _secret text, _position int
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE v_key text; v_id uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admins only';
  END IF;
  IF _secret IS NULL OR length(_secret) = 0 THEN
    RAISE EXCEPTION 'Secret cannot be empty';
  END IF;
  v_key := public._get_handover_encryption_key();
  IF _id IS NULL THEN
    INSERT INTO public.handover_credentials (handover_id, label, username, url, notes, secret_encrypted, position)
    VALUES (_handover_id, _label, _username, _url, _notes, extensions.pgp_sym_encrypt(_secret, v_key), COALESCE(_position,0))
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.handover_credentials
       SET label = _label, username = _username, url = _url, notes = _notes,
           secret_encrypted = extensions.pgp_sym_encrypt(_secret, v_key),
           position = COALESCE(_position, position),
           updated_at = now()
     WHERE id = _id RETURNING id INTO v_id;
  END IF;
  RETURN v_id;
END $$;

-- 12. Reveal credential (client or admin), logs to audit
CREATE OR REPLACE FUNCTION public.reveal_handover_credential(_credential_id uuid)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_handover uuid; v_label text; v_secret bytea; v_plain text; v_key text; v_email text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  SELECT handover_id, label, secret_encrypted INTO v_handover, v_label, v_secret
  FROM public.handover_credentials WHERE id = _credential_id;

  IF v_handover IS NULL THEN RAISE EXCEPTION 'Credential not found'; END IF;

  IF NOT public.can_access_handover(v_handover) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  v_key := public._get_handover_encryption_key();
  v_plain := extensions.pgp_sym_decrypt(v_secret, v_key);
  v_email := (auth.jwt() ->> 'email');

  INSERT INTO public.handover_audit_log(handover_id, action, performed_by, performed_email, target_id, target_label)
  VALUES (v_handover, 'reveal_credential', auth.uid(), v_email, _credential_id, v_label);

  RETURN v_plain;
END $$;

-- 13. Generic audit log RPC for client actions
CREATE OR REPLACE FUNCTION public.log_handover_action(
  _handover_id uuid, _action public.handover_audit_action,
  _target_id uuid, _target_label text, _metadata jsonb
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF NOT public.can_access_handover(_handover_id) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  INSERT INTO public.handover_audit_log(handover_id, action, performed_by, performed_email, target_id, target_label, metadata)
  VALUES (_handover_id, _action, auth.uid(), (auth.jwt() ->> 'email'), _target_id, _target_label, COALESCE(_metadata,'{}'::jsonb));
END $$;

-- 14. Auto-create handover skeleton on project delivery
CREATE OR REPLACE FUNCTION public.auto_create_handover_on_delivery()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id uuid;
BEGIN
  IF NEW.status = 'delivered' AND (OLD.status IS DISTINCT FROM 'delivered') THEN
    INSERT INTO public.project_handovers (project_id, welcome_message)
    VALUES (NEW.id, 'مشروعك جاهز! اتبع الخطوات بالأسفل للبدء.')
    ON CONFLICT (project_id) DO NOTHING
    RETURNING id INTO v_id;

    IF v_id IS NOT NULL THEN
      INSERT INTO public.notifications (type, title, body, link, target_user_id, target_email)
      VALUES (
        'system',
        '🎉 Your project is ready',
        'Open your client area to see the delivery package for "' || NEW.title || '".',
        '/client',
        NEW.client_user_id,
        NEW.client_email
      );
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_auto_create_handover ON public.projects;
CREATE TRIGGER trg_auto_create_handover AFTER UPDATE OF status ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.auto_create_handover_on_delivery();

-- 15. Grants for RPCs
GRANT EXECUTE ON FUNCTION public.reveal_handover_credential(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_handover_action(uuid, public.handover_audit_action, uuid, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_handover_credential(uuid, uuid, text, text, text, text, text, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_handover(uuid) TO authenticated;
