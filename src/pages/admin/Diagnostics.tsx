import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import {
  Activity, Mail, Webhook, MessageCircle, RefreshCw, PlayCircle,
  CheckCircle2, XCircle, AlertTriangle, Users, CreditCard, Briefcase,
} from "lucide-react";

type EmailRow = {
  id: string; template_name: string | null; recipient_email: string | null;
  status: string | null; error_message: string | null; created_at: string;
};
type HookRow = {
  id: string; event_type: string | null; status: string | null; processed_at: string | null;
  retry_count: number | null; error_message: string | null; created_at: string;
};
type LeadRow = { id: string; name: string | null; email: string | null; status: string | null; created_at: string };
type PaymentRow = { id: string; customer_email: string | null; plan_name: string | null; amount: number | null; status: string | null; created_at: string };
type ProjectRow = { id: string; title: string | null; status: string | null; client_email: string | null; deposit_paid: boolean | null; created_at: string };
type Settings = { whatsapp_number: string | null; webhook_url: string | null; contact_email: string | null };

function StatusBadge({ status }: { status: string | null | undefined }) {
  const s = (status ?? "").toLowerCase();
  if (["sent", "succeeded", "active", "approved", "true"].includes(s) || s === "processed") {
    return <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/20">{status}</Badge>;
  }
  if (["pending", "queued", "new"].includes(s)) {
    return <Badge variant="secondary">{status}</Badge>;
  }
  if (["dlq", "failed", "rejected", "error"].includes(s)) {
    return <Badge variant="destructive">{status}</Badge>;
  }
  return <Badge variant="outline">{status ?? "—"}</Badge>;
}

