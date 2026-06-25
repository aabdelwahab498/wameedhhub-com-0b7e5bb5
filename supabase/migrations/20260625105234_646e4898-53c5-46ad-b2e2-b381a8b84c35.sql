DROP POLICY IF EXISTS "Approved reviews readable for public view" ON public.course_reviews;
DROP POLICY IF EXISTS "Public reads enabled rows via view" ON public.tracking_integrations;
REVOKE SELECT ON public.course_reviews FROM anon;
REVOKE SELECT ON public.tracking_integrations FROM anon;