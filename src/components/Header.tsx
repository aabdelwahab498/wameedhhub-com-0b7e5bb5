import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { Moon, Sun, Globe, Menu, LayoutDashboard, LogIn, UserPlus, LogOut, Facebook, Instagram, Youtube } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session } from "@supabase/supabase-js";
import { getDefaultAppRoute } from "@/lib/user-access";
import wameedhFlame from "@/assets/wameedh-flame.png";

export const Header = () => {
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const [session, setSession] = useState<Session | null>(null);
  const [dashboardRoute, setDashboardRoute] = useState<"/admin" | "/team" | "/client">("/client");
  const [open, setOpen] = useState(false);
  const [social, setSocial] = useState<{ facebook: string; instagram: string; linkedin: string }>({
    facebook: "#", instagram: "#", linkedin: "#",
  });

  useEffect(() => {
    supabase
      .from("app_settings")
      .select("facebook_page_url, instagram_page_url, linkedin_page_url")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setSocial({
          facebook: data.facebook_page_url || "#",
          instagram: data.instagram_page_url || "#",
          linkedin: data.linkedin_page_url || "#",
        });
      });
  }, []);

  useEffect(() => {
    const syncSession = async (nextSession: Session | null) => {
      setSession(nextSession);

      if (!nextSession) {
        setDashboardRoute("/client");
        return;
      }

      try {
        const nextRoute = await getDefaultAppRoute(nextSession.user.id);
        setDashboardRoute(nextRoute);
      } catch {
        setDashboardRoute("/client");
      }
    };

    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      void syncSession(s);
    });

    supabase.auth.getSession().then(({ data }) => {
      void syncSession(data.session);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setOpen(false);
  };

  const navLinks = (
    <>
      <a href="/#home" onClick={() => setOpen(false)} className="hover:text-foreground transition-colors">{t("nav.home")}</a>
      <a href="/#request" onClick={() => setOpen(false)} className="hover:text-foreground transition-colors">{t("nav.services")}</a>
      <Link to="/courses" onClick={() => setOpen(false)} className="hover:text-foreground transition-colors">{t("nav.courses")}</Link>
      <a href="/#about" onClick={() => setOpen(false)} className="hover:text-foreground transition-colors">{t("nav.about")}</a>
      <a href="/#contact" onClick={() => setOpen(false)} className="hover:text-foreground transition-colors">{t("nav.contact")}</a>
    </>
  );

  return (
    <header className="sticky top-0 z-50 w-full bg-background/80 backdrop-blur-xl">
      <div className="container flex min-h-16 lg:min-h-24 items-center justify-between gap-2 sm:gap-4 py-2 sm:py-3">
        <div className="flex flex-col items-start gap-2 min-w-0 flex-shrink">
          <Link to="/" className="flex items-center gap-1 min-w-0">
            <img
              src={wameedhFlame}
              alt="WAMEEDH logo"
              width={56}
              height={56}
              className="h-10 lg:h-14 w-auto object-contain shrink-0"
            />
            <span className="font-extrabold text-xs sm:text-sm lg:text-base tracking-[0.15em] lg:tracking-[0.2em] text-foreground/80 truncate">
              {t("brand.name")}
            </span>
          </Link>
          <div className="hidden lg:flex items-center gap-3 text-foreground/60 ps-1">
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:text-foreground transition-colors"><Facebook className="h-4 w-4" /></a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-foreground transition-colors"><Instagram className="h-4 w-4" /></a>
            <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="X" className="hover:text-foreground transition-colors">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
            </a>
            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="hover:text-foreground transition-colors"><Youtube className="h-4 w-4" /></a>
            <a href="https://snapchat.com" target="_blank" rel="noopener noreferrer" aria-label="Snapchat" className="hover:text-foreground transition-colors">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M12.166 2c.51 0 2.747.143 3.838 2.59.367.823.276 2.222.203 3.346l-.004.07c-.01.146-.02.286-.027.422.064.038.187.082.408.063.327-.03.71-.137 1.135-.317.135-.054.281-.083.43-.083.166 0 .333.033.482.094l.014.006c.398.146.665.434.671.726.008.371-.328.696-1.001.962-.083.033-.187.067-.297.103-.398.13-1 .328-1.16.71-.083.198-.05.456.105.768l.007.013c.05.107 1.245 2.633 3.745 3.05.196.033.337.21.323.408a.628.628 0 0 1-.038.18c-.207.488-1.116.846-2.78 1.094-.054.075-.11.353-.146.516-.034.157-.07.32-.123.49-.063.211-.214.314-.477.314h-.024c-.117 0-.286-.022-.5-.064-.42-.084-.91-.124-1.5-.124-.32 0-.654.014-.99.04-.654.054-1.222.46-1.873.93-.94.674-2.01 1.44-3.65 1.44-.07 0-.137-.003-.207-.008h-.114c-1.64 0-2.71-.766-3.65-1.44-.65-.47-1.214-.876-1.872-.93-.337-.026-.67-.04-.99-.04-.65 0-1.12.057-1.5.137-.197.04-.367.063-.51.063-.346 0-.477-.207-.527-.327-.054-.16-.09-.32-.123-.483-.037-.166-.094-.443-.146-.516-1.667-.252-2.575-.61-2.78-1.094a.585.585 0 0 1-.038-.183.355.355 0 0 1 .323-.408C5.27 14.57 6.466 12.04 6.512 11.93l.007-.014c.16-.31.193-.567.114-.764-.16-.382-.762-.58-1.16-.71-.11-.037-.21-.067-.297-.104-.86-.34-1.04-.71-1.005-.985.04-.296.342-.534.706-.667a.812.812 0 0 1 .482-.094c.149 0 .295.029.43.083.425.18.808.287 1.135.317.221.02.344-.025.408-.063a26.5 26.5 0 0 0-.027-.422l-.004-.07c-.073-1.124-.164-2.523.203-3.346 1.09-2.447 3.328-2.59 3.838-2.59h.234z"/>
              </svg>
            </a>
          </div>
        </div>

        <nav className="hidden lg:flex items-center gap-6 xl:gap-10 text-sm font-medium text-muted-foreground">
          {navLinks}
        </nav>

        <div className="flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLang(lang === "en" ? "ar" : "en")}
            aria-label="Toggle language"
            className="rounded-full h-9 w-9 sm:h-10 sm:w-10"
          >
            <Globe className="h-4 w-4" />
            <span className="ms-1 text-[10px] sm:text-xs font-semibold">{lang === "en" ? "AR" : "EN"}</span>
          </Button>
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme" className="rounded-full h-9 w-9 sm:h-10 sm:w-10">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          {session ? (
            <>
              <Link to={dashboardRoute}>
                <Button variant="hero" size="sm">
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden sm:inline ms-1">{t("nav.dashboard")}</span>
                </Button>
              </Link>
              <Link to="/auth?mode=signin&switch=1">
                <Button variant="ghost" size="sm">
                  <LogIn className="h-4 w-4 sm:hidden" />
                  <span className="hidden sm:inline">{t("auth.signIn")}</span>
                </Button>
              </Link>
              <Button variant="ghost" size="icon" onClick={handleSignOut} aria-label={t("admin.signOut")} className="hidden sm:inline-flex">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/auth?mode=signin">
                <Button variant="ghost" size="sm">
                  <LogIn className="h-4 w-4 sm:hidden" />
                  <span className="hidden sm:inline">{t("auth.signIn")}</span>
                </Button>
              </Link>
              <Link to="/auth?mode=signup">
                <Button variant="hero" size="sm">
                  <UserPlus className="h-4 w-4 sm:hidden" />
                  <span className="hidden sm:inline">{t("auth.signUp")}</span>
                </Button>
              </Link>
            </>
          )}
          <Button variant="ghost" size="icon" className="lg:hidden rounded-full" onClick={() => setOpen(!open)} aria-label="Menu">
            <Menu className="h-5 w-5" />
          </Button>
        </div>
        </div>
      </div>
      {open && (
        <nav className="lg:hidden border-t border-border bg-background animate-in slide-in-from-top-2">

          <div className="container py-4 flex flex-col gap-1 text-sm font-medium">
            <div className="flex flex-col gap-1 mb-2">
              <a href="/#home" onClick={() => setOpen(false)} className="px-2 py-3 rounded-lg hover:bg-muted active:bg-muted/70 transition-colors text-foreground/80 hover:text-foreground">{t("nav.home")}</a>
              <a href="/#request" onClick={() => setOpen(false)} className="px-2 py-3 rounded-lg hover:bg-muted active:bg-muted/70 transition-colors text-foreground/80 hover:text-foreground">{t("nav.services")}</a>
              <Link to="/courses" onClick={() => setOpen(false)} className="px-2 py-3 rounded-lg hover:bg-muted active:bg-muted/70 transition-colors text-foreground/80 hover:text-foreground">{t("nav.courses")}</Link>
              <a href="/#about" onClick={() => setOpen(false)} className="px-2 py-3 rounded-lg hover:bg-muted active:bg-muted/70 transition-colors text-foreground/80 hover:text-foreground">{t("nav.about")}</a>
              <a href="/#contact" onClick={() => setOpen(false)} className="px-2 py-3 rounded-lg hover:bg-muted active:bg-muted/70 transition-colors text-foreground/80 hover:text-foreground">{t("nav.contact")}</a>
            </div>
            <div className="border-t border-border pt-3 flex flex-col gap-2">
              {session ? (
                <>
                  <Link to={dashboardRoute} onClick={() => setOpen(false)}>
                    <Button variant="hero" size="lg" className="w-full justify-center">
                      <LayoutDashboard className="h-4 w-4" /> {t("nav.dashboard")}
                    </Button>
                  </Link>
                  <button onClick={handleSignOut} className="px-2 py-3 text-start rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2">
                    <LogOut className="h-4 w-4" /> {t("admin.signOut")}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/auth?mode=signin" onClick={() => setOpen(false)}>
                    <Button variant="outline" size="lg" className="w-full justify-center">
                      <LogIn className="h-4 w-4" /> {t("auth.signIn")}
                    </Button>
                  </Link>
                  <Link to="/auth?mode=signup" onClick={() => setOpen(false)}>
                    <Button variant="hero" size="lg" className="w-full justify-center">
                      <UserPlus className="h-4 w-4" /> {t("auth.signUp")}
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
};
