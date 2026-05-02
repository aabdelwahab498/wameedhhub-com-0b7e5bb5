-- ============================================
-- COURSE CATEGORIES
-- ============================================
CREATE TABLE public.course_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description_en TEXT,
  description_ar TEXT,
  icon TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.course_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active course categories"
  ON public.course_categories FOR SELECT
  USING (active = true);

CREATE POLICY "Admins manage course categories"
  ON public.course_categories FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_course_categories_updated_at
  BEFORE UPDATE ON public.course_categories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- COURSE TUTORS
-- ============================================
CREATE TABLE public.course_tutors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  full_name TEXT NOT NULL,
  title_en TEXT,
  title_ar TEXT,
  bio_en TEXT,
  bio_ar TEXT,
  avatar_url TEXT,
  email TEXT,
  phone TEXT,
  facebook_url TEXT,
  instagram_url TEXT,
  linkedin_url TEXT,
  youtube_url TEXT,
  twitter_url TEXT,
  website_url TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.course_tutors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active tutors"
  ON public.course_tutors FOR SELECT
  USING (active = true);

CREATE POLICY "Admins manage tutors"
  ON public.course_tutors FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_course_tutors_updated_at
  BEFORE UPDATE ON public.course_tutors
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- COURSES
-- ============================================
CREATE TYPE public.course_level AS ENUM ('beginner', 'intermediate', 'advanced', 'all_levels');
CREATE TYPE public.course_status AS ENUM ('draft', 'published', 'archived');

CREATE TABLE public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.course_categories(id) ON DELETE SET NULL,
  tutor_id UUID REFERENCES public.course_tutors(id) ON DELETE SET NULL,
  title_en TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  slug TEXT UNIQUE,
  short_description_en TEXT,
  short_description_ar TEXT,
  description_en TEXT,
  description_ar TEXT,
  cover_image_url TEXT,
  trailer_video_url TEXT,
  level course_level NOT NULL DEFAULT 'all_levels',
  status course_status NOT NULL DEFAULT 'draft',
  price_cents BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  duration_hours NUMERIC(6,2),
  total_lessons INTEGER NOT NULL DEFAULT 0,
  language TEXT NOT NULL DEFAULT 'ar',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  facebook_url TEXT,
  instagram_url TEXT,
  youtube_url TEXT,
  whatsapp_group_url TEXT,
  external_enroll_url TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  enrollment_count INTEGER NOT NULL DEFAULT 0,
  average_rating NUMERIC(3,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_courses_category ON public.courses(category_id);
CREATE INDEX idx_courses_tutor ON public.courses(tutor_id);
CREATE INDEX idx_courses_status ON public.courses(status);

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published courses"
  ON public.courses FOR SELECT
  USING (status = 'published');

CREATE POLICY "Admins manage courses"
  ON public.courses FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- COURSE ENROLLMENTS
-- ============================================
CREATE TYPE public.enrollment_status AS ENUM ('pending_payment', 'active', 'completed', 'cancelled', 'refunded');

CREATE TABLE public.course_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_user_id UUID,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  student_phone TEXT,
  status enrollment_status NOT NULL DEFAULT 'pending_payment',
  amount_paid_cents BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_method TEXT,
  payment_reference TEXT,
  payment_proof_url TEXT,
  notes TEXT,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  activated_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  added_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_enrollments_course ON public.course_enrollments(course_id);
CREATE INDEX idx_enrollments_student ON public.course_enrollments(student_user_id);
CREATE INDEX idx_enrollments_email ON public.course_enrollments(student_email);

ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage enrollments"
  ON public.course_enrollments FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Students view own enrollments"
  ON public.course_enrollments FOR SELECT
  USING (
    student_user_id = auth.uid()
    OR student_email = (auth.jwt() ->> 'email')
  );

CREATE TRIGGER update_course_enrollments_updated_at
  BEFORE UPDATE ON public.course_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- COURSE REVIEWS
-- ============================================
CREATE TYPE public.review_source AS ENUM ('platform', 'facebook', 'instagram', 'google', 'youtube', 'whatsapp', 'other');
CREATE TYPE public.review_status AS ENUM ('pending', 'approved', 'rejected');

CREATE TABLE public.course_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  enrollment_id UUID REFERENCES public.course_enrollments(id) ON DELETE SET NULL,
  student_user_id UUID,
  student_name TEXT NOT NULL,
  student_email TEXT,
  student_avatar_url TEXT,
  rating SMALLINT NOT NULL,
  comment TEXT,
  source review_source NOT NULL DEFAULT 'platform',
  source_url TEXT,
  status review_status NOT NULL DEFAULT 'pending',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_course_reviews_course ON public.course_reviews(course_id);
CREATE INDEX idx_course_reviews_status ON public.course_reviews(status);

ALTER TABLE public.course_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view approved reviews"
  ON public.course_reviews FOR SELECT
  USING (status = 'approved');

CREATE POLICY "Admins manage reviews"
  ON public.course_reviews FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Students submit reviews on enrolled courses"
  ON public.course_reviews FOR INSERT
  WITH CHECK (
    student_user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.course_enrollments e
      WHERE e.course_id = course_reviews.course_id
        AND e.student_user_id = auth.uid()
        AND e.status IN ('active', 'completed')
    )
  );

