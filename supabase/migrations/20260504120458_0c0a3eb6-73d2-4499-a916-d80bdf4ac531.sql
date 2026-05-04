
-- ============================================================
-- 1. ENUMS
-- ============================================================
DO $$ BEGIN
  CREATE TYPE subscription_plan_tier AS ENUM ('basic', 'pro', 'vip');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE student_subscription_status AS ENUM ('pending_payment', 'active', 'expired', 'cancelled', 'paused');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE lesson_access_result AS ENUM ('granted', 'denied_no_subscription', 'denied_expired', 'denied_device_limit', 'denied_not_enrolled', 'denied_plan_restriction');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================
-- 2. COURSE LESSONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.course_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  description_en TEXT,
  description_ar TEXT,
  -- Protected: never exposed to client directly
  video_url TEXT NOT NULL,
  video_provider TEXT NOT NULL DEFAULT 'youtube', -- youtube, vimeo, bunny
  duration_seconds INTEGER,
  position INTEGER NOT NULL DEFAULT 0,
  is_free_preview BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT true,
  thumbnail_url TEXT,
  resources_urls JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_lessons_course ON public.course_lessons(course_id, position);
ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;

-- Public can see lessons metadata (NOT video_url) - we'll filter in code/views
-- Admins manage everything
CREATE POLICY "Admins manage lessons" ON public.course_lessons
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Public sees metadata of published lessons
CREATE POLICY "Public views published lesson metadata" ON public.course_lessons
  FOR SELECT USING (is_published = true);

-- ============================================================
-- 3. SUBSCRIPTION PLANS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  tier subscription_plan_tier NOT NULL,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  tagline_en TEXT,
  tagline_ar TEXT,
  description_en TEXT,
  description_ar TEXT,
  badge_en TEXT,
  badge_ar TEXT,
  -- Features
  max_courses INTEGER, -- NULL = unlimited
  allowed_course_ids UUID[], -- For Basic plan course restrictions
  certificates_enabled BOOLEAN NOT NULL DEFAULT false,
  progress_tracking_enabled BOOLEAN NOT NULL DEFAULT false,
  direct_support_enabled BOOLEAN NOT NULL DEFAULT false,
  early_access_enabled BOOLEAN NOT NULL DEFAULT false,
  exclusive_content_enabled BOOLEAN NOT NULL DEFAULT false,
  monthly_session_enabled BOOLEAN NOT NULL DEFAULT false,
  max_devices INTEGER NOT NULL DEFAULT 1,
  features_en JSONB DEFAULT '[]'::jsonb,
  features_ar JSONB DEFAULT '[]'::jsonb,
  is_recommended BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage plans" ON public.subscription_plans
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Public views active plans" ON public.subscription_plans
  FOR SELECT USING (active = true);

-- ============================================================
-- 4. PLAN MARKET PRICES (multi-region pricing)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.plan_market_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES public.subscription_plans(id) ON DELETE CASCADE,
  market_code TEXT NOT NULL, -- 'EG', 'INTL', etc.
  currency TEXT NOT NULL DEFAULT 'USD',
  monthly_price_cents BIGINT NOT NULL DEFAULT 0,
  yearly_price_cents BIGINT NOT NULL DEFAULT 0,
  yearly_discount_percent NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(plan_id, market_code)
);

ALTER TABLE public.plan_market_prices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage plan prices" ON public.plan_market_prices
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Public views plan prices" ON public.plan_market_prices
  FOR SELECT USING (true);

-- ============================================================
-- 5. STUDENT SUBSCRIPTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.student_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_user_id UUID NOT NULL,
  student_email TEXT NOT NULL,
  plan_id UUID NOT NULL REFERENCES public.subscription_plans(id),
  -- Snapshot of plan price at time of purchase (price changes don't affect existing)
  locked_price_cents BIGINT NOT NULL,
  locked_currency TEXT NOT NULL DEFAULT 'USD',
  billing_period TEXT NOT NULL DEFAULT 'monthly', -- monthly, yearly
  status student_subscription_status NOT NULL DEFAULT 'pending_payment',
  -- Lifecycle
  started_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  auto_renew BOOLEAN NOT NULL DEFAULT false,
  -- Payment
  payment_method TEXT,
  payment_reference TEXT,
  payment_proof_url TEXT,
  stripe_subscription_id TEXT,
  -- Coupon
  applied_coupon_code TEXT,
  discount_amount_cents BIGINT DEFAULT 0,
  -- Audit
  notes TEXT,
  activated_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_subs_user ON public.student_subscriptions(student_user_id, status);
CREATE INDEX IF NOT EXISTS idx_student_subs_email ON public.student_subscriptions(student_email);
CREATE INDEX IF NOT EXISTS idx_student_subs_expires ON public.student_subscriptions(expires_at) WHERE status = 'active';

ALTER TABLE public.student_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage student subscriptions" ON public.student_subscriptions
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Students view own subscriptions" ON public.student_subscriptions
  FOR SELECT USING (
    student_user_id = auth.uid()
    OR student_email = (auth.jwt() ->> 'email')
  );

CREATE POLICY "Students create own subscription orders" ON public.student_subscriptions
  FOR INSERT WITH CHECK (
    student_user_id = auth.uid()
    AND status = 'pending_payment'
  );

-- ============================================================
-- 6. SUBSCRIPTION DEVICES (multi-device control)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.subscription_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.student_subscriptions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  device_fingerprint TEXT NOT NULL,
  device_label TEXT, -- e.g., "Chrome on Windows"
  user_agent TEXT,
  last_ip TEXT,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE(subscription_id, device_fingerprint)
);

