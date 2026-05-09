-- 1) Ensure public view is readable by anon + authenticated (idempotent)
GRANT SELECT ON public.app_settings_public TO anon, authenticated;

-- 2) Audit log table for app_settings changes
CREATE TABLE IF NOT EXISTS public.app_settings_audit_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  settings_id UUID,
  action TEXT NOT NULL,
  changed_fields JSONB NOT NULL DEFAULT '{}'::jsonb,
  old_values JSONB,
  new_values JSONB,
  performed_by UUID,
  performed_email TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.app_settings_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view app settings audit log" ON public.app_settings_audit_log;
CREATE POLICY "Admins can view app settings audit log"
  ON public.app_settings_audit_log FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX IF NOT EXISTS idx_app_settings_audit_created_at
  ON public.app_settings_audit_log (created_at DESC);

-- 3) Trigger function — diff old vs new and store changed columns
CREATE OR REPLACE FUNCTION public.log_app_settings_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old JSONB;
  v_new JSONB;
  v_diff JSONB := '{}'::jsonb;
  v_key TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.app_settings_audit_log
      (settings_id, action, changed_fields, old_values, new_values, performed_by, performed_email)
    VALUES (
      NEW.id, 'insert', to_jsonb(NEW), NULL, to_jsonb(NEW),
      auth.uid(), (auth.jwt() ->> 'email')
    );
    RETURN NEW;
  END IF;

  v_old := to_jsonb(OLD);
  v_new := to_jsonb(NEW);

  FOR v_key IN SELECT jsonb_object_keys(v_new) LOOP
    IF (v_old -> v_key) IS DISTINCT FROM (v_new -> v_key)
       AND v_key NOT IN ('updated_at') THEN
      v_diff := v_diff || jsonb_build_object(
        v_key, jsonb_build_object('old', v_old -> v_key, 'new', v_new -> v_key)
      );
    END IF;
  END LOOP;

  IF v_diff <> '{}'::jsonb THEN
    INSERT INTO public.app_settings_audit_log
      (settings_id, action, changed_fields, old_values, new_values, performed_by, performed_email)
    VALUES (
      NEW.id, 'update', v_diff, v_old, v_new,
      auth.uid(), (auth.jwt() ->> 'email')
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_app_settings_changes ON public.app_settings;
CREATE TRIGGER trg_log_app_settings_changes
  AFTER INSERT OR UPDATE ON public.app_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.log_app_settings_changes();