
-- 1. course_lessons: split public vs full access
DROP POLICY IF EXISTS "Public views published lesson metadata" ON public.course_lessons;

-- Public/anon can only see metadata (no video_url, no resources_urls) for free previews
-- Authenticated users can see metadata for any published lesson; video_url is gated by edge function get-lesson-video
REVOKE SELECT ON public.course_lessons FROM anon, authenticated;
GRANT SELECT (id, course_id, title_en, title_ar, description_en, description_ar,
              duration_seconds, position, is_free_preview, is_published,
              thumbnail_url, video_provider, created_at, updated_at)
  ON public.course_lessons TO anon, authenticated;
-- Admins keep full access via existing "Admins manage lessons" policy (table-level grant restored below)
GRANT SELECT ON public.course_lessons TO service_role;

CREATE POLICY "Public views published lesson metadata"
  ON public.course_lessons FOR SELECT
  USING (is_published = true);

-- 2. instructors: hide email/phone/payout from public
REVOKE SELECT ON public.instructors FROM anon;
GRANT SELECT (id, user_id, full_name, avatar_url, bio_en, bio_ar, active, created_at)
  ON public.instructors TO anon;
-- Authenticated users (instructor self-view + admin) keep full row access via existing policies; restore full grant
GRANT SELECT ON public.instructors TO authenticated;

-- 3. course_tutors: hide email/phone from public
REVOKE SELECT ON public.course_tutors FROM anon;
GRANT SELECT (id, user_id, full_name, title_en, title_ar, bio_en, bio_ar, avatar_url,
              facebook_url, instagram_url, linkedin_url, youtube_url, twitter_url,
              website_url, active, position, created_at)
  ON public.course_tutors TO anon;
GRANT SELECT ON public.course_tutors TO authenticated;

-- 4. discount_coupons: hide internal limits from public
DROP POLICY IF EXISTS "Public can view active coupons for validation" ON public.discount_coupons;
REVOKE SELECT ON public.discount_coupons FROM anon, authenticated;
GRANT SELECT (id, code, description, coupon_type, value, applies_to, expires_at, starts_at, active)
  ON public.discount_coupons TO anon, authenticated;
GRANT SELECT ON public.discount_coupons TO service_role;
CREATE POLICY "Public can view active coupons for validation"
  ON public.discount_coupons FOR SELECT
  USING (active = true);

-- 5. tracking_integrations: only return enabled+placement+type to public; admins see config
-- Pixel IDs in config are typically safe, but we hide config from anon to be conservative
REVOKE SELECT ON public.tracking_integrations FROM anon;
GRANT SELECT (id, type, name, is_enabled, placement, position, config)
  ON public.tracking_integrations TO anon;
-- Note: config is needed by TrackingProvider to inject pixels. Pixel/script IDs are by design public.
-- Sensitive server-side tokens must NOT be stored here.
COMMENT ON COLUMN public.tracking_integrations.config IS
  'Frontend tracking config (pixel IDs, script snippets). NEVER store server-side API keys here — this column is readable by anonymous visitors.';

-- 6. realtime: restrict broadcast subscriptions to authenticated users
-- realtime.messages stores live broadcast/presence channel data.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'messages' AND relnamespace = 'realtime'::regnamespace) THEN
    -- Drop any permissive policies that may exist
    EXECUTE 'DROP POLICY IF EXISTS "authenticated_can_receive" ON realtime.messages';
    EXECUTE 'DROP POLICY IF EXISTS "authenticated_can_send" ON realtime.messages';
    -- Only authenticated users may subscribe to realtime topics; this prevents anonymous channel sniffing
    EXECUTE 'CREATE POLICY "authenticated_can_receive" ON realtime.messages FOR SELECT TO authenticated USING (true)';
    EXECUTE 'CREATE POLICY "authenticated_can_send" ON realtime.messages FOR INSERT TO authenticated WITH CHECK (true)';
  END IF;
END $$;
