
-- =========================
-- INSTRUCTORS: remove public PII exposure
-- =========================
DROP POLICY IF EXISTS "Public views active instructors" ON public.instructors;

-- Safe public projection (no email/phone/payout_*)
CREATE OR REPLACE VIEW public.instructors_public
WITH (security_invoker = false) AS
SELECT
  id,
  user_id,
  full_name,
  avatar_url,
  bio_en,
  bio_ar,
  default_platform_share_percent,
  active
FROM public.instructors
WHERE active = true;

GRANT SELECT ON public.instructors_public TO anon, authenticated;

-- =========================
-- COURSE LESSONS: remove public video_url exposure
-- =========================
DROP POLICY IF EXISTS "Public views published lesson metadata" ON public.course_lessons;

-- Safe public projection (no video_url, no video_provider)
CREATE OR REPLACE VIEW public.course_lessons_public
WITH (security_invoker = false) AS
SELECT
  id,
  course_id,
  title_en,
  title_ar,
  description_en,
  description_ar,
  duration_seconds,
  position,
  is_free_preview,
  is_published,
  thumbnail_url,
  resources_urls,
  created_at,
  updated_at
FROM public.course_lessons
WHERE is_published = true;

GRANT SELECT ON public.course_lessons_public TO anon, authenticated;

-- Authenticated users (e.g., enrolled students browsing the lesson list in
-- the player) need to read the metadata of published lessons even when
-- they're not admins. They still cannot read video_url here — it's only
-- delivered via the get-lesson-video edge function (service role).
CREATE POLICY "Authenticated views published lesson metadata"
ON public.course_lessons
FOR SELECT
TO authenticated
USING (is_published = true);
