-- Add social share URLs to app_settings
ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS facebook_page_url TEXT,
  ADD COLUMN IF NOT EXISTS instagram_page_url TEXT,
  ADD COLUMN IF NOT EXISTS social_share_message TEXT;

-- Enum for share platforms
DO $$ BEGIN
  CREATE TYPE public.social_share_platform AS ENUM ('facebook', 'instagram', 'twitter', 'linkedin', 'tiktok', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.social_share_status AS ENUM ('pending', 'verified', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Client social shares table
CREATE TABLE IF NOT EXISTS public.client_social_shares (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL,
  client_user_id UUID,
  client_email TEXT NOT NULL,
  platform public.social_share_platform NOT NULL,
  post_url TEXT NOT NULL,
  note TEXT,
  status public.social_share_status NOT NULL DEFAULT 'pending',
  reviewed_by UUID,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.client_social_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage client social shares"
ON public.client_social_shares
FOR ALL TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Clients submit social shares for their projects"
ON public.client_social_shares
FOR INSERT TO authenticated
WITH CHECK (
  project_id IN (
    SELECT id FROM public.projects
    WHERE client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email')
  )
);

CREATE POLICY "Clients view their own social shares"
ON public.client_social_shares
FOR SELECT TO authenticated
USING (
  client_user_id = auth.uid()
  OR client_email = (auth.jwt() ->> 'email')
  OR project_id IN (
    SELECT id FROM public.projects
    WHERE client_user_id = auth.uid() OR client_email = (auth.jwt() ->> 'email')
  )
);

CREATE POLICY "Team views their project social shares"
ON public.client_social_shares
FOR SELECT TO authenticated
USING (
  project_id IN (
    SELECT id FROM public.projects
    WHERE team_id IN (SELECT team_id FROM public.user_team_ids(auth.uid()))
  )
);

-- Auto updated_at
CREATE TRIGGER trg_client_social_shares_updated_at
BEFORE UPDATE ON public.client_social_shares
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Notify admin on new share
CREATE OR REPLACE FUNCTION public.notify_new_social_share()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (type, title, body, link)
  VALUES (
    'system',
    'Client shared on ' || NEW.platform::text,
    coalesce(NEW.client_email, '') || ' posted a testimonial on ' || NEW.platform::text,
    '/admin/workflow'
  );
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_client_social_shares_notify
AFTER INSERT ON public.client_social_shares
FOR EACH ROW EXECUTE FUNCTION public.notify_new_social_share();