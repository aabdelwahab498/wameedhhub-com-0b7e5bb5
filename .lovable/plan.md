# فاضل إيه عشان المشروع يبقى جاهز للإطلاق

المشروع كبير جداً ومتقدم (57 جدول، لوحات Admin/Team/Client، Cloud، i18n، 4 مشاريع portfolio، 11 lead). الأساسيات شغالة، لكن فاضل خطوات مهمة قبل الإطلاق الرسمي.

---

## 1) المدفوعات (الأهم — مفيش حاليًا بوابة دفع حقيقية)

- ربط بوابة دفع فعلية (Stripe / Paddle) بدل رفع إيصالات الدفع اليدوي بس
- ربط `create-checkout` edge function ببوابة الدفع
- اختبار دورة شراء كاملة: باقة → checkout → فاتورة → تفعيل اشتراك

## 2) الإيميلات (Auth + Transactional)

- ربط دومين بريد رسمي (مثلاً `noreply@wameedh.com`)
- تخصيص قوالب: تأكيد الحساب، استرجاع كلمة السر، دعوة فريق
- إيميلات معاملات: تأكيد طلب خدمة، تأكيد دفع، فاتورة، تسليم مشروع

## 3) المحتوى الحقيقي

- استبدال محتوى placeholder في:
  - **Testimonials** — آراء عملاء حقيقية بصور
  - **Portfolio** — روابط `live_url` فعلية بدل `example.com`
  - **About / Philosophy** — نصوص نهائية معتمدة
  - **Courses** — كورسات حقيقية بأسعار وفيديوهات
- صور البراند: لوجو نهائي، favicon، Open Graph image

## 4) SEO و الميتاداتا

- تحديث `index.html` بـ title/description/OG tags لكل صفحة
- توليد `sitemap.xml` ديناميكي (يشمل المشاريع والكورسات)
- تحديث `robots.txt`
- Schema.org markup للخدمات والمراجعات

## 5) التحليلات والتتبع

- ربط Google Analytics 4 / Meta Pixel من `tracking_integrations`
- اختبار أحداث التحويل (lead, checkout, purchase)
- ربط Google Search Console

## 6) الأمان والـ RLS

- تشغيل security scan شامل وحل أي findings
- مراجعة RLS policies على الجداول الحساسة (payments, invoices, leads)
- تفعيل MFA للأدمن (موجود `AdminMfaCard` بس محتاج اختبار)
- إعداد rate limiting على edge functions

## 7) WhatsApp ورقم الدعم

- تحديث رقم WhatsApp الحقيقي في `app_settings`
- إعداد قنوات تواصل (Messenger, Instagram DM) فعلياً

## 8) صفحات قانونية

- شروط الاستخدام (Terms of Service)
- سياسة الخصوصية (Privacy Policy)
- سياسة الاسترجاع (Refund Policy)
- روابطها في الـ Footer

## 9) PWA / تطبيق موبايل (اختياري)

- تحويل الموقع لـ PWA قابل للتثبيت على الشاشة الرئيسية
- أو تطبيق Native عبر Capacitor للنشر على App Store / Play Store

## 10) اختبار شامل قبل الإطلاق

- اختبار رحلة العميل كاملة: زيارة → lead → دفع → استلام
- اختبار رحلة الفريق: استلام مهمة → تنفيذ → تسليم → سحب أرباح
- اختبار رحلة الأدمن: مراجعة → موافقة → تسوية مالية
- اختبار على Chrome / Safari / Firefox + Android + iOS

## 11) النشر

- ربط Custom Domain (مثلاً `wameedh.com`)
- نشر الموقع (Publish) من Lovable
- اختبار الأداء (Lighthouse > 90)

---

## التقنيات الفنية (للمرجعية)

- **DB**: 57 جدول جاهز، RLS مفعّل
- **Auth**: Supabase Auth شغال، محتاج Google OAuth + قوالب إيميل
- **Edge Functions**: 5 functions (checkout, invoice, invite, automation, email) — `create-checkout` محتاج ربط فعلي
- **Storage**: bucket `portfolio-images` شغال
- **i18n**: AR/EN كامل

---

## الترتيب المقترح للتنفيذ

1. المحتوى الحقيقي (Testimonials, Portfolio URLs, Courses) — سريع
2. الصفحات القانونية + Footer
3. SEO + ميتاداتا + sitemap
4. الإيميلات (دومين + قوالب)
5. بوابة الدفع الفعلية
6. التحليلات والتتبع
7. Security scan + إصلاحات
8. اختبار شامل
9. Custom domain + Publish

**عايز نبدأ بأي خطوة منهم؟** أنصح نبدأ بـ (1) و (2) و (3) لأنها الأسرع والأهم لظهور احترافي قبل الإطلاق.
