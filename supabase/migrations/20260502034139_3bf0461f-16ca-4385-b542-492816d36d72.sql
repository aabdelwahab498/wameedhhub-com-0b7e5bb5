
-- Enum for integration types
CREATE TYPE public.tracking_integration_type AS ENUM (
  'facebook_pixel',
  'google_analytics',
  'google_tag_manager',
  'tiktok_pixel',
  'snapchat_pixel',
  'linkedin_insight',
  'custom_script'
);

CREATE TYPE public.tracking_script_placement AS ENUM ('head', 'body_end');

CREATE TABLE public.tracking_integrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type public.tracking_integration_type NOT NULL,
  name text NOT NULL,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_enabled boolean NOT NULL DEFAULT false,
  placement public.tracking_script_placement NOT NULL DEFAULT 'head',
  position integer NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tracking_integrations_enabled ON public.tracking_integrations (is_enabled, position);

ALTER TABLE public.tracking_integrations ENABLE ROW LEVEL SECURITY;

-- Public can read only enabled integrations (so frontend can inject)
CREATE POLICY "Public can view enabled tracking integrations"
ON public.tracking_integrations
FOR SELECT
TO anon, authenticated
USING (is_enabled = true);

-- Admins manage all
CREATE POLICY "Admins manage tracking integrations"
ON public.tracking_integrations
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

-- updated_at trigger
CREATE TRIGGER update_tracking_integrations_updated_at
BEFORE UPDATE ON public.tracking_integrations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
