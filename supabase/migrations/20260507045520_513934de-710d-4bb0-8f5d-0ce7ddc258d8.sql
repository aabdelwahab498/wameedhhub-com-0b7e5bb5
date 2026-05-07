-- Page settings (single row)
CREATE TABLE public.courses_page_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hero_badge_ar text NOT NULL DEFAULT 'كورساتنا',
  hero_badge_en text NOT NULL DEFAULT 'Our Courses',
  hero_title_ar text NOT NULL DEFAULT 'خليك ذكي واستثمر في نفسك صح',
  hero_title_en text NOT NULL DEFAULT 'Be smart — invest in yourself the right way',
  hero_subtitle_ar text NOT NULL DEFAULT 'وكمان بعد انتهاء رحلتنا، فيه طلبة هيتم ترشيحهم لوركشوب مجاني أو للعمل معانا كمدربين أو مقدمي خدمة.',
  hero_subtitle_en text NOT NULL DEFAULT 'And after your journey with us, top students get nominated for a free workshop — or to join us as trainers or service providers.',
  hero_highlight_ar text NOT NULL DEFAULT 'بنوظّف الكفاءات اللي بتتخرج من كورساتنا وورشنا في كل المجالات.',
  hero_highlight_en text NOT NULL DEFAULT 'We are hiring qualified talents from our courses & workshops — in all fields.',
  marquee_badge_ar text NOT NULL DEFAULT 'نماذج من نجاحاتنا',
  marquee_badge_en text NOT NULL DEFAULT 'Success stories',
  marquee_title_ar text NOT NULL DEFAULT 'طلبة شاركونا النجاح وأصبحوا مدربين ومزودي خدمة ورواد أعمال',
  marquee_title_en text NOT NULL DEFAULT 'Students who became trainers, service providers & successful entrepreneurs',
  marquee_stat_ar text NOT NULL DEFAULT 'أكثر من +500 طالب وطالبة',
  marquee_stat_en text NOT NULL DEFAULT '+500 students & graduates',
  community_facebook_url text,
  community_whatsapp_url text,
  community_telegram_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.courses_page_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read courses page settings"
  ON public.courses_page_settings FOR SELECT
  USING (true);

CREATE POLICY "Admins manage courses page settings"
  ON public.courses_page_settings FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER courses_page_settings_updated_at
  BEFORE UPDATE ON public.courses_page_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed single row
INSERT INTO public.courses_page_settings (id) VALUES (gen_random_uuid());

-- Success students
CREATE TABLE public.success_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  photo_url text NOT NULL,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  role_ar text NOT NULL,
  role_en text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.success_students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active success students"
  ON public.success_students FOR SELECT
  USING (active = true);

CREATE POLICY "Admins manage success students"
  ON public.success_students FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_success_students_position ON public.success_students(position) WHERE active = true;

CREATE TRIGGER success_students_updated_at
  BEFORE UPDATE ON public.success_students
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for student photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('success-students', 'success-students', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/jpg']);

CREATE POLICY "Public can view success student photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'success-students');

CREATE POLICY "Admins upload success student photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'success-students' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins update success student photos"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'success-students' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins delete success student photos"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'success-students' AND has_role(auth.uid(), 'admin'::app_role));