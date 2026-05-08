
DROP POLICY IF EXISTS "Public can read social links" ON public.app_settings;

CREATE OR REPLACE VIEW public.app_settings_public
WITH (security_invoker = false) AS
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
  social_share_message
FROM public.app_settings;

REVOKE ALL ON public.app_settings_public FROM PUBLIC;
GRANT SELECT ON public.app_settings_public TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone authenticated can view teams" ON public.teams;
CREATE POLICY "Admins or members can view teams"
ON public.teams FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role)
  OR EXISTS (
    SELECT 1 FROM public.team_members tm
    WHERE tm.team_id = teams.id AND tm.user_id = auth.uid()
  )
);

ALTER FUNCTION public.delete_email(text, bigint) SET search_path = public;
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = public;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = public;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = public;
