import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Bell, CheckCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

interface Notif {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  created_at: string;
}

export function ClientNotifications() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [items, setItems] = useState<Notif[]>([]);

  const load = async () => {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess.session) return;
    const email = sess.session.user.email ?? "";
    const uid = sess.session.user.id;
    const { data } = await supabase
      .from("notifications")
      .select("id,title,body,link,read,created_at")
      .or(`target_user_id.eq.${uid},target_email.eq.${email}`)
      .order("created_at", { ascending: false })
      .limit(20);
    setItems((data ?? []) as Notif[]);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("client-notif")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const markAllRead = async () => {
    const ids = items.filter((i) => !i.read).map((i) => i.id);
    if (ids.length === 0) return;
    await supabase.from("notifications").update({ read: true }).in("id", ids);
    setItems((p) => p.map((i) => ({ ...i, read: true })));
  };

  if (items.length === 0) return null;
  const unread = items.filter((i) => !i.read).length;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          <h3 className="font-bold text-lg">{ar ? "الإشعارات" : "Notifications"}</h3>
          {unread > 0 && <Badge variant="destructive" className="text-[10px]">{unread}</Badge>}
        </div>
        {unread > 0 && (
          <Button variant="ghost" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" /> {ar ? "تعليم الكل كمقروء" : "Mark all read"}
          </Button>
        )}
      </div>
      <div className="space-y-2 max-h-96 overflow-y-auto">
        {items.map((n) => (
          <div key={n.id} className={`p-3 rounded-lg border ${n.read ? "bg-background border-border" : "bg-primary/5 border-primary/20"}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-sm">{n.title}</div>
                {n.body && <div className="text-xs text-muted-foreground mt-0.5">{n.body}</div>}
              </div>
              <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                {new Date(n.created_at).toLocaleDateString(ar ? "ar-EG" : undefined)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
