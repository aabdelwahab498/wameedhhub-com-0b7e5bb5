import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCheck, Trash2, AlertTriangle, AlertCircle, Info, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

interface AlertRow {
  id: string;
  type: string;
  severity: string;
  title: string;
  message: string | null;
  metadata: Record<string, unknown> | null;
  read: boolean;
  created_at: string;
}

export default function AdminSystemAlerts() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [items, setItems] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("admin_notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) toast.error(error.message);
    setItems((data ?? []) as AlertRow[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const ch = supabase
      .channel("admin_notifications_rt")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "admin_notifications" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const markAllRead = async () => {
    const ids = items.filter((i) => !i.read).map((i) => i.id);
    if (!ids.length) return;
    await supabase.from("admin_notifications").update({ read: true }).in("id", ids);
    load();
  };

  const remove = async (id: string) => {
    await supabase.from("admin_notifications").delete().eq("id", id);
    load();
  };

  const sevIcon = (s: string) =>
    s === "error" ? <AlertCircle className="h-4 w-4 text-destructive" /> :
    s === "warning" ? <AlertTriangle className="h-4 w-4 text-amber-500" /> :
    <Info className="h-4 w-4 text-blue-500" />;

  const unread = items.filter((i) => !i.read).length;

  return (
    <AdminLayout
      title={ar ? "تنبيهات النظام" : "System Alerts"}
      description={ar ? "أخطاء معالجة Paddle Webhook وفشل إرسال التذكيرات" : "Webhook & reminder failures"}
      actions={
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={markAllRead} disabled={!unread}>
            <CheckCheck className="h-4 w-4" />
            {ar ? "تحديد الكل كمقروء" : "Mark all read"}
          </Button>
        </div>
      }
    >
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-4 text-sm">
          <Bell className="h-4 w-4" />
          <span>{ar ? `غير مقروءة: ${unread}` : `Unread: ${unread}`}</span>
          <span className="text-muted-foreground">— {items.length} {ar ? "إجمالي" : "total"}</span>
        </div>
        {loading ? (
          <div className="text-sm text-muted-foreground py-8 text-center">{ar ? "جاري التحميل…" : "Loading…"}</div>
        ) : items.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">{ar ? "لا توجد تنبيهات" : "No alerts"}</div>
        ) : (
          <div className="space-y-2">
            {items.map((it) => (
              <div
                key={it.id}
                className={`rounded-lg border p-3 ${it.read ? "bg-card" : "bg-accent/30 border-primary/40"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {sevIcon(it.severity)}
                      <span className="font-semibold text-sm">{it.title}</span>
                      <Badge variant="outline" className="text-[10px]">{it.type}</Badge>
                      {!it.read && <Badge className="text-[10px]">{ar ? "جديد" : "new"}</Badge>}
                    </div>
                    {it.message && <div className="text-xs text-muted-foreground mt-1 break-words">{it.message}</div>}
                    <div className="text-[10px] text-muted-foreground mt-1">
                      {new Date(it.created_at).toLocaleString(ar ? "ar-EG" : undefined)}
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => remove(it.id)} title={ar ? "حذف" : "Delete"}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </AdminLayout>
  );
}
