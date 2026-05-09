import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bell, CheckCheck, Trash2, AlertTriangle, AlertCircle, Info, RefreshCw, Search } from "lucide-react";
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
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState<string>("all");
  const [type, setType] = useState<string>("all");
  const [readFilter, setReadFilter] = useState<string>("all");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("admin_notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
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

  const typeOptions = useMemo(
    () => Array.from(new Set(items.map((i) => i.type))).sort(),
    [items],
  );

  const filtered = items.filter((it) => {
    if (severity !== "all" && it.severity !== severity) return false;
    if (type !== "all" && it.type !== type) return false;
    if (readFilter === "unread" && it.read) return false;
    if (readFilter === "read" && !it.read) return false;
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      const blob = `${it.title} ${it.message ?? ""} ${JSON.stringify(it.metadata ?? {})}`.toLowerCase();
      if (!blob.includes(s)) return false;
    }
    return true;
  });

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
        <div className="flex items-center gap-2 mb-3 text-sm flex-wrap">
          <Bell className="h-4 w-4" />
          <span>{ar ? `غير مقروءة: ${unread}` : `Unread: ${unread}`}</span>
          <span className="text-muted-foreground">— {filtered.length} / {items.length}</span>
        </div>

        <div className="flex gap-2 flex-wrap mb-4">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={ar ? "بحث في العنوان / الرسالة…" : "Search title / message…"}
              className="pe-10"
            />
          </div>
          <Select value={severity} onValueChange={setSeverity}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{ar ? "كل الخطورات" : "All severity"}</SelectItem>
              <SelectItem value="error">{ar ? "خطأ" : "Error"}</SelectItem>
              <SelectItem value="warning">{ar ? "تحذير" : "Warning"}</SelectItem>
              <SelectItem value="info">{ar ? "معلومات" : "Info"}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{ar ? "كل الأنواع" : "All types"}</SelectItem>
              {typeOptions.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={readFilter} onValueChange={setReadFilter}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{ar ? "الكل" : "All"}</SelectItem>
              <SelectItem value="unread">{ar ? "غير مقروء" : "Unread"}</SelectItem>
              <SelectItem value="read">{ar ? "مقروء" : "Read"}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="text-sm text-muted-foreground py-8 text-center">{ar ? "جاري التحميل…" : "Loading…"}</div>
        ) : filtered.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">{ar ? "لا توجد تنبيهات" : "No alerts"}</div>
        ) : (
          <div className="space-y-2">
            {filtered.map((it) => (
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
