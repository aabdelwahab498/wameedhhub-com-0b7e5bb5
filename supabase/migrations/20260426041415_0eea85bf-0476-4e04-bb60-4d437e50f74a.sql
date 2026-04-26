-- 1. Add status change tracking column
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS last_status_change_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- 2. Trigger to update last_status_change_at when status changes
CREATE OR REPLACE FUNCTION public.update_project_status_change_time()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.last_status_change_at = now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_projects_status_change_time ON public.projects;
CREATE TRIGGER trg_projects_status_change_time
BEFORE UPDATE ON public.projects
FOR EACH ROW
EXECUTE FUNCTION public.update_project_status_change_time();

-- 3. Workflow alerts table
CREATE TYPE workflow_alert_type AS ENUM (
  'stuck_in_stage',
  'overdue_project',
  'overdue_task',
  'unassigned_task',
  'no_team_assigned',
  'payment_pending_long',
  'no_tasks_created'
);

CREATE TYPE workflow_alert_severity AS ENUM ('info', 'warning', 'critical');

CREATE TABLE public.workflow_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
  alert_type workflow_alert_type NOT NULL,
  severity workflow_alert_severity NOT NULL DEFAULT 'warning',
  message TEXT NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT false,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_workflow_alerts_unique_active
  ON public.workflow_alerts (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
  WHERE resolved = false;

CREATE INDEX idx_workflow_alerts_project ON public.workflow_alerts(project_id) WHERE resolved = false;
CREATE INDEX idx_workflow_alerts_severity ON public.workflow_alerts(severity, created_at DESC) WHERE resolved = false;

ALTER TABLE public.workflow_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage workflow alerts"
ON public.workflow_alerts FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Team members view their team alerts"
ON public.workflow_alerts FOR SELECT
TO authenticated
USING (
  project_id IN (
    SELECT id FROM public.projects
    WHERE team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid()))
  )
);

CREATE TRIGGER trg_workflow_alerts_updated_at
BEFORE UPDATE ON public.workflow_alerts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- 4. Scan function — detects issues and creates/resolves alerts
CREATE OR REPLACE FUNCTION public.scan_workflow_issues()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_created INT := 0;
  v_resolved INT := 0;
  v_proj RECORD;
  v_task RECORD;
  v_days_stuck INT;
  v_existing UUID;
