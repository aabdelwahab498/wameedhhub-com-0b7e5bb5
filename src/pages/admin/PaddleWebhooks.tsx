import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RefreshCw, ChevronDown, ChevronRight, CheckCircle2, XCircle, Download, RotateCw, Search } from "lucide-react";
import { toast } from "sonner";

interface WebhookEvent {
  id: string;
  event_id: string | null;
  event_type: string;
  environment: string;
  status: string;
  error_message: string | null;
  payload: any;
  occurred_at: string | null;
  processed_at: string | null;
  created_at: string;
}

export default function AdminPaddleWebhooks() {
  const [rows, setRows] = useState<WebhookEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "processed" | "failed">("all");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [retrying, setRetrying] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    let q = supabase
      .from("paddle_webhook_events" as any)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (filter !== "all") q = q.eq("status", filter);
    if (from) q = q.gte("created_at", new Date(from).toISOString());
    if (to) q = q.lte("created_at", new Date(to + "T23:59:59").toISOString());
    const { data, error } = await q;
    if (error) toast.error(error.message);
    setRows((data as any[] as WebhookEvent[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter, from, to]);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const s = search.trim().toLowerCase();
    return rows.filter((r) => {
      const blob = JSON.stringify({
        t: r.event_type, id: r.event_id, err: r.error_message, p: r.payload,
      }).toLowerCase();
      return blob.includes(s);
    });
  }, [rows, search]);

  const fmt = (s: string | null) => (s ? new Date(s).toLocaleString("ar-EG") : "—");

  const exportCsv = () => {
    const headers = ["created_at","event_type","environment","status","event_id","occurred_at","processed_at","error_message","subscription_id","customer_id","order_id","user_id"];
    const escape = (v: any) => {
      if (v === null || v === undefined) return "";
      const s = String(v).replace(/"/g, '""');
      return `"${s}"`;
    };
    const lines = [headers.join(",")];
    for (const r of filtered) {
      const d = r.payload?.data ?? {};
      lines.push([
        r.created_at, r.event_type, r.environment, r.status, r.event_id ?? "",
        r.occurred_at ?? "", r.processed_at ?? "", r.error_message ?? "",
        d?.id ?? "", d?.customerId ?? "", d?.customData?.orderId ?? "", d?.customData?.userId ?? "",
      ].map(escape).join(","));
    }
    const csv = "\uFEFF" + lines.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `paddle-webhooks-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const retry = async (id: string) => {
    setRetrying(id);
    try {
      const { data, error } = await supabase.functions.invoke("retry-paddle-webhook", {
        body: { event_row_id: id },
      });
      if (error) throw error;
      toast.success("تمت إعادة المعالجة بنجاح");
      load();
    } catch (e: any) {
      toast.error(e?.message || "فشل إعادة المعالجة");
    } finally {
      setRetrying(null);
    }
  };

  return (
    <AdminLayout
      title="سجل أحداث Paddle Webhook"
      description="آخر 500 حدث استقبلته المنصة من Paddle، مع فلترة وبحث وتصدير CSV وإعادة محاولة للأحداث الفاشلة."
      actions={
        <div className="flex gap-2">
          <Button onClick={exportCsv} variant="outline" size="sm" disabled={!filtered.length}>
            <Download className="h-4 w-4" /> تصدير CSV
          </Button>
          <Button onClick={load} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> تحديث
          </Button>
        </div>
      }
    >
      <div className="space-y-3 mb-4">
        <div className="flex gap-2 flex-wrap">
          {(["all", "processed", "failed"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition ${
                filter === f
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border hover:bg-muted"
              }`}
            >
              {f === "all" ? "الكل" : f === "processed" ? "ناجح" : "فشل"}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <div className="relative md:col-span-2">
            <Search className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث: نوع الحدث، event_id، subscription_id، email، orderId…"
              className="pe-10"
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">من تاريخ</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">إلى تاريخ</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          عرض {filtered.length} من {rows.length} حدث
        </div>
      </div>

      <Card className="divide-y divide-border">
        {filtered.length === 0 && !loading && (
          <div className="p-8 text-center text-sm text-muted-foreground">
            لا توجد أحداث مطابقة.
          </div>
        )}
        {filtered.map((r) => {
          const d = r.payload?.data ?? {};
          const subId = d?.id;
          const orderId = d?.customData?.orderId;
          return (
            <div key={r.id}>
              <div className="w-full flex items-center gap-3 p-4">
                <button
                  onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                  className="flex items-center gap-3 flex-1 min-w-0 text-start hover:opacity-80 transition"
                >
                  {expanded === r.id ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                  {r.status === "processed" ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-destructive shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-bold">{r.event_type}</span>
                      <Badge variant={r.environment === "live" ? "default" : "outline"} className="text-xs">
                        {r.environment}
                      </Badge>
                      <Badge variant={r.status === "processed" ? "secondary" : "destructive"} className="text-xs">
                        {r.status}
                      </Badge>
                      {subId && <span className="text-xs font-mono text-muted-foreground truncate">sub: {subId}</span>}
                      {orderId && <span className="text-xs font-mono text-muted-foreground truncate">order: {orderId.slice(0, 8)}…</span>}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {fmt(r.created_at)}
                      {r.event_id && <span className="font-mono ms-2">· {r.event_id}</span>}
                    </div>
                    {r.error_message && (
                      <div className="text-xs text-destructive mt-1 truncate">{r.error_message}</div>
                    )}
                  </div>
                </button>
                {r.status === "failed" && (
                  <Button
                    onClick={() => retry(r.id)}
                    disabled={retrying === r.id}
                    size="sm"
                    variant="outline"
                  >
                    <RotateCw className={`h-3.5 w-3.5 ${retrying === r.id ? "animate-spin" : ""}`} />
                    {retrying === r.id ? "جاري…" : "إعادة محاولة"}
                  </Button>
                )}
              </div>
              {expanded === r.id && (
                <div className="px-4 pb-4 space-y-2">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div><span className="text-muted-foreground">حدث في Paddle: </span>{fmt(r.occurred_at)}</div>
                    <div><span className="text-muted-foreground">تمت المعالجة: </span>{fmt(r.processed_at)}</div>
                  </div>
                  <pre className="text-xs bg-muted/40 rounded-lg p-3 overflow-x-auto max-h-96" dir="ltr">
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
