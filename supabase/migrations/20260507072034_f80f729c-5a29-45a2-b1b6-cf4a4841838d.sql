
-- ============================================================
-- Security Hardening Migration #1
-- 1) Fix touch_updated_at: missing SET search_path
-- 2) Revoke EXECUTE from anon + PUBLIC on all SECURITY DEFINER
--    functions in the public schema. Authenticated keeps access
--    where the default grant exists; trigger-only functions don't
--    need any grant (triggers run with definer privileges).
-- ============================================================

-- 1) Fix mutable search_path
CREATE OR REPLACE FUNCTION public.touch_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- 2) Revoke anon access to all SECURITY DEFINER public functions
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT n.nspname, p.proname,
           pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef = true
  LOOP
    EXECUTE format(
      'REVOKE EXECUTE ON FUNCTION %I.%I(%s) FROM PUBLIC, anon;',
      r.nspname, r.proname, r.args
    );
  END LOOP;
END;
$$;

-- 3) Re-grant EXECUTE to authenticated for functions that are
--    actually called from client code (RPCs). Trigger-only
--    functions remain without any grant.
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_active_subscription(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_team_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_any_team_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_instructor_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_instructor_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_team_ids(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_can_access_course(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_subscription(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_handover(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reveal_handover_credential(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_handover_credential(uuid, uuid, text, text, text, text, text, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_handover_action(uuid, handover_audit_action, uuid, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_team_wallet(uuid, uuid, wallet_type, text, text, text, text, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_team_wallet(uuid, uuid, wallet_type, text, text, text, text, text, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_wallet_account_number(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_team_members() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(uuid, app_role, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_monthly_finance_summary(date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_extend_subscription(uuid, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_cancel_subscription(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_change_subscription_plan(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reactivate_subscription(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_generate_monthly_payouts(date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_revenue_analytics() TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_coupon(text, uuid, uuid, bigint, bigint, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.distribute_enrollment_revenue(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_course_stats(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_course_live_seats(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.scan_workflow_issues() TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_invoice_number() TO authenticated;
