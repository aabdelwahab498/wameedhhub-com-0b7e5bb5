
-- 1) Trigger: notify admins when a task is completed
CREATE OR REPLACE FUNCTION public.notify_task_completed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_title TEXT;
  v_member_name TEXT;
BEGIN
  IF NEW.status = 'done' AND (OLD.status IS DISTINCT FROM 'done') THEN
    SELECT title INTO v_project_title FROM public.projects WHERE id = NEW.project_id;

    SELECT COALESCE(tmp.full_name, 'Member')
      INTO v_member_name
      FROM public.team_member_profiles tmp
     WHERE tmp.user_id = NEW.assigned_to
     LIMIT 1;

    INSERT INTO public.notifications (type, title, body, link)
    VALUES (
      'system',
      'Task completed ✅',
      COALESCE(v_member_name, 'A member') || ' completed task "' || NEW.title || '" in project "' || COALESCE(v_project_title, 'Untitled') || '"',
      '/admin/projects/' || NEW.project_id::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_task_completed ON public.tasks;
CREATE TRIGGER trg_notify_task_completed
AFTER UPDATE ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.notify_task_completed();

-- 2) Trigger: notify client + admin when project status changes
CREATE OR REPLACE FUNCTION public.notify_project_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    -- Notify client
    INSERT INTO public.notifications (type, title, body, link, target_user_id, target_email)
    VALUES (
      'system',
      'Project status updated',
      'Your project "' || NEW.title || '" is now: ' || NEW.status::text,
      '/client',
      NEW.client_user_id,
      NEW.client_email
    );

    -- Notify admins (broadcast)
    INSERT INTO public.notifications (type, title, body, link)
    VALUES (
      'system',
      'Project status changed',
      'Project "' || NEW.title || '" moved from ' || COALESCE(OLD.status::text, 'new') || ' → ' || NEW.status::text,
      '/admin/projects/' || NEW.id::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_project_status_change ON public.projects;
CREATE TRIGGER trg_notify_project_status_change
AFTER UPDATE ON public.projects
FOR EACH ROW
EXECUTE FUNCTION public.notify_project_status_change();

-- 3) Function to scan & alert on overdue tasks (idempotent per task per day)
CREATE OR REPLACE FUNCTION public.alert_overdue_tasks()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r RECORD;
  v_today DATE := CURRENT_DATE;
BEGIN
  FOR r IN
    SELECT t.id, t.title, t.due_date, t.project_id, p.title AS project_title
      FROM public.tasks t
      JOIN public.projects p ON p.id = t.project_id
     WHERE t.due_date IS NOT NULL
       AND t.due_date < v_today
       AND t.status NOT IN ('done')
       AND NOT EXISTS (
         SELECT 1 FROM public.notifications n
         WHERE n.link = '/admin/projects/' || t.project_id::text
           AND n.title = 'Task overdue ⏰'
           AND n.body LIKE '%' || t.id::text || '%'
           AND n.created_at::date = v_today
       )
  LOOP
    INSERT INTO public.notifications (type, title, body, link)
    VALUES (
      'system',
      'Task overdue ⏰',
      'Task "' || r.title || '" in project "' || r.project_title || '" is overdue (due ' || r.due_date::text || ') [' || r.id::text || ']',
      '/admin/projects/' || r.project_id::text
    );
  END LOOP;
END;
$$;

-- Enable required extensions for cron
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule overdue check every hour
SELECT cron.unschedule('alert-overdue-tasks-hourly')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'alert-overdue-tasks-hourly');

SELECT cron.schedule(
  'alert-overdue-tasks-hourly',
  '0 * * * *',
  $cron$ SELECT public.alert_overdue_tasks(); $cron$
);
