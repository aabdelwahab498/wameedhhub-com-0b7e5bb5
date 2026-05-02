import { ReactNode, useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import { useI18n } from "@/lib/i18n";
import { Moon, Sun, LogOut, Bell, ShieldAlert, Globe } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import wameedhFlame from "@/assets/wameedh-flame.png";

interface AdminLayoutProps {
  children: ReactNode;
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function AdminLayout({ children, title, description, actions }: AdminLayoutProps) {
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const { t, lang, setLang } = useI18n();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        const here = window.location.pathname + window.location.search;
        navigate(`/auth?returnTo=${encodeURIComponent(here)}`, { replace: true });
        return;
      }
      const uid = sess.session.user.id;
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", uid);
      const admin = roles?.some((r) => r.role === "admin") ?? false;
      let teamMember = roles?.some((r) => r.role === "team_member") ?? false;
      if (!admin && !teamMember) {
        const { count } = await supabase
          .from("team_members")
          .select("*", { count: "exact", head: true })
          .eq("user_id", uid);
        teamMember = (count ?? 0) > 0;
      }
      if (!mounted) return;
      setIsAdmin(admin);
      setAllowed(admin || teamMember);
      setChecking(false);

      if (admin) {
        const refreshUnread = async () => {
          const { count } = await supabase
            .from("notifications")
            .select("*", { count: "exact", head: true })
            .eq("read", false)
            .is("target_user_id", null);
          if (mounted) setUnread(count ?? 0);
        };
        await refreshUnread();

        // Realtime updates
        const channel = supabase
          .channel("admin-notifications")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "notifications" },
            () => refreshUnread(),
          )
          .subscribe();

        return () => {
          supabase.removeChannel(channel);
        };
      }
    };
    const cleanup = init();
    return () => {
      mounted = false;
      cleanup.then((fn) => fn?.());
    };
  }, [navigate]);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth", { replace: true });
  };

  if (checking) {
    return <div className="min-h-screen grid place-items-center text-muted-foreground">{t("admin.loading")}</div>;
  }

  if (!allowed) {
    return (
      <div className="min-h-screen grid place-items-center px-4">
        <div className="rounded-2xl bg-card border border-border p-8 text-center max-w-md">
          <ShieldAlert className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-bold mb-2">{t("admin.accessRequired")}</h2>
          <p className="text-sm text-muted-foreground mb-6">{t("admin.accessRequiredBody")}</p>
          <Button onClick={signOut} variant="outline">
            <LogOut className="h-4 w-4" /> {t("admin.signOut")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="relative min-h-screen flex w-full bg-background overflow-hidden">
        {/* Page-wide watermark */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
        >
          <div className="relative flex items-center justify-center w-full h-full">
            <div className="absolute h-[28rem] w-[28rem] sm:h-[40rem] sm:w-[40rem] lg:h-[56rem] lg:w-[56rem] rounded-full bg-secondary/20 blur-3xl" />
            <img
              src={wameedhFlame}
              alt=""
              className="w-44 sm:w-56 lg:w-72 max-w-none select-none opacity-20 sm:opacity-25 dark:opacity-35 scale-[2]"
              style={{ filter: "drop-shadow(0 0 32px hsl(var(--primary) / 0.28))" }}
            />
          </div>
        </div>
        <AdminSidebar isAdmin={isAdmin} />
        <div className="relative z-10 flex-1 flex flex-col min-w-0">
          <header className="h-14 border-b border-border bg-card/50 backdrop-blur-md flex items-center px-3 sm:px-4 gap-1 sm:gap-2 sticky top-0 z-10">
            <SidebarTrigger />
            <div className="flex-1" />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLang(lang === "en" ? "ar" : "en")}
              aria-label="Toggle language"
              className="rounded-full px-2"
            >
              <Globe className="h-4 w-4" />
              <span className="ms-1 text-xs font-semibold">{lang === "en" ? "AR" : "EN"}</span>
            </Button>
            {isAdmin && (
              <Link to="/admin/notifications" className="relative">
                <Button variant="ghost" size="icon" aria-label={t("admin.notifications")}>
                  <Bell className="h-4 w-4" />
                  {unread > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 min-w-5 px-1 text-[10px]" variant="destructive">
                      {unread}
                    </Badge>
                  )}
                </Button>
              </Link>
            )}
            <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={signOut} aria-label={t("admin.signOut")} className="sm:hidden">
              <LogOut className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={signOut} className="hidden sm:inline-flex">
              <LogOut className="h-4 w-4" /> {t("admin.signOut")}
            </Button>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
            <div className="flex items-center justify-between flex-wrap gap-3 sm:gap-4 mb-5 sm:mb-6">
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold truncate">{title}</h1>
                {description && <p className="text-xs sm:text-sm text-muted-foreground mt-1">{description}</p>}
              </div>
              {actions}
            </div>
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
