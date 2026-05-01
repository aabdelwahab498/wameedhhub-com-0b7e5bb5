-- Helper function for updated_at triggers (idempotent)
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- =========================================
-- 1) BUNDLES
-- =========================================
CREATE TABLE public.bundles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  tagline_en TEXT,
  tagline_ar TEXT,
  description_en TEXT,
  description_ar TEXT,
  badge_en TEXT,
  badge_ar TEXT,
  tier_rank INTEGER NOT NULL DEFAULT 1,
  is_recommended BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.bundles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active bundles"
  ON public.bundles FOR SELECT USING (active = true);

CREATE POLICY "Admins manage bundles"
  ON public.bundles FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_bundles_updated_at
  BEFORE UPDATE ON public.bundles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================================
-- 2) BUNDLE SERVICES
-- =========================================
CREATE TABLE public.bundle_services (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description_en TEXT,
  description_ar TEXT,
  icon TEXT,
  base_price_cents BIGINT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.bundle_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active services"
  ON public.bundle_services FOR SELECT USING (active = true);

CREATE POLICY "Admins manage bundle services"
  ON public.bundle_services FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_bundle_services_updated_at
  BEFORE UPDATE ON public.bundle_services
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================================
-- 3) BUNDLE <-> SERVICE LINKS
-- =========================================
CREATE TABLE public.bundle_service_links (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bundle_id UUID NOT NULL REFERENCES public.bundles(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.bundle_services(id) ON DELETE CASCADE,
  inclusion_type TEXT NOT NULL DEFAULT 'included' CHECK (inclusion_type IN ('included','optional','locked')),
  discount_percent NUMERIC NOT NULL DEFAULT 0,
  notes_en TEXT,
  notes_ar TEXT,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (bundle_id, service_id)
);

ALTER TABLE public.bundle_service_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view bundle service links"
  ON public.bundle_service_links FOR SELECT USING (true);

CREATE POLICY "Admins manage bundle service links"
  ON public.bundle_service_links FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_bundle_service_links_updated_at
  BEFORE UPDATE ON public.bundle_service_links
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_bundle_service_links_bundle ON public.bundle_service_links(bundle_id);
CREATE INDEX idx_bundle_service_links_service ON public.bundle_service_links(service_id);

-- =========================================
-- 4) BUNDLE MARKET PRICES
-- =========================================
CREATE TABLE public.bundle_market_prices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bundle_id UUID NOT NULL REFERENCES public.bundles(id) ON DELETE CASCADE,
  market_id UUID NOT NULL REFERENCES public.pricing_markets(id) ON DELETE CASCADE,
  min_price_cents BIGINT NOT NULL DEFAULT 0,
  max_price_cents BIGINT NOT NULL DEFAULT 0,
  monthly_price_cents BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (bundle_id, market_id)
);

ALTER TABLE public.bundle_market_prices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view bundle market prices"
  ON public.bundle_market_prices FOR SELECT USING (true);

CREATE POLICY "Admins manage bundle market prices"
  ON public.bundle_market_prices FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_bundle_market_prices_updated_at
  BEFORE UPDATE ON public.bundle_market_prices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =========================================
-- 5) SEED — Bundles
-- =========================================
INSERT INTO public.bundles (code, name_en, name_ar, tagline_en, tagline_ar, description_en, description_ar, badge_en, badge_ar, tier_rank, is_recommended, position) VALUES
  ('starter',    'Starter Bundle',    'الباقة المبدئية',    'For Beginners',        'للمشاريع المبتدئة',        'Perfect launch pad for small businesses',     'انطلاقة مثالية للمشاريع الصغيرة',        'Best for beginners',  'الأنسب للمبتدئين',  1, false, 1),
  ('growth',     'Growth Bundle',     'باقة النمو',          'Most Popular',          'الأكثر طلبًا',              'Everything growing businesses need',          'كل ما تحتاجه الأعمال النامية',           '🔥 Most Popular',     '🔥 الأكثر شعبية',   2, true,  2),
  ('enterprise', 'Enterprise Bundle', 'باقة المؤسسات',       'For Large Businesses',  'للشركات الكبرى',           'Full-stack platform with everything included','منصة متكاملة بكل الخدمات',               'For large businesses','للشركات الكبرى',    3, false, 3);

