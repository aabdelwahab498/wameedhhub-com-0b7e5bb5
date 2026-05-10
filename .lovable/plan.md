# دمج Payoneer Checkout (Hosted) مع وميض

## نظرة عامة

إضافة **Payoneer Checkout** كبوابة دفع دولية ثانية بجانب Paddle، بحيث:
- المستخدم يختار طريقة الدفع (Paddle / Payoneer) عند الاشتراك أو شراء كورس
- Payoneer تتعامل مع **دفع لمرة واحدة** + **اشتراكات متكررة** بالدولار
- نستخدم **Hosted Checkout (Redirect)** — أبسط وأأمن (لا نحتاج PCI scope)
- Webhook (IPN) لتأكيد الدفعات وتحديث الاشتراكات

---

## المتطلبات من جانبك (قبل البدء)

لتفعيل الدمج تحتاج تسجّل في Payoneer Checkout كتاجر وتوفّر لي:

1. **Merchant ID** — معرّف الحساب التجاري
2. **API Key (Sandbox)** — مفتاح بيئة الاختبار
3. **API Key (Live)** — مفتاح بيئة الإنتاج
4. **Webhook Signing Secret** — للتحقق من توقيع الـ IPN
5. **رابط مرجعي للـ API docs** الخاصة بحسابك (لأن Payoneer Checkout له أكثر من منتج: Checkout / Capital / Marketplaces — مهم نحدد الصحيح)

سيتم تخزين كل المفاتيح بأمان في Lovable Cloud Secrets ولن تظهر في الكود.

---

## الخطوات (خطة التنفيذ)

### 1) قاعدة البيانات
- إنشاء جدول `payoneer_orders` لتسجيل كل عملية:
  - مرجع المستخدم، الكورس/الباقة، المبلغ، العملة (USD)
  - حالة الطلب: `pending` / `paid` / `failed` / `refunded`
  - `payoneer_session_id`, `payoneer_payment_id`, `environment` (sandbox/live)
- إنشاء جدول `payoneer_webhook_events` لسجل الـ IPNs
- توسيع جدول `subscription_orders` بحقل `payment_provider` (`paddle` | `payoneer`)
- RLS: المستخدم يقرأ طلباته فقط؛ الـ Admin يرى الكل

### 2) أسرار البيئة (Secrets)
سأطلب منك إدخالها بشكل آمن:
- `PAYONEER_MERCHANT_ID`
- `PAYONEER_SANDBOX_API_KEY`
- `PAYONEER_LIVE_API_KEY`
- `PAYONEER_WEBHOOK_SECRET`

### 3) Edge Functions جديدة
- **`create-payoneer-checkout`** — ينشئ جلسة دفع Hosted ويرجع `redirect_url`
  - مدخلات: `priceId` أو `courseId` + `userId` + `mode` (one_time / subscription)
  - يحفظ صف `pending` في `payoneer_orders`
- **`payoneer-webhook`** — يستقبل IPN من Payoneer
  - يتحقق من التوقيع (HMAC)
  - يحدّث حالة الطلب + ينشئ صف في `subscriptions` للاشتراكات
  - idempotent (لا يعالج نفس الحدث مرتين)
- **`payoneer-cancel-subscription`** — لإلغاء الاشتراك من بورتال المستخدم

### 4) واجهة المستخدم
- مكوّن `PaymentMethodPicker` يظهر في:
  - `/learn/plans` (شاشة باقات الأكاديمية)
  - `CourseEnrollDialog` (الاشتراك في كورس)
  - `Checkout.tsx` (طلب خدمة)
- خياران: **Paddle (بطاقة دولية)** / **Payoneer (Hosted Checkout)**
- زر Payoneer ينادي `create-payoneer-checkout` ثم `window.location.href = redirect_url`

### 5) صفحات النتيجة
- إعادة استخدام `/thank-you` و `/cancelled` الموجودتين
- إضافة استعلام عن حالة الطلب من `payoneer_orders` للتأكيد البصري

### 6) لوحة الأدمن
- صفحة جديدة `/admin/payoneer-payments` لعرض/فلترة طلبات Payoneer
- زر "إعادة معالجة Webhook" للأحداث الفاشلة (مثل صفحة Paddle Webhooks الحالية)
- بانر "Test Mode" عند استخدام sandbox key

### 7) الاختبار
- تشغيل end-to-end في بيئة sandbox: شراء + اشتراك + إلغاء + استرجاع
- التأكد من تطابق `subscriptions` مع نتيجة الـ webhook
- اختبار التبديل بين Paddle و Payoneer

---

## تفاصيل تقنية

- **Hosted Checkout pattern**: نستدعي API لإنشاء session → نرجع `checkout_url` → نعيد توجيه المتصفح → Payoneer ترجع المستخدم لـ `success_url` / `cancel_url`
- **التحقق من الـ IPN**: HMAC-SHA256 على body الطلب باستخدام `PAYONEER_WEBHOOK_SECRET`
- **Currency**: USD افتراضياً (Payoneer Checkout متعدد العملات لكن الأبسط نبدأ بالدولار)
- **Environment routing**: نفس نمط Paddle — sandbox key للـ preview، live key بعد النشر
- **Customer linking**: نمرّر `customData: { userId, orderId }` لجلسة Payoneer ليرجع في الـ webhook

---

## ملاحظات مهمة

- **Paddle يبقى كما هو** — لن نحذفه. مستخدمو Payoneer هم خيار إضافي للأسواق الدولية
- **الاشتراكات المتكررة في Payoneer**: تتم عبر "Tokenization" — نخزّن `customer_token` ونستخدمه للسحب الشهري عبر cron job (سنستخدم edge function يومية مع `pg_cron`)
- لو docs الـ API الخاصة بحسابك مختلفة عن المتوقع، سنعدّل الـ edge functions حسب الـ endpoints الفعلية

---

## الخطوة التالية بعد الموافقة

1. ستظهر شاشة لإدخال أسرار Payoneer
2. سأنشئ migration لجداول قاعدة البيانات (يحتاج موافقتك)
3. سأبني الـ edge functions + الـ UI
4. اختبار في sandbox ثم تجهيز للنشر

هل تريد المتابعة بهذه الخطة؟