BEGIN
  -- Auto-resolve alerts whose underlying issue is gone
  -- (project status changed, or task was completed/assigned, or deadline updated to future)
  
  -- Resolve stuck_in_stage if status changed recently
  UPDATE public.workflow_alerts a
  SET resolved = true, resolved_at = now()
  WHERE a.resolved = false
    AND a.alert_type = 'stuck_in_stage'
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = a.project_id
        AND p.last_status_change_at > a.created_at
    );

  -- Resolve overdue_project if delivered or deadline updated to future
  UPDATE public.workflow_alerts a
  SET resolved = true, resolved_at = now()
  WHERE a.resolved = false
    AND a.alert_type = 'overdue_project'
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = a.project_id
        AND (p.status = 'delivered' OR p.deadline IS NULL OR p.deadline >= CURRENT_DATE)
    );

  -- Resolve overdue_task / unassigned_task if task fixed
  UPDATE public.workflow_alerts a
  SET resolved = true, resolved_at = now()
  WHERE a.resolved = false
    AND a.alert_type = 'overdue_task'
    AND EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = a.task_id
        AND (t.status = 'done' OR t.due_date IS NULL OR t.due_date >= CURRENT_DATE)
    );

  UPDATE public.workflow_alerts a
  SET resolved = true, resolved_at = now()
  WHERE a.resolved = false
    AND a.alert_type = 'unassigned_task'
    AND EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.id = a.task_id AND t.assigned_to IS NOT NULL
    );

  UPDATE public.workflow_alerts a
  SET resolved = true, resolved_at = now()
  WHERE a.resolved = false
    AND a.alert_type = 'no_team_assigned'
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = a.project_id AND p.team_id IS NOT NULL
    );

  UPDATE public.workflow_alerts a
  SET resolved = true, resolved_at = now()
  WHERE a.resolved = false
    AND a.alert_type = 'no_tasks_created'
    AND EXISTS (
      SELECT 1 FROM public.tasks t WHERE t.project_id = a.project_id
    );

  UPDATE public.workflow_alerts a
  SET resolved = true, resolved_at = now()
  WHERE a.resolved = false
    AND a.alert_type = 'payment_pending_long'
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = a.project_id
        AND p.status NOT IN ('awaiting_deposit', 'awaiting_final_payment')
    );

  GET DIAGNOSTICS v_resolved = ROW_COUNT;

  -- Detect new issues
  FOR v_proj IN
    SELECT * FROM public.projects WHERE status != 'delivered' AND status != 'cancelled'
  LOOP
    v_days_stuck := EXTRACT(DAY FROM (now() - v_proj.last_status_change_at))::INT;

    -- Stuck in stage > 3 days
    IF v_days_stuck >= 3 THEN
      INSERT INTO public.workflow_alerts (project_id, alert_type, severity, message)
      VALUES (
        v_proj.id, 'stuck_in_stage',
        CASE WHEN v_days_stuck >= 7 THEN 'critical'::workflow_alert_severity ELSE 'warning'::workflow_alert_severity END,
        'Project stuck in "' || v_proj.status || '" for ' || v_days_stuck || ' days'
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;

    -- Overdue project
    IF v_proj.deadline IS NOT NULL AND v_proj.deadline < CURRENT_DATE THEN
      INSERT INTO public.workflow_alerts (project_id, alert_type, severity, message)
      VALUES (
        v_proj.id, 'overdue_project', 'critical',
        'Project deadline passed on ' || v_proj.deadline::text
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;

    -- No team assigned but deposit paid
    IF v_proj.team_id IS NULL AND v_proj.deposit_paid = true THEN
      INSERT INTO public.workflow_alerts (project_id, alert_type, severity, message)
      VALUES (
        v_proj.id, 'no_team_assigned', 'warning',
        'Deposit paid but no team assigned yet'
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;

    -- No tasks created (project in_progress but empty)
    IF v_proj.status = 'in_progress' AND NOT EXISTS (
      SELECT 1 FROM public.tasks WHERE project_id = v_proj.id
    ) THEN
      INSERT INTO public.workflow_alerts (project_id, alert_type, severity, message)
      VALUES (
        v_proj.id, 'no_tasks_created', 'warning',
        'Project is in progress but has no tasks'
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;

    -- Payment pending long (>5 days awaiting payment)
    IF v_proj.status IN ('awaiting_deposit', 'awaiting_final_payment') AND v_days_stuck >= 5 THEN
      INSERT INTO public.workflow_alerts (project_id, alert_type, severity, message)
      VALUES (
        v_proj.id, 'payment_pending_long', 'warning',
        'Awaiting payment for ' || v_days_stuck || ' days'
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;
  END LOOP;

  -- Task-level alerts
  FOR v_task IN
    SELECT t.*, p.title AS project_title
    FROM public.tasks t
    JOIN public.projects p ON p.id = t.project_id
    WHERE t.status != 'done' AND t.status != 'cancelled'
  LOOP
    -- Overdue task
    IF v_task.due_date IS NOT NULL AND v_task.due_date < CURRENT_DATE THEN
      INSERT INTO public.workflow_alerts (project_id, task_id, alert_type, severity, message)
      VALUES (
        v_task.project_id, v_task.id, 'overdue_task', 'critical',
        'Task "' || v_task.title || '" overdue since ' || v_task.due_date::text
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;

    -- Unassigned task
    IF v_task.assigned_to IS NULL THEN
      INSERT INTO public.workflow_alerts (project_id, task_id, alert_type, severity, message)
      VALUES (
        v_task.project_id, v_task.id, 'unassigned_task', 'info',
        'Task "' || v_task.title || '" has no assignee'
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;
  END LOOP;

  -- Push critical alerts to notifications table
  INSERT INTO public.notifications (type, title, body, link)
  SELECT 'system'::notification_type,
         'Workflow alert: ' || a.alert_type::text,
         a.message,
         '/admin/projects/' || a.project_id::text
  FROM public.workflow_alerts a
  WHERE a.resolved = false
    AND a.severity = 'critical'
    AND a.created_at > now() - interval '5 minutes'
    AND NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.link = '/admin/projects/' || a.project_id::text
        AND n.body = a.message
        AND n.created_at > now() - interval '24 hours'
    );

  SELECT count(*) INTO v_created FROM public.workflow_alerts WHERE resolved = false;

  RETURN jsonb_build_object('active_alerts', v_created, 'resolved_now', v_resolved);
END;
$$;