-- =========================================
-- 6) SEED — Services
-- =========================================
INSERT INTO public.bundle_services (code, name_en, name_ar, description_en, description_ar, icon, base_price_cents, position) VALUES
  ('website',   'Website',          'موقع إلكتروني',        'Modern responsive website',    'موقع متجاوب حديث',                 'Globe',          1000000, 1),
  ('chatbot',   'Chatbot',          'شات بوت',               'AI-powered customer assistant','مساعد عملاء بالذكاء الاصطناعي',    'Bot',             500000, 2),
  ('ads',       'Social Media Ads', 'إعلانات سوشيال ميديا', 'Facebook & Instagram campaigns','حملات فيسبوك وإنستجرام',          'Megaphone',       500000, 3),
  ('web_app',   'Web Application',  'تطبيق ويب',             'Custom dashboard / SaaS',      'لوحة تحكم / منصة SaaS',            'LayoutDashboard', 2500000, 4),
  ('mobile_app','Mobile App',       'تطبيق موبايل',          'iOS & Android app',            'تطبيق iOS و Android',              'Smartphone',     3000000, 5),
  ('erp',       'ERP System',       'نظام ERP',              'HR / Sales / Finance',         'موارد بشرية / مبيعات / مالية',     'Cog',            5000000, 6),
  ('courses',   'Training Courses', 'كورسات تدريبية',        'Team training programs',       'برامج تدريب الفريق',               'GraduationCap',   300000, 7);

-- =========================================
-- 7) SEED — Bundle Service Links
-- =========================================
DO $$
DECLARE
  b_starter UUID;    b_growth UUID;     b_enterprise UUID;
  s_website UUID;    s_chatbot UUID;    s_ads UUID;
  s_webapp UUID;     s_mobile UUID;     s_erp UUID;        s_courses UUID;
BEGIN
  SELECT id INTO b_starter    FROM public.bundles WHERE code='starter';
  SELECT id INTO b_growth     FROM public.bundles WHERE code='growth';
  SELECT id INTO b_enterprise FROM public.bundles WHERE code='enterprise';

  SELECT id INTO s_website    FROM public.bundle_services WHERE code='website';
  SELECT id INTO s_chatbot    FROM public.bundle_services WHERE code='chatbot';
  SELECT id INTO s_ads        FROM public.bundle_services WHERE code='ads';
  SELECT id INTO s_webapp     FROM public.bundle_services WHERE code='web_app';
  SELECT id INTO s_mobile     FROM public.bundle_services WHERE code='mobile_app';
  SELECT id INTO s_erp        FROM public.bundle_services WHERE code='erp';
  SELECT id INTO s_courses    FROM public.bundle_services WHERE code='courses';

  -- STARTER
  INSERT INTO public.bundle_service_links (bundle_id, service_id, inclusion_type, discount_percent, notes_en, notes_ar, position) VALUES
    (b_starter, s_website, 'included', 0,  'Up to 5 pages + Hosting + Domain (1y) + Basic SEO + Contact Form + Social links', 'حتى 5 صفحات + استضافة + دومين (سنة) + SEO أساسي + فورم تواصل + روابط سوشيال', 1),
    (b_starter, s_chatbot, 'optional', 10, 'Basic chatbot (paid upgrade)', 'شات بوت أساسي (إضافة مدفوعة)', 2),
    (b_starter, s_ads,     'optional', 10, 'Ads setup (paid upgrade)',     'إعداد إعلانات (إضافة مدفوعة)', 3),
    (b_starter, s_courses, 'optional', 0,  'Optional add-on',              'إضافة اختيارية', 4),
    (b_starter, s_webapp,  'locked',   0,  NULL, NULL, 5),
    (b_starter, s_mobile,  'locked',   0,  NULL, NULL, 6),
    (b_starter, s_erp,     'locked',   0,  NULL, NULL, 7);

  -- GROWTH
  INSERT INTO public.bundle_service_links (bundle_id, service_id, inclusion_type, discount_percent, notes_en, notes_ar, position) VALUES
    (b_growth, s_website, 'included', 0,  'Up to 10 pages + SEO Optimization', 'حتى 10 صفحات + تحسين SEO', 1),
    (b_growth, s_webapp,  'included', 0,  'Basic dashboard (Admin Panel)',     'لوحة تحكم أساسية', 2),
    (b_growth, s_ads,     'included', 0,  'Basic ads campaign',                 'حملة إعلانات أساسية', 3),
    (b_growth, s_chatbot, 'included', 0,  'Chatbot included',                   'شات بوت مدمج', 4),
    (b_growth, s_mobile,  'optional', 15, 'MVP mobile app (paid upgrade)',     'تطبيق MVP (إضافة مدفوعة)', 5),
    (b_growth, s_courses, 'optional', 10, 'Reports & analytics add-on',         'إضافة تقارير وتحليلات', 6),
    (b_growth, s_erp,     'locked',   0,  NULL, NULL, 7);

  -- ENTERPRISE
  INSERT INTO public.bundle_service_links (bundle_id, service_id, inclusion_type, discount_percent, notes_en, notes_ar, position) VALUES
    (b_enterprise, s_website, 'included', 0, 'Full website + advanced SEO',   'موقع كامل + SEO متقدم', 1),
    (b_enterprise, s_webapp,  'included', 0, 'Web app + dashboard',            'تطبيق ويب + داشبورد', 2),
    (b_enterprise, s_mobile,  'included', 0, 'Mobile app (iOS + Android)',     'تطبيق موبايل (iOS + Android)', 3),
    (b_enterprise, s_erp,     'included', 0, 'HR / Sales / Finance modules',   'موارد بشرية / مبيعات / مالية', 4),
    (b_enterprise, s_ads,     'included', 0, 'Advanced ads campaigns',          'حملات إعلانات متقدمة', 5),
    (b_enterprise, s_chatbot, 'included', 0, 'AI chatbot included',             'شات بوت AI مدمج', 6),
    (b_enterprise, s_courses, 'included', 0, 'Team training included',          'تدريب الفريق مدمج', 7);
