-- Defense-in-depth: explicitly deny direct client writes to lesson_access_logs.
-- All inserts must come from the get-lesson-video edge function via service role (bypasses RLS).
CREATE POLICY "Block client inserts on lesson_access_logs"
  ON public.lesson_access_logs
  AS RESTRICTIVE
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (false);

CREATE POLICY "Block client updates on lesson_access_logs"
  ON public.lesson_access_logs
  AS RESTRICTIVE
  FOR UPDATE
  TO anon, authenticated
  USING (false);

CREATE POLICY "Block client deletes on lesson_access_logs"
  ON public.lesson_access_logs
  AS RESTRICTIVE
  FOR DELETE
  TO anon, authenticated
  USING (false);

-- Reaffirm column-level revokes on discount_coupons sensitive columns (idempotent safety net).
REVOKE SELECT (per_user_limit, max_redemptions, redemption_count, allowed_market_ids, allowed_plan_ids)
  ON public.discount_coupons FROM anon, authenticated;