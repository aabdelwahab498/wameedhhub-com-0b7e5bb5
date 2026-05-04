
REVOKE EXECUTE ON FUNCTION public.user_can_access_course(UUID, UUID) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_active_subscription(UUID) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.user_can_access_course(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_subscription(UUID) TO authenticated;
