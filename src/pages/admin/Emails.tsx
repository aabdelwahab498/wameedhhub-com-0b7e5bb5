import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Mail, Send, RefreshCcw, Eye } from "lucide-react";
import { toast } from "sonner";

const SITE_NAME = "wameedhhub-com";
const SITE_URL = "https://wameedhhub.com";
const SAMPLE_CONFIRMATION_URL =
  "https://notify.wameedhhub.com/auth/v1/verify?token=SAMPLE_TOKEN&type=invite&redirect_to=https://wameedhhub.com/team/profile?welcome=1";

const TEMPLATE_VARIABLES: { name: string; description: string; sample: string }[] = [
  { name: "siteName", description: "اسم المنصة (يظهر في النص والترويسة)", sample: SITE_NAME },
  { name: "siteUrl", description: "رابط الموقع الرئيسي", sample: SITE_URL },
  { name: "confirmationUrl", description: "رابط قبول الدعوة (يُولَّد لكل مستخدم)", sample: SAMPLE_CONFIRMATION_URL },
  { name: "recipient", description: "البريد الإلكتروني للمستلم", sample: "user@example.com" },
];

function renderInvitePreview(siteName: string, siteUrl: string, confirmationUrl: string) {
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
  <body style="margin:0;background:#ffffff;font-family:Arial,sans-serif;color:#000000;">
    <div style="padding:20px 25px;max-width:560px;margin:0 auto;">
      <h1 style="font-size:22px;font-weight:700;margin:0 0 20px;">You've been invited</h1>
      <p style="font-size:14px;color:#55575d;line-height:1.5;margin:0 0 25px;">
        You've been invited to join
        <a href="${siteUrl}" style="color:inherit;text-decoration:underline;"><strong>${siteName}</strong></a>.
        Click the button below to accept the invitation and create your account.
      </p>
      <p style="margin:0 0 25px;">
        <a href="${confirmationUrl}" style="display:inline-block;background:#000000;color:#ffffff;font-size:14px;border-radius:8px;padding:12px 20px;text-decoration:none;">
          Accept Invitation
        </a>
      </p>
      <p style="font-size:12px;color:#999999;margin:30px 0 0;">
        If you weren't expecting this invitation, you can safely ignore this email.
      </p>
    </div>
  </body>
</html>`;
}

interface LogRow {
  id: string;
  message_id: string | null;
  template_name: string | null;
  recipient_email: string | null;
  status: string | null;
  error_message: string | null;
  created_at: string;
}

const statusColor = (status: string | null) => {
  switch (status) {
    case "sent":
      return "bg-emerald-500/15 text-emerald-600 border-emerald-500/30";
    case "pending":
      return "bg-amber-500/15 text-amber-600 border-amber-500/30";
    case "failed":
    case "dlq":
    case "bounced":
    case "complained":
      return "bg-destructive/15 text-destructive border-destructive/30";
    case "suppressed":
      return "bg-muted text-muted-foreground border-border";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
};

export default function AdminEmails() {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [rows, setRows] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastResponse, setLastResponse] = useState<string | null>(null);

  useEffect(() => {
    void loadLogs();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setEmail(data.user.email);
    });
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("email_send_log")
      .select("id, message_id, template_name, recipient_email, status, error_message, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setRows((data as LogRow[]) ?? []);
  };

  const sendTest = async () => {
    if (!email.trim()) {
      toast.error("ادخل بريدًا إلكترونيًا");
      return;
    }
    setSending(true);
    setLastResponse(null);
    const { data, error } = await supabase.functions.invoke("invite-team-member", {
      body: { action: "invite", email: email.trim().toLowerCase() },
    });
    setSending(false);
    if (error) {
      toast.error(error.message);
      setLastResponse(JSON.stringify({ error: error.message }, null, 2));
    } else {
      toast.success("تم إرسال طلب الدعوة");
      setLastResponse(JSON.stringify(data, null, 2));
    }
    setTimeout(() => void loadLogs(), 800);
  };

  return (
    <AdminLayout
      title="اختبار إرسال البريد"
      description="ابعت دعوة تجريبية لنفسك وتابع الاستجابة في السجل أدناه."
    >
      <div className="space-y-6 max-w-4xl">
        <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
          <div className="flex items-start gap-4 mb-4">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold">إرسال دعوة تجريبية</h3>
              <p className="text-sm text-muted-foreground">
                يستخدم نفس آلية دعوة الفريق (قالب invite عبر notify.wameedhhub.com).
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <Label>البريد الإلكتروني المستلم</Label>
            <div className="flex gap-2">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                dir="ltr"
              />
              <Button onClick={sendTest} disabled={sending} className="gap-2">
                <Send className="h-4 w-4" />
                {sending ? "جارٍ الإرسال…" : "إرسال تجريبي"}
              </Button>
            </div>
            {lastResponse && (
              <pre className="mt-3 text-xs bg-muted/60 border border-border rounded-lg p-3 overflow-auto max-h-48 whitespace-pre-wrap">
                {lastResponse}
              </pre>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
          <div className="flex items-start gap-4 mb-4">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold">معاينة قالب invite</h3>
              <p className="text-sm text-muted-foreground">
                نموذج للرسالة فعلية مع المتغيرات المُعرّفة المستخدمة عند الإرسال.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="overflow-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-start text-muted-foreground border-b border-border bg-muted/40">
                    <th className="py-2 px-3 text-start font-medium">المتغير</th>
                    <th className="py-2 px-3 text-start font-medium">الوصف</th>
                    <th className="py-2 px-3 text-start font-medium">قيمة العينة</th>
                  </tr>
                </thead>
                <tbody>
                  {TEMPLATE_VARIABLES.map((v) => (
                    <tr key={v.name} className="border-b border-border/60 last:border-0">
                      <td className="py-2 px-3 font-mono text-xs" dir="ltr">{`{{ ${v.name} }}`}</td>
                      <td className="py-2 px-3">{v.description}</td>
                      <td className="py-2 px-3 font-mono text-xs text-muted-foreground break-all" dir="ltr">
                        {v.sample}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <Label className="mb-2 block">المعاينة الحية</Label>
              <div className="rounded-lg border border-border overflow-hidden bg-white">
                <iframe
                  title="Invite email preview"
                  srcDoc={renderInvitePreview(SITE_NAME, SITE_URL, SAMPLE_CONFIRMATION_URL)}
                  className="w-full h-[360px] bg-white"
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                الرسالة الفعلية ستحتوي على رابط دعوة فريد لكل مستلم.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold">سجل آخر 50 رسالة</h3>
              <p className="text-sm text-muted-foreground">يتم التحديث تلقائيًا بعد كل اختبار.</p>
            </div>
            <Button variant="outline" size="sm" onClick={loadLogs} disabled={loading} className="gap-2">
              <RefreshCcw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              تحديث
            </Button>
          </div>
          <div className="overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-start text-muted-foreground border-b border-border">
                  <th className="py-2 px-2 text-start font-medium">الوقت</th>
                  <th className="py-2 px-2 text-start font-medium">القالب</th>
                  <th className="py-2 px-2 text-start font-medium">المستلم</th>
                  <th className="py-2 px-2 text-start font-medium">الحالة</th>
                  <th className="py-2 px-2 text-start font-medium">الخطأ</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-muted-foreground">
                      لا توجد سجلات بعد.
                    </td>
                  </tr>
                )}
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-border/60">
                    <td className="py-2 px-2 whitespace-nowrap" dir="ltr">
                      {new Date(r.created_at).toLocaleString()}
                    </td>
                    <td className="py-2 px-2">{r.template_name ?? "—"}</td>
                    <td className="py-2 px-2" dir="ltr">{r.recipient_email ?? "—"}</td>
                    <td className="py-2 px-2">
                      <Badge variant="outline" className={statusColor(r.status)}>
                        {r.status ?? "—"}
                      </Badge>
                    </td>
                    <td className="py-2 px-2 text-destructive max-w-xs truncate" title={r.error_message ?? ""}>
                      {r.error_message ?? ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