END $$;

-- =========================================
-- 8) SEED — Bundle Market Prices
-- =========================================
DO $$
DECLARE
  b_starter UUID;    b_growth UUID;     b_enterprise UUID;
  m_eg UUID;         m_gcc UUID;        m_intl UUID;
BEGIN
  SELECT id INTO b_starter    FROM public.bundles WHERE code='starter';
  SELECT id INTO b_growth     FROM public.bundles WHERE code='growth';
  SELECT id INTO b_enterprise FROM public.bundles WHERE code='enterprise';

  SELECT id INTO m_eg   FROM public.pricing_markets WHERE code='eg'  LIMIT 1;
  SELECT id INTO m_gcc  FROM public.pricing_markets WHERE code='gcc' LIMIT 1;
  SELECT id INTO m_intl FROM public.pricing_markets WHERE code IN ('intl','international') LIMIT 1;

  IF m_eg IS NOT NULL THEN
    INSERT INTO public.bundle_market_prices (bundle_id, market_id, min_price_cents, max_price_cents, monthly_price_cents) VALUES
      (b_starter,    m_eg, 1500000,  3500000,  150000),
      (b_growth,     m_eg, 3500000,  9000000,  300000),
      (b_enterprise, m_eg, 9000000, 30000000, 800000);
  END IF;

  IF m_gcc IS NOT NULL THEN
    INSERT INTO public.bundle_market_prices (bundle_id, market_id, min_price_cents, max_price_cents, monthly_price_cents) VALUES
      (b_starter,    m_gcc,  150000,  350000, 15000),
      (b_growth,     m_gcc,  350000,  900000, 30000),
      (b_enterprise, m_gcc,  900000, 3000000, 80000);
  END IF;

  IF m_intl IS NOT NULL THEN
    INSERT INTO public.bundle_market_prices (bundle_id, market_id, min_price_cents, max_price_cents, monthly_price_cents) VALUES
      (b_starter,    m_intl,  100000,  300000, 12000),
      (b_growth,     m_intl,  300000,  800000, 25000),
      (b_enterprise, m_intl,  800000, 2500000, 70000);
  END IF;
END $$;