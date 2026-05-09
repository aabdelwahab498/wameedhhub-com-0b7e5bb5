REVOKE EXECUTE ON FUNCTION public.has_active_learning_subscription(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.has_active_learning_subscription(uuid) TO authenticated;