
CREATE TYPE public.support_handoff_status AS ENUM ('pending', 'contacted', 'in_progress', 'closed');

CREATE TABLE public.support_handoff_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  email TEXT,
  phone TEXT,
  whatsapp TEXT,
  business_type TEXT,
  market TEXT,
  lang TEXT,
  message TEXT,
  source TEXT DEFAULT 'wamdah',
  status public.support_handoff_status NOT NULL DEFAULT 'pending',
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  contacted_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_support_handoff_status ON public.support_handoff_requests(status);
CREATE INDEX idx_support_handoff_created ON public.support_handoff_requests(created_at DESC);

ALTER TABLE public.support_handoff_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create a handoff request"
  ON public.support_handoff_requests
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can view all handoff requests"
  ON public.support_handoff_requests
  FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update handoff requests"
  ON public.support_handoff_requests
  FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete handoff requests"
  ON public.support_handoff_requests
  FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_support_handoff_updated_at
  BEFORE UPDATE ON public.support_handoff_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.notify_new_support_handoff()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.notifications (type, title, body, link)
  VALUES (
    'system',
    '🆘 عميل يطلب التحدّث مع خدمة العملاء',
    COALESCE(NEW.name, NEW.email, 'عميل') || COALESCE(' • ' || NEW.business_type, '') || COALESCE(' • ' || NEW.phone, ''),
    '/admin/support-handoff'
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_new_support_handoff
  AFTER INSERT ON public.support_handoff_requests
  FOR EACH ROW EXECUTE FUNCTION public.notify_new_support_handoff();
