GRANT SELECT, INSERT, UPDATE ON public.app_settings TO authenticated;

ALTER VIEW public.app_settings_public SET (security_invoker = off);