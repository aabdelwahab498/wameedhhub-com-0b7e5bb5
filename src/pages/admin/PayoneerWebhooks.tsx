import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  RefreshCw,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Download,
  Search,
  Webhook as WebhookIcon,
  Copy,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

interface PayoneerWebhookEvent {
  id: string;
  event_id: string | null;
  event_type: string;
  environment: string;
  status: string; // processed | failed | duplicate
  error_message: string | null;
  signature_valid: boolean | null;
  payoneer_session_id: string | null;
  payoneer_payment_id: string | null;
  related_order_id: string | null;
  payload: any;
  occurred_at: string | null;
  processed_at: string | null;
  created_at: string;
}

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;
const WEBHOOK_URL = `https://${PROJECT_ID}.supabase.co/functions/v1/payoneer-webhook`;

export default function AdminPayoneerWebhooks() {
  const { lang } = useI18n();
  const isAr = lang === "ar";

  const [rows, setRows] = useState<PayoneerWebhookEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "processed" | "failed" | "duplicate">("all");
  const [envFilter, setEnvFilter] = useState<"all" | "sandbox" | "live">("all");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = async () => {
    setLoading(true);
    let q = supabase
      .from("payoneer_webhook_events" as any)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (filter !== "all") q = q.eq("status", filter);
    if (envFilter !== "all") q = q.eq("environment", envFilter);
    if (from) q = q.gte("created_at", new Date(from).toISOString());
    if (to) q = q.lte("created_at", new Date(to + "T23:59:59").toISOString());
    const { data, error } = await q;
    if (error) toast.error(error.message);
    setRows((data as any[] as PayoneerWebhookEvent[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [filter, envFilter, from, to]);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const s = search.trim().toLowerCase();
    return rows.filter((r) =>
      JSON.stringify({
        t: r.event_type,
        id: r.event_id,
        sid: r.payoneer_session_id,
        pid: r.payoneer_payment_id,
        err: r.error_message,
        p: r.payload,
      })
        .toLowerCase()
        .includes(s),
    );
  }, [rows, search]);

  const fmt = (s: string | null) => (s ? new Date(s).toLocaleString(isAr ? "ar-EG" : "en-US") : "—");

  const stats = useMemo(() => {
    const total = rows.length;
    const processed = rows.filter((r) => r.status === "processed").length;
    const failed = rows.filter((r) => r.status === "failed").length;
    const duplicate = rows.filter((r) => r.status === "duplicate").length;
    return { total, processed, failed, duplicate };
  }, [rows]);

  const exportCsv = () => {
    const headers = [
      "created_at",
      "event_type",
      "environment",
      "status",
      "event_id",
      "payoneer_session_id",
      "payoneer_payment_id",
      "signature_valid",
      "occurred_at",
      "processed_at",
      "error_message",
    ];
    const escape = (v: any) => {
      if (v === null || v === undefined) return "";
      return `"${String(v).replace(/"/g, '""')}"`;
    };
    const lines = [headers.join(",")];
    for (const r of filtered) {
      lines.push(
        [
          r.created_at,
          r.event_type,
          r.environment,
          r.status,
          r.event_id ?? "",
          r.payoneer_session_id ?? "",
          r.payoneer_payment_id ?? "",
          r.signature_valid ?? "",
          r.occurred_at ?? "",
          r.processed_at ?? "",
          r.error_message ?? "",
        ]
          .map(escape)
          .join(","),
      );
    }
    const csv = "\uFEFF" + lines.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payoneer-webhooks-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyUrl = () => {
    navigator.clipboard.writeText(WEBHOOK_URL);
    toast.success(isAr ? "تم نسخ رابط Webhook" : "Webhook URL copied");
  };

  return (
    <AdminLayout
      title={isAr ? "سجل أحداث Payoneer Webhook" : "Payoneer Webhook Events Log"}
      description={
        isAr
          ? "آخر 500 حدث استقبلته المنصة من Payoneer، مع فلترة وبحث وتصدير CSV."
          : "Last 500 events received from Payoneer, with filtering, search, and CSV export."
      }
      actions={
        <div className="flex gap-2">
          <Button onClick={exportCsv} variant="outline" size="sm" disabled={!filtered.length}>
            <Download className="h-4 w-4" />
            {isAr ? "تصدير CSV" : "Export CSV"}
          </Button>
          <Button onClick={load} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            {isAr ? "تحديث" : "Refresh"}
          </Button>
        </div>
      }
    >
      {/* Webhook URL info card */}
      <Card className="p-4 mb-4 bg-primary/5 border-primary/20">
        <div className="flex items-start gap-3">
          <WebhookIcon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm mb-1">
              {isAr ? "رابط Webhook الخاص بـ Payoneer" : "Payoneer Webhook Endpoint"}
            </h3>
            <p className="text-xs text-muted-foreground mb-2">
              {isAr
                ? "أضف هذا الرابط في إعدادات Webhooks داخل لوحة Payoneer Checkout."
                : "Paste this URL in your Payoneer Checkout dashboard under Webhooks settings."}
            </p>
            <div className="flex items-center gap-2 bg-background rounded-lg p-2 border">
              <code className="text-xs font-mono break-all flex-1" dir="ltr">
                {WEBHOOK_URL}
              </code>
              <Button size="icon" variant="ghost" onClick={copyUrl}>
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <Card className="p-3">
          <div className="text-xs text-muted-foreground">{isAr ? "إجمالي" : "Total"}</div>
          <div className="text-2xl font-bold">{stats.total}</div>
        </Card>
        <Card className="p-3">
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-green-600" />
            {isAr ? "نجحت" : "Processed"}
          </div>
          <div className="text-2xl font-bold text-green-600">{stats.processed}</div>
        </Card>
        <Card className="p-3">
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <XCircle className="h-3 w-3 text-destructive" />
            {isAr ? "فشلت" : "Failed"}
          </div>
          <div className="text-2xl font-bold text-destructive">{stats.failed}</div>
        </Card>
        <Card className="p-3">
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <AlertCircle className="h-3 w-3 text-amber-600" />
            {isAr ? "مكررة" : "Duplicate"}
          </div>
          <div className="text-2xl font-bold text-amber-600">{stats.duplicate}</div>
        </Card>
      </div>

      {/* Filters */}
      <div className="space-y-3 mb-4">
        <div className="flex gap-2 flex-wrap">
          {(["all", "processed", "failed", "duplicate"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition ${
                filter === f
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border hover:bg-muted"
              }`}
            >
              {isAr
                ? f === "all"
                  ? "الكل"
                  : f === "processed"
                  ? "ناجح"
                  : f === "failed"
                  ? "فشل"
                  : "مكرر"
                : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
          <div className="border-s mx-1" />
          {(["all", "sandbox", "live"] as const).map((e) => (
            <button
              key={e}
              onClick={() => setEnvFilter(e)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition ${
                envFilter === e
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border hover:bg-muted"
              }`}
            >
              {e === "all" ? (isAr ? "كل البيئات" : "All envs") : e.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <div className="relative md:col-span-2">
            <Search className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isAr
                  ? "بحث: نوع الحدث، session_id، payment_id، خطأ…"
                  : "Search: event type, session_id, payment_id, error…"
              }
              className="pe-10"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">{isAr ? "من تاريخ" : "From"}</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">{isAr ? "إلى تاريخ" : "To"}</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          {isAr ? `عرض ${filtered.length} من ${rows.length} حدث` : `Showing ${filtered.length} of ${rows.length} events`}
        </div>
      </div>

      {/* Events list */}
      <Card className="divide-y divide-border">
        {filtered.length === 0 && !loading && (
          <div className="p-8 text-center text-sm text-muted-foreground">
            {isAr
              ? "لا توجد أحداث بعد. سيتم تسجيل أحداث Payoneer هنا تلقائياً عند إضافتها لاحقاً."
              : "No events yet. Payoneer events will appear here automatically once integrated."}
          </div>
        )}
        {filtered.map((r) => {
          const statusIcon =
            r.status === "processed" ? (
              <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
            ) : r.status === "duplicate" ? (
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 text-destructive shrink-0" />
            );
          const statusVariant =
            r.status === "processed" ? "secondary" : r.status === "duplicate" ? "outline" : "destructive";
          return (
            <div key={r.id}>
              <button
                onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                className="w-full flex items-center gap-3 p-4 text-start hover:bg-muted/40 transition"
              >
                {expanded === r.id ? (
                  <ChevronDown className="h-4 w-4 shrink-0" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0" />
                )}
                {statusIcon}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-bold">{r.event_type}</span>
                    <Badge variant={r.environment === "live" ? "default" : "outline"} className="text-xs">
                      {r.environment}
                    </Badge>
                    <Badge variant={statusVariant as any} className="text-xs">
                      {r.status}
                    </Badge>
                    {r.signature_valid === false && (
                      <Badge variant="destructive" className="text-xs">
                        {isAr ? "توقيع غير صالح" : "Invalid signature"}
                      </Badge>
                    )}
                    {r.payoneer_payment_id && (
                      <span className="text-xs font-mono text-muted-foreground truncate" dir="ltr">
                        pay: {r.payoneer_payment_id}
                      </span>
                    )}
                    {r.payoneer_session_id && !r.payoneer_payment_id && (
                      <span className="text-xs font-mono text-muted-foreground truncate" dir="ltr">
                        sess: {r.payoneer_session_id}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {fmt(r.created_at)}
                    {r.event_id && (
                      <span className="font-mono ms-2" dir="ltr">
                        · {r.event_id}
                      </span>
                    )}
                  </div>
                  {r.error_message && (
                    <div className="text-xs text-destructive mt-1 truncate">{r.error_message}</div>
                  )}
                </div>
              </button>
              {expanded === r.id && (
                <div className="px-4 pb-4 space-y-2">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-muted-foreground">{isAr ? "وقت الحدث: " : "Occurred: "}</span>
                      {fmt(r.occurred_at)}
                    </div>
                    <div>
                      <span className="text-muted-foreground">{isAr ? "تمت المعالجة: " : "Processed: "}</span>
                      {fmt(r.processed_at)}
                    </div>
                    {r.payoneer_session_id && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground">Session ID: </span>
                        <code className="font-mono" dir="ltr">{r.payoneer_session_id}</code>
                      </div>
                    )}
                    {r.payoneer_payment_id && (
                      <div className="col-span-2">
                        <span className="text-muted-foreground">Payment ID: </span>
                        <code className="font-mono" dir="ltr">{r.payoneer_payment_id}</code>
                      </div>
                    )}
                  </div>
                  <pre
                    className="text-xs bg-muted/40 rounded-lg p-3 overflow-x-auto max-h-96"
                    dir="ltr"
                  >
                    {JSON.stringify(r.payload, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
      </Card>
    </AdminLayout>
  );
}
