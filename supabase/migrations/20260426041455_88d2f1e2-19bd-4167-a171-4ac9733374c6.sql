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
BEGIN
  -- Auto-resolve alerts whose underlying issue is gone
  UPDATE public.workflow_alerts a
  SET resolved = true, resolved_at = now()
  WHERE a.resolved = false
    AND a.alert_type = 'stuck_in_stage'
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = a.project_id
        AND p.last_status_change_at > a.created_at
    );

  UPDATE public.workflow_alerts a
  SET resolved = true, resolved_at = now()
  WHERE a.resolved = false
    AND a.alert_type = 'overdue_project'
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = a.project_id
        AND (p.status = 'delivered' OR p.deadline IS NULL OR p.deadline >= CURRENT_DATE)
    );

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

  -- Detect new project-level issues
  FOR v_proj IN
    SELECT * FROM public.projects WHERE status::text NOT IN ('delivered', 'cancelled')
  LOOP
    v_days_stuck := EXTRACT(DAY FROM (now() - v_proj.last_status_change_at))::INT;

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

    IF v_proj.deadline IS NOT NULL AND v_proj.deadline < CURRENT_DATE THEN
      INSERT INTO public.workflow_alerts (project_id, alert_type, severity, message)
      VALUES (
        v_proj.id, 'overdue_project', 'critical',
        'Project deadline passed on ' || v_proj.deadline::text
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;

    IF v_proj.team_id IS NULL AND v_proj.deposit_paid = true THEN
      INSERT INTO public.workflow_alerts (project_id, alert_type, severity, message)
      VALUES (
        v_proj.id, 'no_team_assigned', 'warning',
        'Deposit paid but no team assigned yet'
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;

    IF v_proj.status::text = 'in_progress' AND NOT EXISTS (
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

    IF v_proj.status::text IN ('awaiting_deposit', 'awaiting_final_payment') AND v_days_stuck >= 5 THEN
      INSERT INTO public.workflow_alerts (project_id, alert_type, severity, message)
      VALUES (
        v_proj.id, 'payment_pending_long', 'warning',
        'Awaiting payment for ' || v_days_stuck || ' days'
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;
  END LOOP;

  -- Task-level alerts (only check open tasks: not done)
  FOR v_task IN
    SELECT t.id, t.project_id, t.title, t.due_date, t.assigned_to
    FROM public.tasks t
    WHERE t.status::text != 'done'
  LOOP
    IF v_task.due_date IS NOT NULL AND v_task.due_date < CURRENT_DATE THEN
      INSERT INTO public.workflow_alerts (project_id, task_id, alert_type, severity, message)
      VALUES (
        v_task.project_id, v_task.id, 'overdue_task', 'critical',
        'Task "' || v_task.title || '" overdue since ' || v_task.due_date::text
      )
      ON CONFLICT (project_id, COALESCE(task_id, '00000000-0000-0000-0000-000000000000'::uuid), alert_type)
      WHERE resolved = false DO NOTHING;
    END IF;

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

  -- Push critical alerts to notifications table (deduped within 24h)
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