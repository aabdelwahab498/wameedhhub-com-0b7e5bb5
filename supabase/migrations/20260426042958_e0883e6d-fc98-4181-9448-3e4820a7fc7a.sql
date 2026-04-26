CREATE TYPE ad_platform AS ENUM ('facebook', 'instagram', 'meta', 'tiktok', 'google', 'youtube', 'snapchat', 'twitter', 'linkedin', 'other');
CREATE TYPE ad_campaign_status AS ENUM ('draft', 'active', 'paused', 'ended');

CREATE TABLE public.ad_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  platform_url TEXT NOT NULL,
  platform ad_platform NOT NULL DEFAULT 'other',
  status ad_campaign_status NOT NULL DEFAULT 'draft',
  utm_campaign TEXT,
  start_date DATE,
  end_date DATE,
  budget_cents INTEGER NOT NULL DEFAULT 0,
  spend_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'usd',
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  conversions INTEGER NOT NULL DEFAULT 0,
  creative_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ad_campaigns_status ON public.ad_campaigns(status);
CREATE INDEX idx_ad_campaigns_utm ON public.ad_campaigns(utm_campaign) WHERE utm_campaign IS NOT NULL;

ALTER TABLE public.ad_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage ad campaigns"
ON public.ad_campaigns FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER trg_ad_campaigns_updated_at
BEFORE UPDATE ON public.ad_campaigns
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at();

-- Validation: name length, URL format
ALTER TABLE public.ad_campaigns
  ADD CONSTRAINT ad_campaigns_name_length CHECK (char_length(trim(name)) BETWEEN 1 AND 200),
  ADD CONSTRAINT ad_campaigns_url_length CHECK (char_length(platform_url) BETWEEN 5 AND 2000);