import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { MessageCircle, Mail, Webhook, CreditCard, Share2, BellRing, Send, Eye, CheckCircle2, XCircle, MinusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { MessengerIcon } from "@/components/icons/MessengerIcon";
import { toast } from "sonner";
import { AdminMfaCard } from "@/components/admin/AdminMfaCard";
import { useUserRole } from "@/hooks/use-user-role";

interface Settings {
  id?: string;
  whatsapp_number: string | null;
  contact_email: string | null;
  webhook_url: string | null;
  stripe_publishable_key: string | null;
  notify_on_new_lead: boolean;
  notify_on_new_payment: boolean;
  facebook_page_url: string | null;
  instagram_page_url: string | null;
  linkedin_page_url: string | null;
  messenger_url: string | null;
  telegram_url: string | null;
  youtube_url: string | null;
  whatsapp_community_url: string | null;
  renewal_reminder_days: number[] | null;
  renewal_reminder_email_subject: string | null;
  renewal_reminder_email_body: string | null;
}

const ADMIN_SETTINGS_SELECT = "id, whatsapp_number, contact_email, webhook_url, stripe_publishable_key, notify_on_new_lead, notify_on_new_payment, facebook_page_url, instagram_page_url, linkedin_page_url, messenger_url, telegram_url, youtube_url, whatsapp_community_url, renewal_reminder_days, renewal_reminder_email_subject, renewal_reminder_email_body";

const PUBLIC_SETTINGS_FALLBACK_SELECT = "whatsapp_number, facebook_page_url, instagram_page_url, linkedin_page_url, messenger_url, telegram_url, youtube_url, whatsapp_community_url";

export default function AdminSettings() {
  const { t } = useI18n();
  const { isAdmin } = useUserRole();
  const [s, setS] = useState<Settings>({
    whatsapp_number: "", contact_email: "", webhook_url: "", stripe_publishable_key: "",
    notify_on_new_lead: true, notify_on_new_payment: true,
    facebook_page_url: "", instagram_page_url: "", linkedin_page_url: "",
    messenger_url: "", telegram_url: "", youtube_url: "", whatsapp_community_url: "",
    renewal_reminder_days: [7, 3, 1], renewal_reminder_email_subject: "", renewal_reminder_email_body: "",
  });
  const [saving, setSaving] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [testing, setTesting] = useState(false);
  const [lastResults, setLastResults] = useState<any[] | null>(null);

  // Sample data for live preview interpolation
  const sample = {
    client_name: "أحمد محمد",
    plan_name: "Growth Website",
    days_left: (s.renewal_reminder_days ?? [7])[0] ?? 7,
    renew_date: new Date(Date.now() + 7 * 86400000).toLocaleDateString("ar-EG"),
    amount: "18,000 USD",
  };
  const interpolate = (tpl: string) =>
    Object.entries(sample).reduce(
      (acc, [k, v]) => acc.split(`{{${k}}}`).join(String(v)),
      tpl,
    );
  const previewSubject = s.renewal_reminder_email_subject?.trim()
    ? interpolate(s.renewal_reminder_email_subject)
    : `تنبيه: تجديد اشتراكك في ${sample.plan_name} خلال ${sample.days_left} أيام`;
  const previewBody = s.renewal_reminder_email_body?.trim()
    ? interpolate(s.renewal_reminder_email_body)
    : `مرحباً ${sample.client_name}،\nاشتراكك في ${sample.plan_name} هيتجدد بتاريخ ${sample.renew_date} بمبلغ ${sample.amount}.`;

  useEffect(() => {
    let mounted = true;

    const loadSettings = async () => {
      const { data, error } = await supabase
        .from("app_settings")
        .select(ADMIN_SETTINGS_SELECT)
        .order("updated_at", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();

      if (!mounted) return;

      if (data) {
        setS((prev) => ({ ...prev, ...(data as Settings) }));
        return;
      }

      const { data: publicData } = await supabase
        .from("app_settings_public")
        .select(PUBLIC_SETTINGS_FALLBACK_SELECT)
        .limit(1)
        .maybeSingle();

      if (!mounted) return;

      if (publicData) {
        setS((prev) => ({ ...prev, ...(publicData as Partial<Settings>) }));
      }

      if (error) {
        toast.error("تعذر تحميل بعض الإعدادات الإدارية.");
      }
    };

    void loadSettings();

    return () => {
      mounted = false;
    };
  }, []);

  const save = async () => {
    // Validate WhatsApp number format before saving
    const wa = (s.whatsapp_number ?? "").trim();
    if (wa && !/^\+\d{8,15}$/.test(wa)) {
      toast.error("رقم الواتساب غير صحيح. يجب أن يبدأ بـ + وكود الدولة، مثل +201107081329");
      return;
    }
    setSaving(true);
    const payload = {
      whatsapp_number: wa || null,
      contact_email: s.contact_email,
      webhook_url: s.webhook_url,
      stripe_publishable_key: s.stripe_publishable_key,
      notify_on_new_lead: s.notify_on_new_lead,
      notify_on_new_payment: s.notify_on_new_payment,
      facebook_page_url: s.facebook_page_url,
      instagram_page_url: s.instagram_page_url,
      linkedin_page_url: s.linkedin_page_url,
      messenger_url: s.messenger_url,
      telegram_url: s.telegram_url,
      youtube_url: s.youtube_url,
      whatsapp_community_url: s.whatsapp_community_url,
      renewal_reminder_days: s.renewal_reminder_days,
      renewal_reminder_email_subject: s.renewal_reminder_email_subject,
      renewal_reminder_email_body: s.renewal_reminder_email_body,
    };
    let error;
    if (s.id) {
      ({ error } = await supabase.from("app_settings").update(payload).eq("id", s.id));
    } else {
      const { data: existing } = await supabase
        .from("app_settings")
        .select("id")
        .order("updated_at", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();
      if (existing?.id) {
        ({ error } = await supabase.from("app_settings").update(payload).eq("id", existing.id));
        if (!error) setS((prev) => ({ ...prev, id: existing.id }));
      } else {
        const { data, error: insErr } = await supabase.from("app_settings").insert(payload).select().single();
        error = insErr;
        if (data) setS(data as Settings);
      }
    }
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(t("admin.settings.saved"));
  };

  const runPublicCheck = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("check-public-settings");
      if (error) throw error;
      if (data?.ok) {
        toast.success(data.message ?? "كل الإعدادات العامة ظاهرة بشكل صحيح.");
      } else {
        toast.error(data?.message ?? "هناك مشكلة في إعدادات العرض العام.");
      }
      console.log("[public-settings-check]", data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "تعذر تنفيذ الفحص");
    }
  };

  const triggerTestReminder = async () => {
    setTesting(true);
    try {
      // Find a target order: either by client email or any active subscription
      let orderId: string | null = null;
      if (testEmail.trim()) {
        const { data } = await supabase
          .from("subscription_orders")
          .select("id")
          .ilike("client_email", testEmail.trim())
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        orderId = data?.id ?? null;
      } else {
        const { data } = await supabase
          .from("subscription_orders")
          .select("id")
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        orderId = data?.id ?? null;
      }
      if (!orderId) {
        toast.error("لا يوجد اشتراك مطابق لاختباره");
        return;
      }
      const { data, error } = await supabase.functions.invoke("send-renewal-reminders", {
        body: { force: true, order_id: orderId },
      });
      if (error) throw error;
      setLastResults(Array.isArray(data?.results) ? data.results : []);
      toast.success(`تم — scanned: ${data?.scanned ?? 0}, sent: ${data?.sent ?? 0}`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setTesting(false);
    }
  };

  return (
    <AdminLayout
      title={t("admin.settings.title")}
      description={t("admin.settings.desc")}
      actions={
        <div className="flex gap-2">
          <Button variant="outline" onClick={runPublicCheck} type="button">
            <Eye className="h-4 w-4" /> فحص العرض العام
          </Button>
          <Button onClick={save} disabled={saving}>{saving ? t("admin.saving") : t("admin.saveChanges")}</Button>
        </div>
      }
    >
      <div className="space-y-6 max-w-3xl">
        <Section icon={MessageCircle} title={t("admin.settings.whatsapp")} description={t("admin.settings.whatsappDesc")}>
          <Label>{t("admin.settings.whatsappLabel")}</Label>
          <Input value={s.whatsapp_number ?? ""} readOnly placeholder="+20…" dir="ltr" onKeyDown={(e) => e.preventDefault()} />
          <p className="text-xs text-muted-foreground mt-1.5">🔒 هذا الرقم مُدار بواسطة المطور. للتعديل تواصل مع فريق التطوير.</p>
          <div className="pt-4 border-t border-border/60 mt-4">
            <Label className="flex items-center gap-2">
              <MessengerIcon filled className="h-4 w-4" />
              رابط ماسنجر صفحة فيسبوك / Facebook Messenger Link
            </Label>
            <Input
              value={s.messenger_url ?? ""}
              onChange={(e) => setS({ ...s, messenger_url: e.target.value })}
              placeholder="https://m.me/YourFacebookPage"
              dir="ltr"
            />
            <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
              📌 ده الرابط اللي وميض هتستخدمه في زر <strong>"كمّل على ماسنجر"</strong> لما العميل يطلب تواصل مباشر.
              <br />
              اعمل نسخ للرابط من صفحة الفيسبوك بتاعتكم — الشكل بيكون كده: <code className="bg-muted px-1 rounded">https://m.me/YourPageUsername</code>
              <br />
              <span className="text-foreground/70">يُستخدم كبديل ذكي لو رقم الواتساب مش متوفر في الإعدادات.</span>
            </p>
          </div>
        </Section>

        <Section icon={Mail} title={t("admin.settings.email")} description={t("admin.settings.emailDesc")}>
          <Label>{t("admin.settings.emailLabel")}</Label>
          <Input type="email" value={s.contact_email ?? ""} onChange={(e) => setS({ ...s, contact_email: e.target.value })} placeholder="hello@example.com" />
        </Section>

        <Section icon={Webhook} title={t("admin.settings.webhook")} description={t("admin.settings.webhookDesc")}>
          <Label>{t("admin.settings.webhookLabel")}</Label>
          <Input value={s.webhook_url ?? ""} onChange={(e) => setS({ ...s, webhook_url: e.target.value })} placeholder="https://your-zap.zapier.com/…" />
        </Section>

        <Section icon={CreditCard} title={t("admin.settings.gateway")} description={t("admin.settings.gatewayDesc")}>
          <Label>{t("admin.settings.stripeLabel")}</Label>
          <Input value={s.stripe_publishable_key ?? ""} onChange={(e) => setS({ ...s, stripe_publishable_key: e.target.value })} placeholder="pk_live_…" />
          <p className="text-xs text-muted-foreground mt-2">{t("admin.settings.stripeNote")}</p>
        </Section>

        <Section icon={Share2} title="Social Media Links" description="Links used in the 'Follow our journey' section on the landing page.">
          <div className="rounded-lg bg-muted/50 border border-border p-3 mb-3">
            <p className="text-xs text-foreground/80 leading-relaxed">
              🔒 <strong>روابط التواصل الاجتماعي مُدارة بواسطة المطور.</strong> العرض هنا للاطلاع فقط — للتعديل تواصل مع فريق التطوير.
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <Label>Facebook Page URL</Label>
              <Input value={s.facebook_page_url ?? ""} readOnly placeholder="https://facebook.com/yourpage" dir="ltr" onKeyDown={(e) => e.preventDefault()} />
            </div>
            <div>
              <Label>Instagram Page URL</Label>
              <Input value={s.instagram_page_url ?? ""} readOnly placeholder="https://instagram.com/yourpage" dir="ltr" onKeyDown={(e) => e.preventDefault()} />
            </div>
            <div>
              <Label>LinkedIn Page URL</Label>
              <Input value={s.linkedin_page_url ?? ""} readOnly placeholder="https://linkedin.com/company/yourpage" dir="ltr" onKeyDown={(e) => e.preventDefault()} />
            </div>
            <div>
              <Label>WhatsApp Community URL (رابط مجتمع واتساب)</Label>
              <Input value={s.whatsapp_community_url ?? ""} readOnly placeholder="https://chat.whatsapp.com/..." dir="ltr" onKeyDown={(e) => e.preventDefault()} />
            </div>
            <div>
              <Label>Telegram URL (رابط تيليجرام)</Label>
              <Input value={s.telegram_url ?? ""} readOnly placeholder="https://t.me/yourchannel" dir="ltr" onKeyDown={(e) => e.preventDefault()} />
            </div>
            <div>
              <Label>YouTube URL (قناة يوتيوب)</Label>
              <Input value={s.youtube_url ?? ""} readOnly placeholder="https://youtube.com/@yourchannel" dir="ltr" onKeyDown={(e) => e.preventDefault()} />
            </div>
          </div>
        </Section>

        <Section icon={BellRing} title="تذكيرات تجديد الاشتراكات" description="عدّل عدد الأيام قبل التجديد التي يصل فيها الإشعار للعميل، وقالب الإيميل، واختبر الإرسال يدوياً.">
          <div className="space-y-3">
            <div>
              <Label>أيام التذكير قبل التجديد (مفصولة بفاصلة)</Label>
              <Input
                value={(s.renewal_reminder_days ?? []).join(",")}
                onChange={(e) => {
                  const arr = e.target.value
                    .split(",")
                    .map((x) => parseInt(x.trim(), 10))
                    .filter((n) => Number.isFinite(n) && n > 0 && n <= 30);
                  setS({ ...s, renewal_reminder_days: arr.length ? arr : [7, 3, 1] });
                }}
                placeholder="7,3,1"
                dir="ltr"
              />
              <p className="text-xs text-muted-foreground mt-1">المسموح: قيم بين 1 و30. القيم الافتراضية: 7,3,1. حالياً يتم تخزين أعمدة sent_at للقيم 7/3/1 — قيم أخرى تعمل لكن من غير منع تكرار.</p>
            </div>
            <div>
              <Label>عنوان الإيميل (اختياري)</Label>
              <Input
                value={s.renewal_reminder_email_subject ?? ""}
                onChange={(e) => setS({ ...s, renewal_reminder_email_subject: e.target.value })}
                placeholder="تنبيه: تجديد اشتراكك في {{plan_name}} خلال {{days_left}} أيام"
              />
            </div>
            <div>
              <Label>نص الإيميل (اختياري)</Label>
              <Textarea
                value={s.renewal_reminder_email_body ?? ""}
                onChange={(e) => setS({ ...s, renewal_reminder_email_body: e.target.value })}
                placeholder="مرحباً {{client_name}}، اشتراكك في {{plan_name}} هيتجدد بتاريخ {{renew_date}} بمبلغ {{amount}}."
                rows={5}
              />
              <p className="text-xs text-muted-foreground mt-1">المتغيرات المتاحة: <code>{"{{client_name}}"}</code>, <code>{"{{plan_name}}"}</code>, <code>{"{{days_left}}"}</code>, <code>{"{{renew_date}}"}</code>, <code>{"{{amount}}"}</code></p>
            </div>

            <Separator />
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Eye className="h-4 w-4 text-primary" />
                <Label className="text-sm font-bold">معاينة فورية (بقيم تجريبية)</Label>
              </div>
              <p className="text-xs text-muted-foreground mb-3">
                القيم المستخدمة: اسم: <code>{sample.client_name}</code> · خطة: <code>{sample.plan_name}</code> ·
                أيام: <code>{sample.days_left}</code> · تاريخ: <code>{sample.renew_date}</code> · مبلغ: <code>{sample.amount}</code>
              </p>
              <div className="space-y-2">
                <div>
                  <div className="text-[11px] text-muted-foreground mb-1">عنوان الإيميل</div>
                  <div className="rounded-md bg-background border border-border px-3 py-2 text-sm font-semibold">
                    {previewSubject}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground mb-1">نص الإيميل</div>
                  <div className="rounded-md bg-background border border-border px-3 py-2 text-sm whitespace-pre-wrap leading-relaxed">
                    {previewBody}
                  </div>
                </div>
              </div>
            </div>

            <Separator />
            <div>
              <Label>اختبار الإرسال يدوياً</Label>
              <div className="flex gap-2">
                <Input
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="email@example.com (اتركه فارغًا لاختيار آخر اشتراك فعّال)"
                  dir="ltr"
                />
                <Button onClick={triggerTestReminder} disabled={testing} variant="outline">
                  <Send className="h-4 w-4" />
                  {testing ? "جاري الإرسال…" : "إرسال اختبار الآن"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">سيتم إرسال إيميل التذكير فوراً للعميل المطابق دون تسجيل وقت الإرسال (للاختبار فقط).</p>

              {lastResults && lastResults.length > 0 && (
                <div className="mt-3 space-y-2">
                  <div className="text-xs font-semibold text-muted-foreground">نتيجة آخر اختبار:</div>
                  {lastResults.map((r: any) => (
                    <div key={r.order_id} className="rounded-lg border border-border bg-card p-3 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap text-sm">
                        <span className="font-semibold">{r.plan_name}</span>
                        <span className="text-muted-foreground text-xs">— {r.client_email}</span>
                        <Badge variant="outline" className="text-[10px]">{r.days_left} يوم</Badge>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap text-xs">
                        <ChannelStatus label="Email" status={r.email?.status} error={r.email?.error} />
                        <ChannelStatus label="WhatsApp" status={r.whatsapp?.status} error={r.whatsapp?.error} />
                        {r.whatsapp?.link && (
                          <a
                            href={r.whatsapp.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary underline hover:no-underline"
                          >
                            فتح محادثة واتساب →
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {lastResults && lastResults.length === 0 && (
                <div className="mt-3 text-xs text-muted-foreground">
                  لم يتم إرسال أي تذكير (الاشتراك خارج نطاق التذكير أو تم إرساله مسبقاً).
                </div>
              )}
            </div>
          </div>
        </Section>

        <Section icon={Mail} title={t("admin.settings.notifs")} description={t("admin.settings.notifsDesc")}>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>{t("admin.settings.newLead")}</Label>
              <Switch checked={s.notify_on_new_lead} onCheckedChange={(v) => setS({ ...s, notify_on_new_lead: v })} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <Label>{t("admin.settings.newPayment")}</Label>
              <Switch checked={s.notify_on_new_payment} onCheckedChange={(v) => setS({ ...s, notify_on_new_payment: v })} />
            </div>
          </div>
        </Section>

        {isAdmin && <AdminMfaCard />}
      </div>
    </AdminLayout>
  );
}

function Section({
  icon: Icon, title, description, children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string; description: string; children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
      <div className="flex items-start gap-4 mb-4">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-bold">{title}</h3>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function ChannelStatus({ label, status, error }: { label: string; status?: string; error?: string }) {
  const Icon = status === "sent" ? CheckCircle2 : status === "failed" ? XCircle : MinusCircle;
  const tone =
    status === "sent" ? "text-green-600" : status === "failed" ? "text-destructive" : "text-muted-foreground";
  const txt = status === "sent" ? "تم الإرسال" : status === "failed" ? "فشل" : "لم يُرسل";
  return (
    <span className={`inline-flex items-center gap-1.5 ${tone}`} title={error ?? ""}>
      <Icon className="h-3.5 w-3.5" />
      <span className="font-semibold">{label}:</span>
      <span>{txt}</span>
      {error && <span className="text-[10px] opacity-70 truncate max-w-[200px]">— {error}</span>}
    </span>
  );
}