function Section({
  title, icon: Icon, children, action,
}: { title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold tracking-wide uppercase">{title}</h2>
        </div>
        {action}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Empty({ msg }: { msg: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center gap-2 text-muted-foreground">
      <CheckCircle2 className="h-8 w-8 text-emerald-500/70" />
      <p className="text-sm">{msg}</p>
    </div>
  );
}

export default function AdminDiagnostics() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<string | null>(null);
  const [emails, setEmails] = useState<EmailRow[]>([]);
  const [hooks, setHooks] = useState<HookRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);

  const load = async () => {
    setLoading(true);
    const [e, h, l, p, pr, s] = await Promise.all([
      supabase.from("email_send_log").select("id,template_name,recipient_email,status,error_message,created_at").order("created_at", { ascending: false }).limit(15),
      supabase.from("paddle_webhook_events").select("id,event_type,status,processed_at,retry_count,error_message,created_at").order("created_at", { ascending: false }).limit(15),
      supabase.from("leads").select("id,name,email,status,created_at").order("created_at", { ascending: false }).limit(8),
      supabase.from("payments").select("id,customer_email,plan_name,amount,status,created_at").order("created_at", { ascending: false }).limit(8),
      supabase.from("projects").select("id,title,status,client_email,deposit_paid,created_at").order("created_at", { ascending: false }).limit(8),
      supabase.from("app_settings").select("whatsapp_number,webhook_url,contact_email").order("updated_at", { ascending: false, nullsFirst: false }).limit(1).maybeSingle(),
    ]);
    setEmails((e.data as EmailRow[]) ?? []);
    setHooks((h.data as HookRow[]) ?? []);
    setLeads((l.data as LeadRow[]) ?? []);
    setPayments((p.data as PaymentRow[]) ?? []);
    setProjects((pr.data as ProjectRow[]) ?? []);
    setSettings((s.data as Settings) ?? null);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const runFn = async (name: string, label: string) => {
    setRunning(name);
    try {
      const { data, error } = await supabase.functions.invoke(name, { body: {} });
      if (error) throw error;
      toast.success(`${label}: ${ar ? "نجح" : "OK"}`, { description: JSON.stringify(data).slice(0, 140) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(`${label}: ${ar ? "فشل" : "Failed"}`, { description: msg });
    } finally {
      setRunning(null);
      load();
    }
  };

  const wa = settings?.whatsapp_number?.trim();
  const wh = settings?.webhook_url?.trim();
  const ce = settings?.contact_email?.trim();

  return (
    <AdminLayout
      title={ar ? "التشخيص المباشر" : "Live Diagnostics"}
      description={ar ? "حالة الإيميلات والـ webhooks والـ WhatsApp وأحدث الأحداث" : "Email, webhook, WhatsApp & latest event flow"}
    >
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          {ar ? "تحديث" : "Refresh"}
        </Button>
        <Button size="sm" onClick={() => runFn("send-renewal-reminders", ar ? "تذكيرات التجديد" : "Renewal reminders")} disabled={running !== null}>
          <PlayCircle className="h-4 w-4" />
          {ar ? "اختبر تذكيرات التجديد" : "Trigger renewal reminders"}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => runFn("process-webhook-retries", ar ? "إعادة محاولة Webhook" : "Webhook retries")} disabled={running !== null}>
          <PlayCircle className="h-4 w-4" />
          {ar ? "اختبر إعادة محاولة Webhook" : "Trigger webhook retries"}
        </Button>
      </div>

      {/* Configuration health */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
        <ConfigCard ok={!!wa} icon={MessageCircle} label="WhatsApp" value={wa || (ar ? "غير مهيأ" : "Not configured")} />
        <ConfigCard ok={!!wh} icon={Webhook} label="Webhook URL" value={wh ? `${wh.slice(0, 36)}…` : (ar ? "غير مهيأ" : "Not configured")} />
        <ConfigCard ok={!!ce} icon={Mail} label={ar ? "بريد الإشعارات" : "Notification email"} value={ce || (ar ? "غير مهيأ" : "Not configured")} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={ar ? "آخر الإيميلات" : "Recent Emails"} icon={Mail}>
          {emails.length === 0 ? (
            <Empty msg={ar ? "لا توجد إيميلات بعد — أول حدث (تسجيل عميل، طلب جديد) سيظهر هنا فوراً." : "No emails yet — first event (signup, order) will appear here."} />
          ) : (
            <ul className="space-y-2">
              {emails.map((e) => (
                <li key={e.id} className="flex items-start justify-between gap-3 text-sm border-b border-border/50 pb-2 last:border-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{e.template_name ?? "—"}</span>
                      <StatusBadge status={e.status} />
                    </div>
                    <div className="text-xs text-muted-foreground truncate">{e.recipient_email}</div>
                    {e.error_message && (
                      <div className="text-xs text-destructive mt-1 truncate"><AlertTriangle className="inline h-3 w-3 mr-1" />{e.error_message}</div>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{new Date(e.created_at).toLocaleTimeString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={ar ? "Paddle Webhooks" : "Paddle Webhooks"} icon={Webhook}>
          {hooks.length === 0 ? (
            <Empty msg={ar ? "لا توجد أحداث webhook بعد — Paddle هيرسل حدث عند أول دفعة حقيقية." : "No webhook events yet — Paddle will fire on first real payment."} />
          ) : (
            <ul className="space-y-2">
              {hooks.map((h) => (
                <li key={h.id} className="flex items-start justify-between gap-3 text-sm border-b border-border/50 pb-2 last:border-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium truncate">{h.event_type ?? "—"}</span>
                      <StatusBadge status={h.processed_at ? "processed" : (h.status ?? "pending")} />
                      {(h.retry_count ?? 0) > 0 && <Badge variant="outline">retry × {h.retry_count}</Badge>}
                    </div>
                    {h.error_message && (
                      <div className="text-xs text-destructive mt-1 truncate"><XCircle className="inline h-3 w-3 mr-1" />{h.error_message}</div>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{new Date(h.created_at).toLocaleTimeString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={ar ? "آخر العملاء (Leads)" : "Latest Leads"} icon={Users}>
          {leads.length === 0 ? (
            <Empty msg={ar ? "لا توجد leads جديدة. أول نموذج تواصل أو طلب خدمة هيظهر هنا." : "No new leads yet. First contact-form submission will show here."} />
          ) : (
            <ul className="space-y-2">
              {leads.map((l) => (
                <li key={l.id} className="text-sm border-b border-border/50 pb-2 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{l.name ?? "—"}</span>
                    <StatusBadge status={l.status} />
                  </div>
                  <div className="text-xs text-muted-foreground">{l.email} • {new Date(l.created_at).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={ar ? "آخر المدفوعات" : "Latest Payments"} icon={CreditCard}>
          {payments.length === 0 ? (
            <Empty msg={ar ? "لا توجد مدفوعات بعد. أول عملية ناجحة هتعمل project تلقائياً." : "No payments yet. The first successful payment will auto-create a project."} />
          ) : (
            <ul className="space-y-2">
              {payments.map((p) => (
                <li key={p.id} className="text-sm border-b border-border/50 pb-2 last:border-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{p.plan_name ?? "—"}</span>
                    <StatusBadge status={p.status} />
                    <span className="text-xs">${((p.amount ?? 0) / 100).toFixed(2)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{p.customer_email} • {new Date(p.created_at).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={ar ? "آخر المشاريع المُنشأة" : "Latest Projects"} icon={Briefcase}>
          {projects.length === 0 ? (
            <Empty msg={ar ? "لا توجد مشاريع. trigger إنشاء المشروع التلقائي شغال — ينشئ مشروع عند نجاح أول دفعة عربون." : "No projects yet. Auto-create trigger is active — first deposit payment will create a project."} />
          ) : (
            <ul className="space-y-2">
              {projects.map((p) => (
                <li key={p.id} className="text-sm border-b border-border/50 pb-2 last:border-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium truncate">{p.title}</span>
                    <StatusBadge status={p.status} />
                    {p.deposit_paid && <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30">{ar ? "عربون مدفوع" : "Deposit paid"}</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground">{p.client_email} • {new Date(p.created_at).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title={ar ? "حالة Workflows" : "Workflow Pipeline Status"} icon={Activity}>
          <ul className="space-y-3 text-sm">
            <Pipe ok label={ar ? "Trigger إنشاء مشروع تلقائي عند الدفع" : "Auto-create project on payment trigger"} note="auto_create_project_on_payment" />
            <Pipe ok label={ar ? "إشعار للأدمن عند Lead جديد" : "Notify admin on new lead"} note="notify_new_lead" />
            <Pipe ok label={ar ? "إشعار عند مدفوعات جديدة" : "Notify on new payments"} note="notify_new_payment" />
            <Pipe ok label={ar ? "Cron: تذكيرات التجديد" : "Cron: renewal reminders"} note="every day @ 09:00" />
            <Pipe ok label={ar ? "Cron: إعادة محاولة Webhooks" : "Cron: webhook retry processor"} note="every 5 minutes" />
            <Pipe ok={!!wa} label={ar ? "زر WhatsApp العائم" : "WhatsApp floating button"} note={wa ?? (ar ? "ضع رقم في الإعدادات" : "Set number in settings")} />
          </ul>
        </Section>
      </div>
    </AdminLayout>
  );
}

function ConfigCard({
  ok, icon: Icon, label, value,
}: { ok: boolean; icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className={`rounded-xl border p-4 ${ok ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/30 bg-amber-500/5"}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
        <Icon className={`h-4 w-4 ${ok ? "text-emerald-500" : "text-amber-500"}`} />
      </div>
      <div className="font-semibold text-sm truncate">{value}</div>
    </div>
  );
}

function Pipe({ ok, label, note }: { ok: boolean; label: string; note?: string }) {
  return (
    <li className="flex items-start gap-3">
      {ok ? <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" /> : <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />}
      <div className="min-w-0 flex-1">
        <div>{label}</div>
        {note && <div className="text-xs text-muted-foreground font-mono">{note}</div>}
      </div>
    </li>
  );
}
