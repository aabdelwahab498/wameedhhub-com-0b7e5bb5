ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS renewal_reminder_days integer[] NOT NULL DEFAULT ARRAY[7,3,1];

-- expose via the public view
DROP VIEW IF EXISTS public.app_settings_public CASCADE;
CREATE VIEW public.app_settings_public AS
SELECT
  id,
  whatsapp_number,
  whatsapp_community_url,
  contact_email,
  notify_on_new_lead,
  facebook_page_url,
  instagram_page_url,
  linkedin_page_url,
  messenger_url,
  telegram_url,
  youtube_url,
  social_share_message,
  renewal_reminder_days
FROM public.app_settings;

GRANT SELECT ON public.app_settings_public TO anon, authenticated;