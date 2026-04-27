import { ReactNode, useEffect, useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";
import { useI18n } from "@/lib/i18n";
import { Moon, Sun, LogOut, Globe, Sparkles, Briefcase, ListTodo, User } from "lucide-react";

type Variant = "team" | "client";

interface AppShellProps {
  children: ReactNode;
  variant: Variant;
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function AppShell({ children, variant, title, description, actions }: AppShellProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggle } = useTheme();
  const { t, lang, setLang } = useI18n();
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        const here = window.location.pathname + window.location.search;
        navigate(`/auth?returnTo=${encodeURIComponent(here)}`, { replace: true });
        return;
      }
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", sess.session.user.id);

      const userRoles = (roles ?? []).map((r) => r.role);

      if (variant === "team") {
        // team page: check team membership OR admin
        const { count } = await supabase
          .from("team_members")
          .select("*", { count: "exact", head: true })
          .eq("user_id", sess.session.user.id);
        setAllowed((count ?? 0) > 0 || userRoles.includes("admin"));
      } else {
        // client page: any signed-in user is fine
        setAllowed(true);
      }
      setChecking(false);
    };
    init();
  }, [navigate, variant]);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth", { replace: true });
  };

  if (checking) {
    return <div className="min-h-screen grid place-items-center text-muted-foreground">{t("common.loading")}</div>;
  }

  if (!allowed) {
    return (
      <div className="min-h-screen grid place-items-center px-4">
        <div className="rounded-2xl bg-card border border-border p-8 text-center max-w-md">
          <h2 className="text-xl font-bold mb-2">{t("team.notMember")}</h2>
          <p className="text-sm text-muted-foreground mb-6">{t("team.notMemberBody")}</p>
          <Button onClick={signOut} variant="outline">
            <LogOut className="h-4 w-4" /> {t("admin.signOut")}
          </Button>
        </div>
      </div>
    );
  }

  const navItems =
    variant === "team"
      ? [
          { to: "/team", label: t("team.nav.dashboard"), icon: ListTodo, end: true },
          { to: "/team/projects", label: t("team.nav.projects"), icon: Briefcase },
        ]
      : [{ to: "/client", label: t("client.nav.dashboard"), icon: User, end: true }];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="h-14 border-b border-border bg-card/50 backdrop-blur-md sticky top-0 z-10">
        <div className="container h-full flex items-center gap-2">
          <Link to={variant === "team" ? "/team" : "/client"} className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-extrabold tracking-[0.2em] text-sm hidden sm:inline">{t("brand.name")}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-semibold">
              {variant === "team" ? t("team.badge") : t("client.badge")}
            </span>
          </Link>

          <nav className="flex items-center gap-1 ms-4">
            {navItems.map((item) => {
              const active = item.end ? location.pathname === item.to : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    active ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  <item.icon className="h-4 w-4 inline me-1.5" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex-1" />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLang(lang === "en" ? "ar" : "en")}
            className="rounded-full px-2"
          >
            <Globe className="h-4 w-4" />
            <span className="ms-1 text-xs font-semibold">{lang === "en" ? "AR" : "EN"}</span>
          </Button>
          <Button variant="ghost" size="icon" onClick={toggle}>
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={signOut}>
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <div className="container py-6 sm:py-8">
          <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">{title}</h1>
              {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
            </div>
            {actions}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
