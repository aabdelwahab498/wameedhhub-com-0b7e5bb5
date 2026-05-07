
-- 1. course_lessons: ensure column-level grants (revoke table-level)
REVOKE SELECT ON public.course_lessons FROM anon, authenticated;
GRANT SELECT (id, course_id, title_en, title_ar, description_en, description_ar,
              duration_seconds, position, is_free_preview, is_published,
              thumbnail_url, video_provider, created_at, updated_at)
  ON public.course_lessons TO anon, authenticated;

-- 2. course_enrollments: remove public read-by-id (PII leak)
DROP POLICY IF EXISTS "Public can read enrollment by id" ON public.course_enrollments;
-- Keep: "Students view own enrollments", "Admins manage enrollments", "Anyone can enroll in a course" (INSERT)

-- 3. course_certificates: remove blanket public SELECT, expose verify via RPC
DROP POLICY IF EXISTS "Public verifies by code" ON public.course_certificates;

CREATE OR REPLACE FUNCTION public.verify_certificate(_code text)
RETURNS TABLE(
  certificate_number text,
  course_title_en text,
  course_title_ar text,
  issued_at timestamptz,
  student_first_name text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    cc.certificate_number,
    co.title_en,
    co.title_ar,
    cc.issued_at,
    -- only first name to avoid full PII
    split_part(cc.user_full_name, ' ', 1) AS student_first_name
  FROM public.course_certificates cc
  JOIN public.courses co ON co.id = cc.course_id
  WHERE cc.verification_code = _code
  LIMIT 1
$$;
GRANT EXECUTE ON FUNCTION public.verify_certificate(text) TO anon, authenticated;

-- 4. app_settings: column-level grant for public; hide webhook/contact/stripe key
REVOKE SELECT ON public.app_settings FROM anon, authenticated;
GRANT SELECT (id, whatsapp_number, facebook_page_url, instagram_page_url,
              social_share_message, linkedin_page_url, messenger_url,
              telegram_url, youtube_url, whatsapp_community_url, updated_at)
  ON public.app_settings TO anon, authenticated;

-- 5. realtime: tighten policy to topic-scoped per-user
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_class WHERE relname = 'messages' AND relnamespace = 'realtime'::regnamespace) THEN
    EXECUTE 'DROP POLICY IF EXISTS "authenticated_can_receive" ON realtime.messages';
    EXECUTE 'DROP POLICY IF EXISTS "authenticated_can_send" ON realtime.messages';
    -- Allow authenticated subscriptions only when:
    --   topic ends with the caller's user id (e.g. "notifications:<uid>", "chat:<uid>"), OR
    --   topic is a generic admin/public topic (admins handled via has_role)
    EXECUTE $POL$
      CREATE POLICY "user_scoped_topic_receive"
        ON realtime.messages
        FOR SELECT
        TO authenticated
        USING (
          realtime.topic() LIKE '%:' || auth.uid()::text
          OR public.has_role(auth.uid(), 'admin'::public.app_role)
        )
    $POL$;
    EXECUTE $POL$
      CREATE POLICY "user_scoped_topic_send"
        ON realtime.messages
        FOR INSERT
        TO authenticated
        WITH CHECK (
          realtime.topic() LIKE '%:' || auth.uid()::text
          OR public.has_role(auth.uid(), 'admin'::public.app_role)
        )
    $POL$;
  END IF;
END $$;
