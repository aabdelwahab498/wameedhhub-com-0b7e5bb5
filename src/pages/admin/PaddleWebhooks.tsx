import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RefreshCw, ChevronDown, ChevronRight, CheckCircle2, XCircle } from "lucide-react";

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

  const load = async () => {
    setLoading(true);
    let q = supabase
      .from("paddle_webhook_events" as any)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (filter !== "all") q = q.eq("status", filter);
    const { data } = await q;
    setRows((data as any[] as WebhookEvent[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const fmt = (s: string | null) => (s ? new Date(s).toLocaleString("ar-EG") : "—");

  return (
    <AdminLayout
      title="سجل أحداث Paddle Webhook"
      description="آخر 200 حدث استقبلته المنصة من Paddle، مع حالة المعالجة وأي أخطاء."
      actions={
        <Button onClick={load} variant="outline" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          تحديث
        </Button>
      }
    >
      <div className="flex gap-2 mb-4">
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
            {f === "all" ? "الكل" : f === "processed" ? "تم المعالجة" : "فشل"}
          </button>
        ))}
      </div>

      <Card className="divide-y divide-border">
        {rows.length === 0 && !loading && (
          <div className="p-8 text-center text-sm text-muted-foreground">
            لا توجد أحداث بعد. عند وصول أي webhook من Paddle سيظهر هنا.
          </div>
        )}
        {rows.map((r) => (
          <div key={r.id}>
            <button
              onClick={() => setExpanded(expanded === r.id ? null : r.id)}
              className="w-full flex items-center gap-3 p-4 text-start hover:bg-muted/40 transition"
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
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {fmt(r.created_at)}
                  {r.event_id && <span className="font-mono ml-2">· {r.event_id}</span>}
                </div>
                {r.error_message && (
                  <div className="text-xs text-destructive mt-1 truncate">{r.error_message}</div>
                )}
              </div>
            </button>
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
        ))}
      </Card>
    </AdminLayout>
  );
}
