-- =====================================================
-- WORKFLOW SYSTEM: Teams, Projects, Tasks
-- =====================================================

-- 1) Add new role for team members
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'team_member';

-- 2) Teams enum
CREATE TYPE public.team_type AS ENUM ('design', 'development', 'marketing', 'content', 'web', 'systems');

-- 3) Project status enum (full lifecycle)
CREATE TYPE public.project_status AS ENUM (
  'awaiting_deposit',
  'pending_assignment',
  'in_progress',
  'in_review',
  'awaiting_final_payment',
  'delivered',
  'cancelled'
);

-- 4) Task status enum
CREATE TYPE public.task_status AS ENUM ('todo', 'in_progress', 'in_review', 'done', 'blocked');

-- 5) Task priority enum
CREATE TYPE public.task_priority AS ENUM ('low', 'medium', 'high', 'urgent');

-- =====================================================
-- TEAMS table (the 6 departments)
-- =====================================================
CREATE TABLE public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_type public.team_type NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#3B82F6',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view teams"
ON public.teams FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins manage teams"
ON public.teams FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed default teams
INSERT INTO public.teams (team_type, name, description, color) VALUES
  ('design', 'Design', 'Visual identity, UI/UX, branding', '#EC4899'),
  ('development', 'Development', 'Apps, software, custom builds', '#3B82F6'),
  ('marketing', 'Marketing', 'Ads, media buying, strategy', '#F59E0B'),
  ('content', 'Content', 'Copy, social media, video', '#10B981'),
  ('web', 'Web', 'Websites, landing pages', '#8B5CF6'),
  ('systems', 'Systems', 'Code-based system integrations', '#6366F1');

-- =====================================================
-- TEAM MEMBERS (link users to teams)
-- =====================================================
CREATE TABLE public.team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  display_name TEXT,
  is_lead BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, team_id)
);

CREATE INDEX idx_team_members_user ON public.team_members(user_id);
CREATE INDEX idx_team_members_team ON public.team_members(team_id);

ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- Helper: is user a member of team?
CREATE OR REPLACE FUNCTION public.is_team_member(_user_id UUID, _team_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.team_members
    WHERE user_id = _user_id AND team_id = _team_id
  )
$$;

-- Helper: get user's team_ids
CREATE OR REPLACE FUNCTION public.user_team_ids(_user_id UUID)
RETURNS TABLE(team_id UUID)
LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT team_id FROM public.team_members WHERE user_id = _user_id
$$;

CREATE POLICY "Admins manage team members"
ON public.team_members FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users see their own team membership"
ON public.team_members FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- =====================================================
-- PROJECTS table
-- =====================================================
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  lead_id UUID REFERENCES public.leads(id) ON DELETE SET NULL,
  service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
  team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  status public.project_status NOT NULL DEFAULT 'awaiting_deposit',
  client_email TEXT NOT NULL,
  client_name TEXT,
  client_user_id UUID,
  total_amount_cents INTEGER NOT NULL DEFAULT 0,
  deposit_amount_cents INTEGER NOT NULL DEFAULT 0,
  deposit_paid BOOLEAN NOT NULL DEFAULT false,
  final_paid BOOLEAN NOT NULL DEFAULT false,
  deadline DATE,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_projects_status ON public.projects(status);
CREATE INDEX idx_projects_team ON public.projects(team_id);
CREATE INDEX idx_projects_client ON public.projects(client_user_id);
CREATE INDEX idx_projects_email ON public.projects(client_email);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_projects_updated_at
BEFORE UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE POLICY "Admins manage projects"
ON public.projects FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Team members view their team projects"
ON public.projects FOR SELECT TO authenticated
USING (team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid())));

CREATE POLICY "Team members update their team projects status"
ON public.projects FOR UPDATE TO authenticated
USING (team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid())));

CREATE POLICY "Clients view their own projects"
ON public.projects FOR SELECT TO authenticated
USING (client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email'));

-- =====================================================
-- TASKS table
-- =====================================================
CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID,
  team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  status public.task_status NOT NULL DEFAULT 'todo',
  priority public.task_priority NOT NULL DEFAULT 'medium',
  due_date DATE,
  completed_at TIMESTAMPTZ,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_tasks_project ON public.tasks(project_id);
CREATE INDEX idx_tasks_assignee ON public.tasks(assigned_to);
CREATE INDEX idx_tasks_team ON public.tasks(team_id);
CREATE INDEX idx_tasks_status ON public.tasks(status);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_tasks_updated_at
BEFORE UPDATE ON public.tasks
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE POLICY "Admins manage tasks"
ON public.tasks FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Team members see their team tasks"
ON public.tasks FOR SELECT TO authenticated
USING (
  team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid()))
  OR assigned_to = auth.uid()
);

