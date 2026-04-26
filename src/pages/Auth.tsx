import { useEffect, useRef, useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { ArrowLeft, LogOut } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { getDefaultAppRoute } from "@/lib/user-access";

const schema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(6).max(128),
});

const Auth = () => {
  const { t, dir, lang } = useI18n();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const switchAccount = searchParams.get("switch") === "1";
  const [mode, setMode] = useState<"signin" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  const [dashboardRoute, setDashboardRoute] = useState<"/admin" | "/team" | "/client">("/client");
  const switchHandledRef = useRef(false);

  useEffect(() => {
    setMode(searchParams.get("mode") === "signup" ? "signup" : "signin");

    if (switchAccount) {
      switchHandledRef.current = false;
    }
  }, [searchParams, switchAccount]);

  useEffect(() => {
    const clearSwitchParam = () => {
      if (!switchAccount) return;

      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("switch");
      setSearchParams(nextParams, { replace: true });
    };

    const syncSession = async (session: Session | null) => {
      if (session && switchAccount && !switchHandledRef.current) {
        switchHandledRef.current = true;
        await supabase.auth.signOut();
        setCurrentSession(null);
        setDashboardRoute("/client");
        clearSwitchParam();
        return;
      }

      setCurrentSession(session);

      if (!session) {
        setDashboardRoute("/client");
        if (switchAccount) {
          clearSwitchParam();
        }
        return;
      }

      try {
        const nextRoute = await getDefaultAppRoute(session.user.id);
        setDashboardRoute(nextRoute);

        if (!switchAccount && !searchParams.get("mode")) {
          navigate(nextRoute, { replace: true });
        }
      } catch {
        setDashboardRoute("/client");

        if (!switchAccount && !searchParams.get("mode")) {
          navigate("/client", { replace: true });
        }
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      void syncSession(data.session);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      void syncSession(s);
    });

    return () => sub.subscription.unsubscribe();
  }, [navigate, searchParams, setSearchParams, switchAccount]);

  const handleSignOutCurrent = async () => {
    await supabase.auth.signOut();
    setCurrentSession(null);
    toast.success(lang === "ar" ? "تم تسجيل الخروج من الحساب الحالي" : "Signed out from current account");
  };


  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error("Please enter a valid email and a password (6+ chars).");
      return;
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success(lang === "ar" ? "تم إنشاء الحساب، افحص بريدك لتأكيده ثم سجّل الدخول." : "Account created. Check your email to confirm it, then sign in.");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const nextRoute = await getDefaultAppRoute(data.user.id);
        toast.success(lang === "ar" ? "تم تسجيل الدخول بنجاح" : "Signed in successfully");
        navigate(nextRoute, { replace: true });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Auth error";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center px-4 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-primary/20 blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-secondary/20 blur-[120px]" />
      </div>
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className={`h-4 w-4 ${dir === "rtl" ? "rotate-180" : ""}`} />
          Back
        </Link>
        <div className="rounded-3xl bg-card border border-border shadow-card p-8">
          <div className="mb-6">
            <span className="font-extrabold tracking-[0.2em] text-foreground/80">{t("brand.name")}</span>
          </div>
          <h1 className="text-2xl font-bold mb-1">
            {mode === "signin" ? t("auth.signIn") : t("auth.signUp")}
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            {mode === "signin" ? "Welcome back." : "Start building funnels in minutes."}
          </p>

          {currentSession && (
            <div className="mb-5 rounded-xl border border-border bg-muted/40 p-4 text-sm space-y-3">
              <div>
                <p className="font-semibold text-foreground">
                  {lang === "ar" ? "أنت مسجّل دخول بالفعل" : "You're already signed in"}
                </p>
                <p className="text-xs text-muted-foreground mt-1 break-all">
                  {currentSession.user.email}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  variant="hero"
                  size="sm"
                  className="flex-1"
                  onClick={() => navigate(dashboardRoute)}
                >
                  {lang === "ar" ? "الذهاب للداشبورد" : "Go to Dashboard"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={handleSignOutCurrent}
                >
                  <LogOut className="h-4 w-4" />
                  {lang === "ar" ? "تسجيل دخول بحساب آخر" : "Sign in with another account"}
                </Button>
              </div>
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t("auth.email")}</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t("auth.password")}</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
            </div>
            <Button type="submit" variant="hero" size="lg" className="w-full" disabled={loading}>
              {loading ? "…" : mode === "signin" ? t("auth.signInBtn") : t("auth.signUpBtn")}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="mt-5 w-full text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            {mode === "signin" ? t("auth.toggle.toSignUp") : t("auth.toggle.toSignIn")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Auth;