CREATE INDEX IF NOT EXISTS idx_sub_devices_user ON public.subscription_devices(user_id);
ALTER TABLE public.subscription_devices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage devices" ON public.subscription_devices
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users view own devices" ON public.subscription_devices
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users delete own devices" ON public.subscription_devices
  FOR DELETE USING (user_id = auth.uid());

-- ============================================================
-- 7. LESSON PROGRESS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  lesson_id UUID NOT NULL REFERENCES public.course_lessons(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  watched_seconds INTEGER NOT NULL DEFAULT 0,
  last_position_seconds INTEGER NOT NULL DEFAULT 0,
  watch_percentage NUMERIC NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  first_watched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_watched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_user ON public.lesson_progress(user_id, course_id);
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view all progress" ON public.lesson_progress
  FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users manage own progress" ON public.lesson_progress
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================
-- 8. LESSON ACCESS LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.lesson_access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  user_email TEXT,
  lesson_id UUID REFERENCES public.course_lessons(id) ON DELETE SET NULL,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  result lesson_access_result NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  device_fingerprint TEXT,
  referer TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lesson_logs_user ON public.lesson_access_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lesson_logs_lesson ON public.lesson_access_logs(lesson_id, created_at DESC);
ALTER TABLE public.lesson_access_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view all logs" ON public.lesson_access_logs
  FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

-- Users can see their own access history
CREATE POLICY "Users view own logs" ON public.lesson_access_logs
  FOR SELECT USING (user_id = auth.uid());

-- ============================================================
-- 9. COURSE CERTIFICATES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.course_certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  user_email TEXT NOT NULL,
  user_full_name TEXT NOT NULL,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  certificate_number TEXT NOT NULL UNIQUE,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  pdf_url TEXT,
  verification_code TEXT NOT NULL UNIQUE,
  metadata JSONB DEFAULT '{}'::jsonb,
  UNIQUE(user_id, course_id)
);

ALTER TABLE public.course_certificates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage certificates" ON public.course_certificates
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users view own certificates" ON public.course_certificates
  FOR SELECT USING (user_id = auth.uid());

-- Public can verify a certificate by code
CREATE POLICY "Public verifies by code" ON public.course_certificates
  FOR SELECT USING (true);

-- ============================================================
-- 10. HELPER FUNCTIONS
-- ============================================================