CREATE POLICY "Team members update assigned or team tasks"
ON public.tasks FOR UPDATE TO authenticated
USING (
  assigned_to = auth.uid()
  OR team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid()))
);

CREATE POLICY "Team members create tasks in their teams"
ON public.tasks FOR INSERT TO authenticated
WITH CHECK (
  team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid()))
);

-- =====================================================
-- PROJECT STATUS LOG (audit trail)
-- =====================================================
CREATE TABLE public.project_status_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  from_status public.project_status,
  to_status public.project_status NOT NULL,
  note TEXT,
  changed_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_status_log_project ON public.project_status_log(project_id);

ALTER TABLE public.project_status_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view status log"
ON public.project_status_log FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Team members view their project logs"
ON public.project_status_log FOR SELECT TO authenticated
USING (
  project_id IN (
    SELECT id FROM public.projects
    WHERE team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid()))
  )
);

CREATE POLICY "Clients view their project logs"
ON public.project_status_log FOR SELECT TO authenticated
USING (
  project_id IN (
    SELECT id FROM public.projects
    WHERE client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email')
  )
);

-- Auto-log status changes
CREATE OR REPLACE FUNCTION public.log_project_status_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO public.project_status_log (project_id, from_status, to_status, changed_by)
    VALUES (NEW.id, OLD.status, NEW.status, auth.uid());
  ELSIF TG_OP = 'INSERT' THEN
    INSERT INTO public.project_status_log (project_id, from_status, to_status, changed_by)
    VALUES (NEW.id, NULL, NEW.status, auth.uid());
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_log_project_status
AFTER INSERT OR UPDATE OF status ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.log_project_status_change();

-- =====================================================
-- AUTO-CREATE PROJECT WHEN DEPOSIT PAYMENT SUCCEEDS
-- =====================================================
CREATE OR REPLACE FUNCTION public.auto_create_project_on_payment()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_project_id UUID;
  v_existing UUID;
BEGIN
  IF NEW.status = 'succeeded'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'succeeded')
     AND lower(coalesce(NEW.plan_name, '')) LIKE '%deposit%' THEN

    SELECT id INTO v_existing FROM public.projects
    WHERE lead_id = NEW.lead_id AND NEW.lead_id IS NOT NULL
    LIMIT 1;

    IF v_existing IS NULL THEN
      INSERT INTO public.projects (
        title, lead_id, client_email, client_name,
        deposit_amount_cents, deposit_paid, status
      ) VALUES (
        coalesce(NEW.plan_name, 'New Project'),
        NEW.lead_id,
        NEW.customer_email,
        NEW.customer_name,
        NEW.amount,
        true,
        'pending_assignment'
      ) RETURNING id INTO v_project_id;

      INSERT INTO public.notifications (type, title, body, link)
      VALUES (
        'system',
        'New project created',
        'Project for ' || NEW.customer_email || ' is awaiting team assignment.',
        '/admin/projects/' || v_project_id::text
      );
    ELSE
      UPDATE public.projects
      SET deposit_paid = true,
          deposit_amount_cents = deposit_amount_cents + NEW.amount,
          status = CASE WHEN status = 'awaiting_deposit' THEN 'pending_assignment'::project_status ELSE status END
      WHERE id = v_existing;
    END IF;
  END IF;

  -- Final payment handling
  IF NEW.status = 'succeeded'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'succeeded')
     AND lower(coalesce(NEW.plan_name, '')) LIKE '%final%' THEN

    UPDATE public.projects
    SET final_paid = true,
        status = 'delivered',
        delivered_at = now()
    WHERE lead_id = NEW.lead_id AND NEW.lead_id IS NOT NULL;
  END IF;

  RETURN NEW;
END; $$;

CREATE TRIGGER trg_auto_create_project
AFTER INSERT OR UPDATE OF status ON public.payments
FOR EACH ROW EXECUTE FUNCTION public.auto_create_project_on_payment();