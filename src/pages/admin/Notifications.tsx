import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCheck, Trash2, UserPlus, CreditCard } from "lucide-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";

interface Notification {
  id: string; type: "new_lead" | "new_payment" | "system";
  title: string; body: string | null; link: string | null;
  read: boolean; created_at: string;
}

export default function AdminNotifications() {
  const { t, lang } = useI18n();
  const locale = lang === "ar" ? "ar-EG" : undefined;
  const [items, setItems] = useState<Notification[]>([]);

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .is("target_user_id", null)
      .order("created_at", { ascending: false })
      .limit(100);
    setItems((data ?? []) as Notification[]);
  };

  // Realtime
  useEffect(() => {
    const channel = supabase
      .channel("admin-notif-page")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const markAllRead = async () => {
    const { error } = await supabase.from("notifications").update({ read: true }).eq("read", false);
    if (error) return toast.error(error.message);
    setItems((p) => p.map((n) => ({ ...n, read: true })));
    toast.success(t("admin.notif.allRead"));
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("notifications").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setItems((p) => p.filter((n) => n.id !== id));
  };

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    setItems((p) => p.map((n) => n.id === id ? { ...n, read: true } : n));
  };

  const icon = (type: Notification["type"]) =>
    type === "new_lead" ? UserPlus : type === "new_payment" ? CreditCard : Bell;

  const unreadCount = items.filter((n) => !n.read).length;

  return (
    <AdminLayout
      title={t("admin.notif.title")}
      description={t("admin.notif.unread").replace("{n}", String(unreadCount))}
      actions={<Button variant="outline" onClick={markAllRead}><CheckCheck className="h-4 w-4" /> {t("admin.notif.markAll")}</Button>}
    >
      <div className="rounded-2xl bg-card border border-border shadow-card divide-y divide-border">
        {items.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">
            <Bell className="h-10 w-10 mx-auto mb-3 opacity-60" />
            <p>{t("admin.notif.empty")}</p>
          </div>
        ) : items.map((n) => {
          const Icon = icon(n.type);
          return (
            <div key={n.id} className={`p-4 flex gap-4 items-start ${!n.read ? "bg-primary/5" : ""}`}>
              <div className={`grid h-10 w-10 place-items-center rounded-lg ${n.type === "new_payment" ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-primary/10 text-primary"}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium">{n.title}</p>
                  {!n.read && <Badge variant="default" className="text-[10px] h-4 px-1.5">{t("admin.notif.new")}</Badge>}
                </div>
                {n.body && <p className="text-sm text-muted-foreground">{n.body}</p>}
                <p className="text-xs text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString(locale)}</p>
              </div>
              <div className="flex gap-1">
                {n.link && (
                  <Link to={n.link}>
                    <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>{t("admin.view")}</Button>
                  </Link>
                )}
                {!n.read && <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>{t("admin.notif.markRead")}</Button>}
                <Button variant="ghost" size="sm" onClick={() => remove(n.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          );
        })}
      </div>
    </AdminLayout>
  );
}
