-- 1) course_lessons: tighten SELECT to admin / enrolled / subscribed / free_preview
DROP POLICY IF EXISTS "Authenticated views published lesson metadata" ON public.course_lessons;

CREATE POLICY "Authenticated read lessons with access"
ON public.course_lessons
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR (
    is_published = true AND (
      is_free_preview = true
      OR EXISTS (
        SELECT 1 FROM public.course_enrollments e
        WHERE e.course_id = course_lessons.course_id
          AND e.student_user_id = auth.uid()
          AND e.status IN ('active','completed')
      )
      OR EXISTS (
        SELECT 1 FROM public.student_subscriptions s
        WHERE s.student_user_id = auth.uid()
          AND s.status = 'active'
          AND (s.expires_at IS NULL OR s.expires_at > now())
      )
    )
  )
);

-- 2) course_tutors: drop public read, expose only safe columns via view
DROP POLICY IF EXISTS "Public can view active tutors" ON public.course_tutors;

DROP VIEW IF EXISTS public.course_tutors_public;
CREATE VIEW public.course_tutors_public
WITH (security_invoker = false) AS
SELECT id, full_name, avatar_url, title_en, title_ar, bio_en, bio_ar, position, active, created_at
FROM public.course_tutors
WHERE active = true;

REVOKE ALL ON public.course_tutors_public FROM PUBLIC;
GRANT SELECT ON public.course_tutors_public TO anon, authenticated;

-- Restore authenticated read for admin UIs that select * (admin policy already covers admins,
-- but the admin Courses page expects to list tutors). Add an authenticated read policy that
-- only returns safe columns is impossible at policy level, so: admins use ALL policy, others
-- must use the view. Admin Courses.tsx uses authenticated session — admin policy covers it.

-- 3) discount_coupons: drop public read; client must use validate_coupon RPC
DROP POLICY IF EXISTS "Public can view active coupons for validation" ON public.discount_coupons;
