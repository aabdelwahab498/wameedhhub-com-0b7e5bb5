
REVOKE EXECUTE ON FUNCTION public.reveal_handover_credential(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.log_handover_action(uuid, public.handover_audit_action, uuid, text, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_upsert_handover_credential(uuid, uuid, text, text, text, text, text, int) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_access_handover(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public._get_handover_encryption_key() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_new_handover_support() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.auto_create_handover_on_delivery() FROM PUBLIC, anon, authenticated;
