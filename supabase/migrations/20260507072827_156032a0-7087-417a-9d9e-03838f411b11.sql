
-- إلغاء EXECUTE من authenticated و anon على كل SECURITY DEFINER في public
DO $$
DECLARE
  r record;
  allowed text[] := ARRAY[
    'admin_cancel_subscription',
    'admin_change_subscription_plan',
    'admin_extend_subscription',
    'admin_generate_monthly_payouts',
    'admin_list_team_members',
    'admin_monthly_finance_summary',
    'admin_reactivate_subscription',
    'admin_revenue_analytics',
    'admin_set_user_role',
    'admin_upsert_handover_credential',
    'get_wallet_account_number',
    'log_handover_action',
    'reveal_handover_credential',
    'scan_workflow_issues',
    'upsert_team_wallet',
    'validate_coupon'
  ];
  sig text;
BEGIN
  FOR r IN
    SELECT n.nspname, p.proname,
           pg_catalog.pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef = true
  LOOP
    sig := format('%I.%I(%s)', r.nspname, r.proname, r.args);
    -- ألغِ من الجميع أولاً
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', sig);
    -- أعد المنح فقط للـ RPCs المسموحة
    IF r.proname = ANY(allowed) THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', sig);
    END IF;
  END LOOP;
END $$;
