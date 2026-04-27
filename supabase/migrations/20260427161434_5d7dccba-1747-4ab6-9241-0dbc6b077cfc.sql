ALTER TABLE public.ad_campaigns
ADD COLUMN IF NOT EXISTS manager_id uuid;

CREATE INDEX IF NOT EXISTS idx_ad_campaigns_manager_id ON public.ad_campaigns(manager_id);

-- Allow campaign managers to view their own assigned campaigns
DROP POLICY IF EXISTS "Managers view their campaigns" ON public.ad_campaigns;
CREATE POLICY "Managers view their campaigns"
ON public.ad_campaigns
FOR SELECT
TO authenticated
USING (manager_id = auth.uid());