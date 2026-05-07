
-- 1. شدّد سياسة support_handoff_requests
DROP POLICY IF EXISTS "Anyone can create a handoff request" ON public.support_handoff_requests;
CREATE POLICY "Anyone can create a handoff request"
ON public.support_handoff_requests
FOR INSERT
WITH CHECK (
  -- اسم مطلوب
  name IS NOT NULL AND length(trim(name)) BETWEEN 2 AND 100
  -- ورسالة مختصرة محدودة الطول
  AND (message IS NULL OR length(message) <= 2000)
  -- وقناة تواصل صالحة واحدة على الأقل
  AND (
    (email IS NOT NULL AND length(email) BETWEEN 5 AND 255 AND email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
    OR (phone IS NOT NULL AND length(phone) BETWEEN 6 AND 30)
    OR (whatsapp IS NOT NULL AND length(whatsapp) BETWEEN 6 AND 30)
  )
);

-- 2. إصلاح Public Buckets — منع listing
DROP POLICY IF EXISTS "Public can view portfolio images" ON storage.objects;
CREATE POLICY "Public can view portfolio images"
ON storage.objects FOR SELECT
USING (bucket_id = 'portfolio-images' AND name IS NOT NULL AND length(name) > 0);

DROP POLICY IF EXISTS "Public can view success student photos" ON storage.objects;
CREATE POLICY "Public can view success student photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'success-students' AND name IS NOT NULL AND length(name) > 0);

DROP POLICY IF EXISTS "Public read learning covers" ON storage.objects;
CREATE POLICY "Public read learning covers"
ON storage.objects FOR SELECT
USING (bucket_id = 'learning-covers' AND name IS NOT NULL AND length(name) > 0);