CREATE POLICY "Students view own reviews"
  ON public.course_reviews FOR SELECT
  USING (student_user_id = auth.uid());

-- Validation trigger on rating
CREATE OR REPLACE FUNCTION public.validate_course_review_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.rating < 1 OR NEW.rating > 5 THEN
    RAISE EXCEPTION 'Rating must be between 1 and 5';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_course_review
  BEFORE INSERT OR UPDATE ON public.course_reviews
  FOR EACH ROW EXECUTE FUNCTION public.validate_course_review_rating();

CREATE TRIGGER update_course_reviews_updated_at
  BEFORE UPDATE ON public.course_reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- AUTO-UPDATE COURSE STATS
-- ============================================
CREATE OR REPLACE FUNCTION public.refresh_course_stats(_course_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.courses c
  SET
    enrollment_count = (
      SELECT COUNT(*) FROM public.course_enrollments
      WHERE course_id = _course_id AND status IN ('active', 'completed')
    ),
    average_rating = COALESCE((
      SELECT ROUND(AVG(rating)::numeric, 2) FROM public.course_reviews
      WHERE course_id = _course_id AND status = 'approved'
    ), 0)
  WHERE c.id = _course_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_refresh_course_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.refresh_course_stats(OLD.course_id);
    RETURN OLD;
  ELSE
    PERFORM public.refresh_course_stats(NEW.course_id);
    RETURN NEW;
  END IF;
END;
$$;

CREATE TRIGGER refresh_stats_on_enrollment
  AFTER INSERT OR UPDATE OR DELETE ON public.course_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.trg_refresh_course_stats();

CREATE TRIGGER refresh_stats_on_review
  AFTER INSERT OR UPDATE OR DELETE ON public.course_reviews
  FOR EACH ROW EXECUTE FUNCTION public.trg_refresh_course_stats();

-- ============================================
-- SEED DEFAULT CATEGORIES
-- ============================================
INSERT INTO public.course_categories (code, name_en, name_ar, icon, position) VALUES
  ('digital_marketing', 'Digital Marketing', 'التسويق الرقمي', 'Megaphone', 1),
  ('programming', 'Programming', 'البرمجة', 'Code2', 2),
  ('designing', 'Designing', 'التصميم', 'Palette', 3),
  ('content', 'Content', 'المحتوى', 'PenTool', 4),
  ('soft_skills', 'Soft Skills', 'المهارات الشخصية', 'Brain', 5),
  ('business', 'Business', 'الأعمال', 'Briefcase', 6);
