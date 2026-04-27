
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS preview_url TEXT,
  ADD COLUMN IF NOT EXISTS preview_approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS preview_approved_by UUID,
  ADD COLUMN IF NOT EXISTS final_rating SMALLINT,
  ADD COLUMN IF NOT EXISTS final_review_text TEXT,
  ADD COLUMN IF NOT EXISTS final_review_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS production_released_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS production_released_by UUID,
  ADD COLUMN IF NOT EXISTS production_url TEXT;

CREATE OR REPLACE FUNCTION public.validate_project_rating()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.final_rating IS NOT NULL AND (NEW.final_rating < 1 OR NEW.final_rating > 5) THEN
    RAISE EXCEPTION 'final_rating must be between 1 and 5';
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_validate_project_rating ON public.projects;
CREATE TRIGGER trg_validate_project_rating
BEFORE INSERT OR UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.validate_project_rating();

DO $$ BEGIN
  CREATE TYPE client_review_kind AS ENUM ('preview_approval', 'preview_revision_request', 'final_review');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.client_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL,
  client_user_id UUID,
  client_email TEXT NOT NULL,
  kind client_review_kind NOT NULL,
  rating SMALLINT,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_client_reviews_project ON public.client_reviews(project_id);

ALTER TABLE public.client_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins manage client reviews" ON public.client_reviews;
CREATE POLICY "Admins manage client reviews" ON public.client_reviews
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Clients view their own reviews" ON public.client_reviews;
CREATE POLICY "Clients view their own reviews" ON public.client_reviews
  FOR SELECT TO authenticated
  USING (
    client_user_id = auth.uid()
    OR client_email = (auth.jwt() ->> 'email')
    OR project_id IN (
      SELECT id FROM public.projects
      WHERE client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email')
    )
  );

DROP POLICY IF EXISTS "Clients submit reviews for their projects" ON public.client_reviews;
CREATE POLICY "Clients submit reviews for their projects" ON public.client_reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    project_id IN (
      SELECT id FROM public.projects
      WHERE client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email')
    )
  );

DROP POLICY IF EXISTS "Team members view their team project reviews" ON public.client_reviews;
CREATE POLICY "Team members view their team project reviews" ON public.client_reviews
  FOR SELECT TO authenticated
  USING (
    project_id IN (
      SELECT id FROM public.projects
      WHERE team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid()))
    )
  );

CREATE OR REPLACE FUNCTION public.handle_new_client_review()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.kind = 'preview_approval' THEN
    UPDATE public.projects
    SET preview_approved_at = COALESCE(preview_approved_at, now()),
        preview_approved_by = COALESCE(preview_approved_by, NEW.client_user_id),
        status = CASE WHEN status = 'in_review' THEN 'awaiting_final_payment'::project_status ELSE status END
    WHERE id = NEW.project_id;

    INSERT INTO public.notifications (type, title, body, link)
    VALUES ('system', 'Client approved preview',
            coalesce(NEW.client_email, '') || ' approved the preview', '/admin/workflow');

  ELSIF NEW.kind = 'preview_revision_request' THEN
    INSERT INTO public.notifications (type, title, body, link)
    VALUES ('system', 'Client requested revisions',
            coalesce(NEW.client_email, '') || ': ' || coalesce(NEW.comment, ''), '/admin/workflow');

  ELSIF NEW.kind = 'final_review' THEN
    UPDATE public.projects
    SET final_rating = NEW.rating,
        final_review_text = NEW.comment,
        final_review_at = now()
    WHERE id = NEW.project_id;

    INSERT INTO public.notifications (type, title, body, link)
    VALUES ('system', 'Final client review submitted',
            coalesce(NEW.client_email, '') || ' rated ' || coalesce(NEW.rating::text, '-') || '/5',
            '/admin/workflow');
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_handle_new_client_review ON public.client_reviews;
CREATE TRIGGER trg_handle_new_client_review
AFTER INSERT ON public.client_reviews
FOR EACH ROW EXECUTE FUNCTION public.handle_new_client_review();

CREATE OR REPLACE FUNCTION public.enforce_production_release_gate()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.production_released_at IS NOT NULL AND OLD.production_released_at IS NULL THEN
    IF NEW.preview_approved_at IS NULL THEN
      RAISE EXCEPTION 'Cannot release to production: client has not approved the preview yet';
    END IF;
    IF NEW.final_paid IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Cannot release to production: final payment is not confirmed yet';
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

DROP TRIGGER IF EXISTS trg_enforce_production_release_gate ON public.projects;
CREATE TRIGGER trg_enforce_production_release_gate
BEFORE UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.enforce_production_release_gate();
