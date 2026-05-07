
ALTER TABLE public.courses_page_settings
  ADD COLUMN IF NOT EXISTS courses_whatsapp_number text;

CREATE TABLE IF NOT EXISTS public.courses_faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_ar text NOT NULL,
  question_en text NOT NULL,
  answer_ar text NOT NULL,
  answer_en text NOT NULL,
  keywords text,
  position integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.courses_faqs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active courses faqs"
  ON public.courses_faqs FOR SELECT
  USING (active = true OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage courses faqs"
  ON public.courses_faqs FOR ALL
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_courses_faqs_updated_at
  BEFORE UPDATE ON public.courses_faqs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
