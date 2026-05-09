
ALTER TABLE public.subscription_plans
  ADD COLUMN IF NOT EXISTS paddle_price_id_monthly text,
  ADD COLUMN IF NOT EXISTS paddle_price_id_yearly text,
  ADD COLUMN IF NOT EXISTS paddle_product_id text;

ALTER TABLE public.pricing_plans
  ADD COLUMN IF NOT EXISTS paddle_price_id_monthly text,
  ADD COLUMN IF NOT EXISTS paddle_price_id_yearly text,
  ADD COLUMN IF NOT EXISTS paddle_product_id text;

-- Returns true if the user currently has an active Paddle subscription
-- to a learning (Academy) product. Reads only from the `subscriptions`
-- table populated by the Paddle webhook handler.
-- The product_id is the Paddle external_id (human-readable), so all
-- Academy products are prefixed with `learn_`.
CREATE OR REPLACE FUNCTION public.has_active_learning_subscription(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subscriptions s
    WHERE s.user_id = _user_id
      AND s.product_id LIKE 'learn_%'
      AND (
        (s.status IN ('active', 'trialing', 'past_due')
          AND (s.current_period_end IS NULL OR s.current_period_end > now()))
        OR (s.status = 'canceled'
          AND s.current_period_end IS NOT NULL
          AND s.current_period_end > now())
      )
  );
$$;

-- Replace the lesson access policy to read entitlement from the Paddle
-- `subscriptions` table via the helper, while keeping admin override,
-- free preview, and per-course enrollment branches intact.
DROP POLICY IF EXISTS "Authenticated read lessons with access" ON public.course_lessons;

CREATE POLICY "Authenticated read lessons with access"
ON public.course_lessons
FOR SELECT
TO authenticated
USING (
  has_role(auth.uid(), 'admin'::app_role)
  OR (
    is_published = true
    AND (
      is_free_preview = true
      OR EXISTS (
        SELECT 1 FROM public.course_enrollments e
        WHERE e.course_id = course_lessons.course_id
          AND e.student_user_id = auth.uid()
          AND e.status IN ('active'::enrollment_status, 'completed'::enrollment_status)
      )
      OR public.has_active_learning_subscription(auth.uid())
    )
  )
);
