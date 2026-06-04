# خطة تسريع تحميل الموقع

الهدف: تنزيل وقت فتح أول صفحة (FCP) من ~6 ثواني لـ <2 ثانية، ووقت الزيارات المتكررة لأقل من ثانية.

## 1. تفعيل الـ Browser Caching (أهم خطوة)

في `vite.config.ts` نشيل الـ cache-busting meta tags اللي بتمنع الـ cache:
- نحذف `Cache-Control: no-cache, no-store, must-revalidate`
- نحذف `Pragma: no-cache`
- نحذف `Expires: 0`
- نسيب بس `<meta name="build-id">` ونسيب الـ version-check JS اللي بيعمل reload لما فيه deploy جديد

**ليه آمن؟** ملفات الـ assets أصلاً بتطلع بأسماء فيها hash (`assets/[name]-[hash].js`)، فأي تغيير في الكود = اسم ملف جديد، فالـ browser هيحمل الجديد تلقائياً. والـ HTML نفسه بيعمل revalidate من الـ CDN.

نتيجة متوقعة: الزيارات المتكررة هتفتح فوراً بدل ما تحمل 1.5MB من تاني.

## 2. Lazy load لصفحات الـ public الثانوية

في `src/App.tsx` نخلي الصفحات دي `lazy()` بدل eager:
- `Courses`, `RequestService`, `Auth`, `AuthConfirm`, `ResetPassword`
- `ThankYou`, `Cancelled`, `PortfolioDetail`, `VerifyCertificate`
- `Terms`, `Refund`, `Privacy`, `Contact`, `LearnPlans`
- `Unauthorized`, `NotFound`

نسيب eager بس: `Index` (الـ landing) — عشان أول فتحة تكون أسرع.

## 3. Lazy load للأقسام التحتية في الـ Landing

في `src/pages/Index.tsx` نقسم الـ sections لجزئين:
- **eager (above the fold):** `Header`, `Hero`, `CountdownBanner`, `Services`
- **lazy (مع Suspense + skeleton بسيط):** `BundlesSection`, `ServiceRequestWizard`, `Courses`, `AboutSection`, `Portfolio`, `Philosophy`, `Workshops`, `Testimonials`, `CareerBanner`, `FollowJourney`, `FinalCTA`, `Footer`

ده بيوفر ~200KB من أول تحميل (أكبرهم `ServiceRequestWizard` = 128KB).

## 4. تأجيل المكونات الإضافية

- `WamdahAssistant` (56KB) → `lazy()` ونحمّله بعد `requestIdleCallback` أو بعد أول interaction
- `UrgencyPopup` و `RegionPopup` → `lazy()` لأنهم بيظهروا بعد فترة من الفتحة أصلاً
- `WhatsAppFloat` نسيبه eager (صغير ومهم للتحويل)

## 5. تحسينات صغيرة إضافية

- إضافة `<link rel="preload">` لخط `Tajawal` (الخط الأساسي العربي) عشان يحمل بالتوازي مع الـ JS
- التأكد إن `fetchpriority="high"` على صورة الـ Hero لو فيها صورة فوق

## الملفات اللي هتتعدل

- `vite.config.ts` — شيل الـ no-cache meta tags
- `src/App.tsx` — تحويل صفحات الـ public للـ lazy
- `src/pages/Index.tsx` — تقسيم الـ sections لـ eager/lazy
- `index.html` — preload للخط العربي

## القياس بعد التطبيق

هعيد `performance_profile` بعد ما تـ Publish و أبعتلك مقارنة الأرقام (FCP, DOMContentLoaded, حجم الـ transfer).

## ملاحظات تقنية

- مفيش أي تغيير في الـ business logic أو الـ backend
- الـ version-check JS الموجود (`src/lib/version-check.ts`) كافي لإكتشاف الـ deploys الجديدة من غير ما نعطّل الـ cache نهائياً
- الـ hashed filenames في الـ Vite build بتضمن إن أي تحديث في الكود = ملف جديد، فمفيش خطر من stale cache
