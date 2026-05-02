-- Notify admins when a client submits a handover support request
CREATE OR REPLACE FUNCTION public.notify_handover_support_request()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_project_id UUID;
  v_project_title TEXT;
BEGIN
  SELECT p.id, p.title
    INTO v_project_id, v_project_title
  FROM public.project_handovers h
  JOIN public.projects p ON p.id = h.project_id
  WHERE h.id = NEW.handover_id;

  INSERT INTO public.notifications (type, title, body, link)
  VALUES (
    'system',
    CASE NEW.kind
      WHEN 'problem' THEN 'Handover issue: ' || COALESCE(v_project_title, 'project')
      WHEN 'training' THEN 'Training request: ' || COALESCE(v_project_title, 'project')
      ELSE 'Support request: ' || COALESCE(v_project_title, 'project')
    END,
    NEW.client_email || ' • ' || NEW.subject,
    '/admin/projects/' || COALESCE(v_project_id::text, '') || '/handover'
  );
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_notify_handover_support_request ON public.handover_support_requests;
CREATE TRIGGER trg_notify_handover_support_request
AFTER INSERT ON public.handover_support_requests
FOR EACH ROW EXECUTE FUNCTION public.notify_handover_support_request();