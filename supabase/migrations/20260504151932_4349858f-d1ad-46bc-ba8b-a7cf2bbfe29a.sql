
-- Enums
DO $$ BEGIN
  CREATE TYPE public.chat_session_status AS ENUM ('active','closed','suspended');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.chat_message_status AS ENUM ('sent','blocked','masked');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.chat_sender_role AS ENUM ('student','instructor','admin','system');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Sessions
CREATE TABLE IF NOT EXISTS public.chat_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  enrollment_id uuid REFERENCES public.course_enrollments(id) ON DELETE SET NULL,
  student_user_id uuid NOT NULL,
  instructor_id uuid NOT NULL REFERENCES public.instructors(id) ON DELETE CASCADE,
  status public.chat_session_status NOT NULL DEFAULT 'active',
  last_message_at timestamptz,
  blocked_count int NOT NULL DEFAULT 0,
  flagged boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (enrollment_id)
);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_student ON public.chat_sessions(student_user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_instructor ON public.chat_sessions(instructor_id);

-- Messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  sender_user_id uuid,
  sender_role public.chat_sender_role NOT NULL,
  body text NOT NULL,
  status public.chat_message_status NOT NULL DEFAULT 'sent',
  attachment_url text,
  attachment_mime text,
  read_by_other boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON public.chat_messages(session_id, created_at);

-- Audit log (admin only)
CREATE TABLE IF NOT EXISTS public.chat_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  sender_user_id uuid,
  sender_role public.chat_sender_role NOT NULL,
  original_body text NOT NULL,
  reason text NOT NULL,
  matched_patterns text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_chat_audit_session ON public.chat_audit_log(session_id);

ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_audit_log ENABLE ROW LEVEL SECURITY;

-- Sessions policies
CREATE POLICY "Admins manage all chat sessions"
ON public.chat_sessions FOR ALL TO authenticated
USING (public.has_role(auth.uid(),'admin'))
WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "Students view own chat sessions"
ON public.chat_sessions FOR SELECT TO authenticated
USING (student_user_id = auth.uid());

CREATE POLICY "Instructors view their chat sessions"
ON public.chat_sessions FOR SELECT TO authenticated
USING (instructor_id = public.current_instructor_id());

-- Messages policies
CREATE POLICY "Admins manage all chat messages"
ON public.chat_messages FOR ALL TO authenticated
USING (public.has_role(auth.uid(),'admin'))
WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE POLICY "Participants view messages"
ON public.chat_messages FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.chat_sessions s
    WHERE s.id = session_id
      AND (s.student_user_id = auth.uid() OR s.instructor_id = public.current_instructor_id())
  )
);
-- Note: inserts go through edge function with service role; no insert policy for participants

-- Audit policies (admin only)
CREATE POLICY "Admins view chat audit"
ON public.chat_audit_log FOR SELECT TO authenticated
USING (public.has_role(auth.uid(),'admin'));

-- Auto-create session on partner enrollment activation
CREATE OR REPLACE FUNCTION public.trg_create_chat_on_enrollment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE v_course RECORD;
BEGIN
  IF NEW.status NOT IN ('active','completed') THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = NEW.status THEN RETURN NEW; END IF;

  SELECT id, instructor_id, partnership_type INTO v_course FROM public.courses WHERE id = NEW.course_id;
  IF v_course.partnership_type <> 'partner' OR v_course.instructor_id IS NULL THEN RETURN NEW; END IF;

  INSERT INTO public.chat_sessions (course_id, enrollment_id, student_user_id, instructor_id)
  VALUES (v_course.id, NEW.id, NEW.student_user_id, v_course.instructor_id)
  ON CONFLICT (enrollment_id) DO NOTHING;

  RETURN NEW;
END $fn$;

DROP TRIGGER IF EXISTS trg_enroll_create_chat ON public.course_enrollments;
CREATE TRIGGER trg_enroll_create_chat
AFTER INSERT OR UPDATE OF status ON public.course_enrollments
FOR EACH ROW EXECUTE FUNCTION public.trg_create_chat_on_enrollment();

-- Touch last_message_at on new message
CREATE OR REPLACE FUNCTION public.trg_chat_touch_session()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
BEGIN
  UPDATE public.chat_sessions
    SET last_message_at = NEW.created_at,
        blocked_count = blocked_count + CASE WHEN NEW.status='blocked' THEN 1 ELSE 0 END,
        flagged = flagged OR NEW.status IN ('blocked','masked'),
        updated_at = now()
  WHERE id = NEW.session_id;
  RETURN NEW;
END $fn$;

DROP TRIGGER IF EXISTS trg_chat_message_touch ON public.chat_messages;
CREATE TRIGGER trg_chat_message_touch
AFTER INSERT ON public.chat_messages
FOR EACH ROW EXECUTE FUNCTION public.trg_chat_touch_session();

-- Storage bucket for image attachments (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-attachments','chat-attachments', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: admins full; participants can read images in their session folder
CREATE POLICY "Admins full chat-attachments"
ON storage.objects FOR ALL TO authenticated
USING (bucket_id = 'chat-attachments' AND public.has_role(auth.uid(),'admin'))
WITH CHECK (bucket_id = 'chat-attachments' AND public.has_role(auth.uid(),'admin'));

CREATE POLICY "Participants read own session attachments"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'chat-attachments'
  AND EXISTS (
    SELECT 1 FROM public.chat_sessions s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND (s.student_user_id = auth.uid() OR s.instructor_id = public.current_instructor_id())
  )
);

CREATE POLICY "Participants upload to own session"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'chat-attachments'
  AND EXISTS (
    SELECT 1 FROM public.chat_sessions s
    WHERE s.id::text = (storage.foldername(name))[1]
      AND (s.student_user_id = auth.uid() OR s.instructor_id = public.current_instructor_id())
  )
);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_sessions;
