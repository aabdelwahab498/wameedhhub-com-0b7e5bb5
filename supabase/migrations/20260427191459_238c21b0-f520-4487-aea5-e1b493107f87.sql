
ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS linkedin_page_url text;

CREATE POLICY "Public can read social links"
ON public.app_settings
FOR SELECT
TO anon, authenticated
USING (true);
