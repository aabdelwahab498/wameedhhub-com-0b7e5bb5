
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS delivery_confirmed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS delivery_confirmed_by UUID,
  ADD COLUMN IF NOT EXISTS delivery_notes TEXT;

DO $$ BEGIN
  CREATE TYPE deliverable_kind AS ENUM ('link', 'file', 'credentials', 'documentation', 'training', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.project_deliverables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL,
  kind deliverable_kind NOT NULL DEFAULT 'link',
  title TEXT NOT NULL,
  url TEXT,
  notes TEXT,
  added_by UUID,
  added_by_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_deliverables_project ON public.project_deliverables(project_id);

ALTER TABLE public.project_deliverables ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage deliverables" ON public.project_deliverables;
CREATE POLICY "Admins manage deliverables" ON public.project_deliverables
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Team members add deliverables to their projects" ON public.project_deliverables;
CREATE POLICY "Team members add deliverables to their projects" ON public.project_deliverables
  FOR INSERT TO authenticated
  WITH CHECK (
    project_id IN (
      SELECT id FROM public.projects
      WHERE team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid()))
    )
  );

DROP POLICY IF EXISTS "Team members view their project deliverables" ON public.project_deliverables;
CREATE POLICY "Team members view their project deliverables" ON public.project_deliverables
  FOR SELECT TO authenticated
  USING (
    project_id IN (
      SELECT id FROM public.projects
      WHERE team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid()))
    )
  );

DROP POLICY IF EXISTS "Clients view their project deliverables" ON public.project_deliverables;
CREATE POLICY "Clients view their project deliverables" ON public.project_deliverables
  FOR SELECT TO authenticated
  USING (
    project_id IN (
      SELECT id FROM public.projects
      WHERE client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email')
    )
  );

-- Strengthen production release gate: also require at least one deliverable
CREATE OR REPLACE FUNCTION public.enforce_production_release_gate()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_deliverable_count INT;
BEGIN
  IF NEW.production_released_at IS NOT NULL AND OLD.production_released_at IS NULL THEN
    IF NEW.preview_approved_at IS NULL THEN
      RAISE EXCEPTION 'Cannot release to production: client has not approved the preview yet';
    END IF;
    IF NEW.final_paid IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Cannot release to production: final payment is not confirmed yet';
    END IF;

    SELECT COUNT(*) INTO v_deliverable_count
    FROM public.project_deliverables WHERE project_id = NEW.id;

    IF v_deliverable_count = 0 THEN
      RAISE EXCEPTION 'Cannot release to production: at least one deliverable must be added before handover';
    END IF;

    IF NEW.delivery_confirmed_at IS NULL THEN
      NEW.delivery_confirmed_at := now();
    END IF;
    IF NEW.status::text <> 'delivered' THEN
      NEW.status := 'delivered'::project_status;
    END IF;
    IF NEW.delivered_at IS NULL THEN
      NEW.delivered_at := now();
    END IF;
  END IF;

  IF TG_OP = 'UPDATE'
     AND NEW.status = 'delivered'::project_status
     AND OLD.status IS DISTINCT FROM 'delivered'::project_status
     AND NEW.production_released_at IS NULL
     AND NEW.preview_approved_at IS NULL THEN
    RAISE EXCEPTION 'Project cannot be marked delivered before client preview approval and final payment';
  END IF;

  RETURN NEW;
END; $$;

-- Notification when team adds a deliverable
CREATE OR REPLACE FUNCTION public.notify_new_deliverable()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.notifications (type, title, body, link)
  VALUES (
    'system',
    'New deliverable added',
    coalesce(NEW.added_by_name, 'Team') || ' added: ' || NEW.title,
    '/admin/workflow'
  );
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_notify_new_deliverable ON public.project_deliverables;
CREATE TRIGGER trg_notify_new_deliverable
AFTER INSERT ON public.project_deliverables
FOR EACH ROW EXECUTE FUNCTION public.notify_new_deliverable();
