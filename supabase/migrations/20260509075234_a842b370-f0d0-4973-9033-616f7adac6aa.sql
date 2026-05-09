
-- 1) Recreate views with security_invoker so they respect caller's RLS
ALTER VIEW public.app_settings_public SET (security_invoker = on);
ALTER VIEW public.instructors_public SET (security_invoker = on);
ALTER VIEW public.course_lessons_public SET (security_invoker = on);
ALTER VIEW public.course_tutors_public SET (security_invoker = on);

-- 2) Course reviews: hide student_email from public.
-- Drop the public SELECT policy (it allowed anon to read student_email).
DROP POLICY IF EXISTS "Public can view approved reviews" ON public.course_reviews;

-- Create a safe public view excluding student_email
CREATE OR REPLACE VIEW public.course_reviews_public
WITH (security_invoker = on) AS
SELECT
  id, course_id, student_name, student_avatar_url,
  rating, comment, source, source_url, status, is_featured,
  created_at
FROM public.course_reviews
WHERE status = 'approved';

GRANT SELECT ON public.course_reviews_public TO anon, authenticated;

-- Allow the view to actually return rows by adding a narrowly-scoped SELECT
-- policy on the base table that still works under security_invoker.
-- (Owner + admin policies remain; this one is read-only of approved rows.)
CREATE POLICY "Approved reviews readable for public view"
  ON public.course_reviews FOR SELECT
  TO anon, authenticated
  USING (status = 'approved');

-- NOTE: The view excludes student_email, but the base policy above would
-- still expose email if queried directly. Restrict it: replace with a stricter
-- policy that grants direct access ONLY when student_email is not selected
-- is impossible at SQL level, so revoke direct table SELECT on student_email
-- via column privileges instead.
REVOKE SELECT ON public.course_reviews FROM anon;
REVOKE SELECT (student_email) ON public.course_reviews FROM authenticated;
GRANT SELECT (id, course_id, enrollment_id, student_user_id, student_name,
  student_avatar_url, rating, comment, source, source_url, status,
  is_featured, reviewed_by, reviewed_at, created_at, updated_at)
  ON public.course_reviews TO authenticated;
