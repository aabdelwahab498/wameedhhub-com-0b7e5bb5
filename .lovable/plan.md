# خطة تقفيل مشروع وميض (Production Ready)

## ملخص القرارات المتفق عليها
- **Backend:** نكمل بـ Lovable Cloud (PostgreSQL + Edge Functions)
- **Mobile:** الاتنين معاً — PWA الأول، بعدين Native App بـ Capacitor
- **الأولوية:** Audit أمني وتقني شامل
- **Timeline:** بدون deadline — جودة عالية

---

## نتائج الـ Security Scan الأولية

اتعمل scan كامل على الـ Backend وطلع **130 finding كلهم بمستوى Warning** (مفيش Errors حرجة). دي بشرى كويسة جداً، يعني الأساس سليم وبس محتاج تنظيف:

| النوع | العدد التقريبي | الخطورة |
|---|---|---|
| Function Search Path Mutable | ~40 | متوسطة (سهلة الإصلاح) |
| Public Can Execute SECURITY DEFINER | ~80 | متوسطة (revoke execute) |
| Extension in Public Schema | 1 | منخفضة |
| RLS Policy Always True | بعض | متوسطة (مراجعة policies) |
| Public Bucket Allows Listing | 3 | متوسطة (مراجعة storage) |
| Leaked Password Protection معطّل | 1 | متوسطة (تفعيل HIBP) |

**كل دول قابلين للإصلاح في migration واحد أو اتنين.**

---

## المرحلة 1 — Security Hardening (أسبوع)

### 1.1 إصلاح Database Functions
- إضافة `SET search_path = public` لكل الـ functions الموجودة (~40 function)
- مراجعة كل `SECURITY DEFINER` functions و `REVOKE EXECUTE FROM anon, authenticated` للي مش المفروض تتنادى من خارج

### 1.2 مراجعة RLS Policies
- مسح كل جدول وتأكيد إن مفيش `USING (true)` على INSERT/UPDATE/DELETE
- مراجعة policies الجداول الحساسة: `profiles`, `team_members`, `payments`, `leads`, `team_member_wallets`, `team_member_audit_log`
- اختبار policies بـ user عادي vs admin vs anonymous

### 1.3 Storage Buckets
- مراجعة الـ 3 buckets العامة وتقييد الـ listing
- التأكد من file size limits و mime type restrictions

### 1.4 Auth Hardening
- تفعيل **Leaked Password Protection (HIBP)**
- مراجعة password complexity rules
- التأكد من email confirmation شغال
- مراجعة Google OAuth redirect URLs

### 1.5 Edge Functions Audit
- مراجعة الـ 13 edge function: input validation بـ Zod، CORS صحيح، JWT verification في الكود
- التأكد إن مفيش secrets مكشوفة
- إضافة rate limiting على functions حساسة

---

## المرحلة 2 — User Flows Integration (أسبوعين)

ربط الـ features كـ journeys كاملة من البداية للنهاية:

### 2.1 رحلة العميل المحتمل (Lead → Customer)
```
Landing → Lead Form / Contact → Admin Notification → 
WhatsApp/Email Followup → Service Request → Payment → 
Project Created → Tracking → Delivery → Review
```

### 2.2 رحلة الطالب
```
Course Discovery → Enroll Dialog → Payment (Paddle/Manual) → 
Course Player → Lesson Progress → Chat with Instructor → 
Certificate Issued
```

### 2.3 رحلة الفريق
```
Admin Invites → Email Activation → Onboarding → 
Project Assignment → Task Updates → Earnings Tracking → 
Wallet Setup (InstaPay) → Payout Request
```

### 2.4 Notifications System
- التأكد إن كل خطوة بتبعت email/in-app notification
- Email templates موحدة بهوية وميض
- صفحة `/reset-password` (مهمة وقد تكون ناقصة)

---

## المرحلة 3 — PWA Setup (3-5 أيام)

تحويل الموقع لـ Progressive Web App قابل للتثبيت:

- Web App Manifest (manifest.webmanifest) مع icons بمقاسات مختلفة
- Apple touch icons + meta tags
- Theme color matching brand
- صفحة `/install` بإرشادات للتثبيت
- اختبار على iPhone (Safari) + Android (Chrome)

**ملاحظة:** هنبدأ بـ Manifest-only (بدون Service Worker) عشان نتجنب مشاكل الكاش في الـ preview. الـ Offline support يتضاف لو محتاجه فعلاً.

---

## المرحلة 4 — Native Mobile App (Capacitor) (أسبوع - أسبوعين)

### 4.1 Capacitor Setup
- تثبيت `@capacitor/core`, `@capacitor/cli`, `@capacitor/ios`, `@capacitor/android`
- إعداد `capacitor.config.ts` بـ appId و appName
- ربط hot-reload للتطوير

### 4.2 Native Features
- Push Notifications (Firebase / APNs)
- Camera access (لو محتاج لـ profile pictures)
- Deep linking (لـ payment callbacks)
- Biometric auth (Face ID / Fingerprint)

### 4.3 Build & Deploy Prep
- Splash screens + App icons
- Privacy policy + Terms (مطلوب للـ stores)
- Apple Developer account (99$/سنة)
- Google Play account (25$ مرة واحدة)

**ملاحظة:** المستخدم محتاج Mac + Xcode للـ iOS build. Lovable بيجهز الكود بس البناء النهائي بيتم على جهاز المستخدم.

---

## المرحلة 5 — Production Readiness (أسبوع)

### 5.1 Performance
- Image optimization (WebP, lazy loading)
- Code splitting للـ admin routes
- Bundle size analysis
- Lighthouse score ≥ 90

### 5.2 SEO
- Meta tags + Open Graph لكل صفحة
- sitemap.xml محدّث
- robots.txt
- Structured data (JSON-LD) للـ courses و services

### 5.3 Analytics & Tracking
- Google Analytics 4
- Meta Pixel
- TikTok Pixel (لو الجمهور موجود)
- Conversion events لكل خطوة في الـ funnel

### 5.4 Domain & Email
- ربط Custom Domain
- إعداد Email domain (SPF, DKIM, DMRC)
- Auth email templates بهوية وميض

### 5.5 Payments Go-Live
- مراجعة Paddle account verification
- التحويل من Sandbox لـ Live
- اختبار webhook في live mode
- (اختياري) إضافة Paymob/Fawry للسوق المصري

### 5.6 Documentation
- دليل استخدام للـ Admin (PDF / صفحة داخلية)
- دليل سريع للـ Team members
- FAQ للعملاء

---

## التقسيم الزمني المقترح

```text
الأسبوع 1     : Security Hardening
الأسبوع 2-3   : User Flows Integration  
الأسبوع 4     : PWA Setup + اختبار
الأسبوع 5-6   : Native App (Capacitor)
الأسبوع 7     : Production Readiness
الأسبوع 8     : Soft Launch + Monitoring
```

**الإجمالي:** ~8 أسابيع لتقفيل احترافي كامل.

---

## نقطة البداية المقترحة

نبدأ بـ **المرحلة 1 (Security Hardening)** على دفعتين:
1. **Migration واحد** يصلح كل الـ database functions warnings (search_path + revoke execute)
2. **مراجعة RLS** على الجداول الحساسة + تفعيل HIBP

ده هيقلل الـ findings من 130 لأقل من 10 في خطوة واحدة، وهيدّيك أساس آمن للمراحل اللي بعد كده.

**موافق نبدأ بكده؟**
