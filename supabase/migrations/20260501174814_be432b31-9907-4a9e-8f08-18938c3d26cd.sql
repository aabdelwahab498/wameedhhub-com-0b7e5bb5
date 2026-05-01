-- Update CHECK constraint to allow dashboard_erp
ALTER TABLE public.pricing_plans DROP CONSTRAINT IF EXISTS pricing_plans_service_type_check;
ALTER TABLE public.pricing_plans
  ADD CONSTRAINT pricing_plans_service_type_check
  CHECK (service_type IN ('website', 'web_app', 'mobile_app', 'dashboard_erp'));

-- Insert plans
WITH new_plans AS (
  INSERT INTO public.pricing_plans (code, name_en, name_ar, tagline_en, tagline_ar, service_type, position, is_recommended, is_custom_pricing, active, cta_label_en, cta_label_ar)
  VALUES
    ('dashboard_starter', 'Starter Dashboard', 'لوحة بداية', 'CRUD + Users + Basic UI', 'CRUD + مستخدمين + واجهة أساسية', 'dashboard_erp', 1, false, false, true, 'Get Started', 'ابدأ الآن'),
    ('dashboard_growth',  'Growth Dashboard',  'لوحة نمو',  'Reports + Charts + Roles', 'تقارير + رسوم + صلاحيات', 'dashboard_erp', 2, true,  false, true, 'Get Started', 'ابدأ الآن'),
    ('dashboard_enterprise', 'Enterprise ERP', 'نظام ERP متكامل', 'HR / Sales / Finance modules', 'موديولات HR / مبيعات / مالية', 'dashboard_erp', 3, false, true,  true, 'Talk to Sales', 'تواصل معنا')
  RETURNING id, code
)
INSERT INTO public.pricing_market_prices (plan_id, market_id, setup_amount_cents, monthly_amount_cents, yearly_discount_percent)
SELECT np.id, m.id,
  CASE
    WHEN np.code = 'dashboard_starter'    AND m.code = 'eg'   THEN 1500000
    WHEN np.code = 'dashboard_starter'    AND m.code = 'gcc'  THEN 90000
    WHEN np.code = 'dashboard_starter'    AND m.code = 'intl' THEN 180000
    WHEN np.code = 'dashboard_growth'     AND m.code = 'eg'   THEN 3000000
    WHEN np.code = 'dashboard_growth'     AND m.code = 'gcc'  THEN 180000
    WHEN np.code = 'dashboard_growth'     AND m.code = 'intl' THEN 360000
    WHEN np.code = 'dashboard_enterprise' AND m.code = 'eg'   THEN 8000000
    WHEN np.code = 'dashboard_enterprise' AND m.code = 'gcc'  THEN 480000
    WHEN np.code = 'dashboard_enterprise' AND m.code = 'intl' THEN 960000
  END,
  0,
  20
FROM new_plans np
CROSS JOIN public.pricing_markets m;

INSERT INTO public.pricing_features (plan_id, label_en, label_ar, included, position)
SELECT pp.id, f.label_en, f.label_ar, true, f.pos
FROM public.pricing_plans pp
JOIN (VALUES
  ('dashboard_starter', 'CRUD operations',          'عمليات CRUD',                 1),
  ('dashboard_starter', 'User management',          'إدارة المستخدمين',            2),
  ('dashboard_starter', 'Basic UI',                 'واجهة استخدام بسيطة',         3),
  ('dashboard_starter', 'Database design',          'تصميم قاعدة البيانات',        4),
  ('dashboard_growth',  'Reports + Charts',         'تقارير ورسوم بيانية',         1),
  ('dashboard_growth',  'Roles & permissions',      'صلاحيات وأدوار',              2),
  ('dashboard_growth',  'Filters & search',         'فلاتر وبحث متقدم',            3),
  ('dashboard_growth',  'Dashboard analytics',      'لوحات تحليلية',               4),
  ('dashboard_growth',  'Improved UX',              'تجربة استخدام أفضل',          5),
  ('dashboard_enterprise', 'Modules: HR / Sales / Finance', 'موديولات: HR / مبيعات / مالية', 1),
  ('dashboard_enterprise', 'Advanced analytics',    'تحليلات متقدمة',              2),
  ('dashboard_enterprise', 'Multi-branch support',  'دعم فروع متعددة',             3),
  ('dashboard_enterprise', 'Advanced permissions',  'صلاحيات متقدمة',              4),
  ('dashboard_enterprise', 'External integrations', 'تكاملات خارجية',              5),
  ('dashboard_enterprise', 'High performance & scaling', 'أداء عالٍ وقابلية للتوسع', 6)
) AS f(plan_code, label_en, label_ar, pos) ON f.plan_code = pp.code
WHERE pp.service_type = 'dashboard_erp';