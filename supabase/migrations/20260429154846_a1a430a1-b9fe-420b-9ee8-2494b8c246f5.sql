-- ============================================
-- PRICING SYSTEM - PHASE 1: Schema
-- ============================================

-- Markets (Egypt, GCC, International — admin can enable/disable)
CREATE TABLE public.pricing_markets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,           -- 'eg' | 'gcc' | 'intl'
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  currency TEXT NOT NULL,              -- 'EGP' | 'USD'
  currency_symbol TEXT NOT NULL,       -- 'ج.م' | '$'
  enabled BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Plans (Starter, Growth, Enterprise — admin manages)
CREATE TABLE public.pricing_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,            -- 'starter' | 'growth' | 'enterprise'
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  tagline_en TEXT,
  tagline_ar TEXT,
  description_en TEXT,
  description_ar TEXT,
  is_recommended BOOLEAN NOT NULL DEFAULT false,
  is_custom_pricing BOOLEAN NOT NULL DEFAULT false,  -- Enterprise = "Custom"
  active BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 0,
  cta_label_en TEXT DEFAULT 'Subscribe',
  cta_label_ar TEXT DEFAULT 'اشترك',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prices per plan per market
CREATE TABLE public.pricing_market_prices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  plan_id UUID NOT NULL REFERENCES public.pricing_plans(id) ON DELETE CASCADE,
  market_id UUID NOT NULL REFERENCES public.pricing_markets(id) ON DELETE CASCADE,
  setup_amount_cents BIGINT NOT NULL DEFAULT 0,
  monthly_amount_cents BIGINT NOT NULL DEFAULT 0,
  yearly_discount_percent NUMERIC(5,2) NOT NULL DEFAULT 20,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(plan_id, market_id)
);

-- Features per plan (multilingual + toggle)
CREATE TABLE public.pricing_features (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  plan_id UUID NOT NULL REFERENCES public.pricing_plans(id) ON DELETE CASCADE,
  label_en TEXT NOT NULL,
  label_ar TEXT NOT NULL,
  included BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- updated_at triggers
CREATE TRIGGER trg_pricing_markets_updated BEFORE UPDATE ON public.pricing_markets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_pricing_plans_updated BEFORE UPDATE ON public.pricing_plans
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_pricing_market_prices_updated BEFORE UPDATE ON public.pricing_market_prices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER trg_pricing_features_updated BEFORE UPDATE ON public.pricing_features
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ============================================
-- RLS
-- ============================================
ALTER TABLE public.pricing_markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_market_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_features ENABLE ROW LEVEL SECURITY;

-- Public read (so the landing page can render without auth)
CREATE POLICY "Public can view enabled markets" ON public.pricing_markets
  FOR SELECT TO anon, authenticated USING (enabled = true);
CREATE POLICY "Public can view active plans" ON public.pricing_plans
  FOR SELECT TO anon, authenticated USING (active = true);
CREATE POLICY "Public can view market prices" ON public.pricing_market_prices
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public can view features" ON public.pricing_features
  FOR SELECT TO anon, authenticated USING (true);

-- Admins full management
CREATE POLICY "Admins manage markets" ON public.pricing_markets
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage plans" ON public.pricing_plans
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage prices" ON public.pricing_market_prices
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage features" ON public.pricing_features
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============================================
-- SEED DATA (matches the current Pricing.tsx values)
-- ============================================
INSERT INTO public.pricing_markets (code, name_en, name_ar, currency, currency_symbol, position) VALUES
  ('eg', 'Egypt', 'مصر', 'EGP', 'ج.م', 1),
  ('gcc', 'GCC', 'الخليج', 'USD', '$', 2),
  ('intl', 'International', 'دولي', 'USD', '$', 3);

INSERT INTO public.pricing_plans (code, name_en, name_ar, tagline_en, tagline_ar, is_recommended, is_custom_pricing, position) VALUES
  ('starter', 'Starter', 'الباقة المبدئية', 'For small businesses starting out', 'للمشاريع الصغيرة في بدايتها', false, false, 1),
  ('growth', 'Growth', 'باقة النمو', 'Most popular — best value', 'الأكثر طلباً — أفضل قيمة', true, false, 2),
  ('enterprise', 'Enterprise', 'باقة المؤسسات', 'Custom solutions for large teams', 'حلول مخصصة للمؤسسات الكبيرة', false, true, 3);

-- Prices: Starter
INSERT INTO public.pricing_market_prices (plan_id, market_id, setup_amount_cents, monthly_amount_cents)
SELECT p.id, m.id,
  CASE m.code WHEN 'eg' THEN 1500000 WHEN 'gcc' THEN 150000 ELSE 200000 END,
  CASE m.code WHEN 'eg' THEN 450000 WHEN 'gcc' THEN 50000 ELSE 60000 END
FROM public.pricing_plans p, public.pricing_markets m WHERE p.code = 'starter';

-- Prices: Growth
INSERT INTO public.pricing_market_prices (plan_id, market_id, setup_amount_cents, monthly_amount_cents)
SELECT p.id, m.id,
  CASE m.code WHEN 'eg' THEN 4500000 WHEN 'gcc' THEN 500000 ELSE 600000 END,
  CASE m.code WHEN 'eg' THEN 1200000 WHEN 'gcc' THEN 80000 ELSE 100000 END
FROM public.pricing_plans p, public.pricing_markets m WHERE p.code = 'growth';

-- Prices: Enterprise (custom — store 0)
INSERT INTO public.pricing_market_prices (plan_id, market_id, setup_amount_cents, monthly_amount_cents)
SELECT p.id, m.id, 0, 0
FROM public.pricing_plans p, public.pricing_markets m WHERE p.code = 'enterprise';

-- Features
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Landing Page', 'صفحة هبوط', true, 1 FROM public.pricing_plans WHERE code='starter';
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Basic AI Assistant', 'مساعد AI أساسي', true, 2 FROM public.pricing_plans WHERE code='starter';
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Email Support', 'دعم بالبريد', true, 3 FROM public.pricing_plans WHERE code='starter';
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Limited Automations', 'أتمتة محدودة', true, 4 FROM public.pricing_plans WHERE code='starter';

INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Full Website + CMS', 'موقع كامل + لوحة تحكم', true, 1 FROM public.pricing_plans WHERE code='growth';
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Advanced AI Assistant', 'مساعد AI متقدم', true, 2 FROM public.pricing_plans WHERE code='growth';
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Marketing Automations', 'أتمتة تسويق كاملة', true, 3 FROM public.pricing_plans WHERE code='growth';
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Monthly Reports', 'تقارير شهرية', true, 4 FROM public.pricing_plans WHERE code='growth';
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Priority Support', 'دعم ذو أولوية', true, 5 FROM public.pricing_plans WHERE code='growth';

INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Everything in Growth', 'كل مميزات Growth', true, 1 FROM public.pricing_plans WHERE code='enterprise';
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Dedicated Account Manager', 'مدير حساب مخصص', true, 2 FROM public.pricing_plans WHERE code='enterprise';
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'Custom Integrations', 'تكاملات مخصصة', true, 3 FROM public.pricing_plans WHERE code='enterprise';
INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT id, 'SLA & 24/7 Support', 'دعم 24/7 مع SLA', true, 4 FROM public.pricing_plans WHERE code='enterprise';