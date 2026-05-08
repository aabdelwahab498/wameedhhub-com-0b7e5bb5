## السبب
دومين الإيميل `notify.wameedhhub.com` متفعل بنجاح، لكن **قوالب إيميلات المصادقة (auth) لسه ما اتعملهاش setup** في المشروع. النتيجة:

- `invite-team-member` بينادي `auth.admin.inviteUserByEmail()`
- النظام بيحاول يبعت عبر القنوات الافتراضية بدل ما يمر على بنية Lovable Emails
- جدول سجل الإيميلات (`email_send_log`) فاضي = ولا إيميل دعوة اتبعت فعلاً

## الخطة

1. **عمل scaffold لقوالب إيميلات الـ auth**
   - إنشاء `supabase/functions/auth-email-hook/`
   - إنشاء 6 قوالب React Email (signup, magic-link, recovery, **invite**, email-change, reauthentication)
   - القوالب هتمر تلقائياً على طابور الإيميلات بتاع Lovable Emails

2. **تخصيص قوالب الـ Invite بهوية وميض**
   - استخدام ألوان البراند من `index.css`
   - نص عربي ترحيبي للفريق الجديد
   - زر CTA يوديهم لـ `/team/profile?welcome=1`

3. **نشر `auth-email-hook`** على Supabase ليبدأ يلتقط أحداث إيميلات المصادقة

4. **اختبار**: إعادة محاولة دعوة عضو فريق والتأكد من ظهور صف `sent` في `email_send_log`

## ملاحظة
بعد النشر، الإيميلات هتتبعت من `notify@wameedhhub.com` بدل القوالب الافتراضية، وكل دعوات الفريق الجاية هتشتغل تلقائياً.