-- Check if user has active subscription that grants access to a course
CREATE OR REPLACE FUNCTION public.user_can_access_course(_user_id UUID, _course_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  has_sub BOOLEAN;
  has_enrollment BOOLEAN;
BEGIN
  IF _user_id IS NULL THEN
    RETURN false;
  END IF;

  -- Check active subscription with access to this course
  SELECT EXISTS (
    SELECT 1
    FROM student_subscriptions s
    JOIN subscription_plans p ON p.id = s.plan_id
    WHERE s.student_user_id = _user_id
      AND s.status = 'active'
      AND s.expires_at > now()
      AND (
        p.allowed_course_ids IS NULL
        OR _course_id = ANY(p.allowed_course_ids)
        OR p.tier IN ('pro', 'vip')
      )
  ) INTO has_sub;

  IF has_sub THEN
    RETURN true;
  END IF;

  -- Check single course enrollment
  SELECT EXISTS (
    SELECT 1
    FROM course_enrollments e
    WHERE e.course_id = _course_id
      AND e.student_user_id = _user_id
      AND e.status IN ('active', 'completed')
  ) INTO has_enrollment;

  RETURN has_enrollment;
END;
$$;

-- Get user's active subscription
CREATE OR REPLACE FUNCTION public.get_active_subscription(_user_id UUID)
RETURNS TABLE (
  subscription_id UUID,
  plan_id UUID,
  plan_tier subscription_plan_tier,
  expires_at TIMESTAMPTZ,
  max_devices INTEGER,
  certificates_enabled BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id, s.plan_id, p.tier, s.expires_at, p.max_devices, p.certificates_enabled
  FROM student_subscriptions s
  JOIN subscription_plans p ON p.id = s.plan_id
  WHERE s.student_user_id = _user_id
    AND s.status = 'active'
    AND s.expires_at > now()
  ORDER BY p.tier DESC, s.expires_at DESC
  LIMIT 1;
$$;

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_lessons_updated ON public.course_lessons;
CREATE TRIGGER trg_lessons_updated BEFORE UPDATE ON public.course_lessons
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_plans_updated ON public.subscription_plans;
CREATE TRIGGER trg_plans_updated BEFORE UPDATE ON public.subscription_plans
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_plan_prices_updated ON public.plan_market_prices;
CREATE TRIGGER trg_plan_prices_updated BEFORE UPDATE ON public.plan_market_prices
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_student_subs_updated ON public.student_subscriptions;
CREATE TRIGGER trg_student_subs_updated BEFORE UPDATE ON public.student_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============================================================
-- 11. SEED DEFAULT PLANS
-- ============================================================
INSERT INTO public.subscription_plans (
  code, tier, name_en, name_ar, tagline_en, tagline_ar,
  max_courses, certificates_enabled, progress_tracking_enabled,
  direct_support_enabled, early_access_enabled, exclusive_content_enabled,
  monthly_session_enabled, max_devices, is_recommended, position,
  features_en, features_ar
) VALUES
(
  'basic', 'basic', 'Basic', 'الأساسية',
  'Perfect to start your journey', 'البداية المثالية لرحلتك',
  5, false, false, false, false, false, false, 1, false, 1,
  '["Access to 5 selected courses","Watch on 1 device","Community access"]'::jsonb,
  '["الوصول لـ 5 كورسات مختارة","المشاهدة على جهاز واحد","الوصول للمجتمع"]'::jsonb
),
(
  'pro', 'pro', 'Pro', 'الاحترافية',
  'Best value — unlock everything', 'الأفضل قيمة — افتح كل شيء',
  NULL, true, true, false, false, false, false, 2, true, 2,
  '["Unlimited access to all courses","Completion certificates","Progress tracking","2 devices","Continuous updates"]'::jsonb,
  '["وصول غير محدود لكل الكورسات","شهادات إتمام","متابعة التقدم","جهازين","تحديثات مستمرة"]'::jsonb
),
(
  'vip', 'vip', 'VIP', 'كبار المتعلمين',
  'Premium experience with direct mentorship', 'تجربة مميزة مع إرشاد مباشر',
  NULL, true, true, true, true, true, true, 3, false, 3,
  '["Everything in Pro","Direct chat & WhatsApp support","Monthly 1:1 session","Early access to new courses","Exclusive premium content"]'::jsonb,
  '["كل مميزات الاحترافية","دعم مباشر واتساب وشات","جلسة شهرية فردية","وصول مبكر للكورسات الجديدة","محتوى حصري مميز"]'::jsonb
)
ON CONFLICT (code) DO NOTHING;

-- Default prices (admin can update)
INSERT INTO public.plan_market_prices (plan_id, market_code, currency, monthly_price_cents, yearly_price_cents, yearly_discount_percent)
SELECT id, 'EG', 'EGP',
  CASE tier WHEN 'basic' THEN 14900 WHEN 'pro' THEN 29900 WHEN 'vip' THEN 59900 END,
  CASE tier WHEN 'basic' THEN 143040 WHEN 'pro' THEN 287040 WHEN 'vip' THEN 575040 END,
  20
FROM public.subscription_plans
ON CONFLICT (plan_id, market_code) DO NOTHING;

INSERT INTO public.plan_market_prices (plan_id, market_code, currency, monthly_price_cents, yearly_price_cents, yearly_discount_percent)
SELECT id, 'INTL', 'USD',
  CASE tier WHEN 'basic' THEN 999 WHEN 'pro' THEN 1999 WHEN 'vip' THEN 3999 END,
  CASE tier WHEN 'basic' THEN 9590 WHEN 'pro' THEN 19190 WHEN 'vip' THEN 38390 END,
  20
FROM public.subscription_plans
ON CONFLICT (plan_id, market_code) DO NOTHING;
