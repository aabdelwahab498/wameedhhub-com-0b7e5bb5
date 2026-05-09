import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { getDefaultAppRoute } from "@/lib/user-access";

type State = "verifying" | "success" | "error";

const AuthConfirm = () => {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();
  const [state, setState] = useState<State>("verifying");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [redirectTarget, setRedirectTarget] = useState<string>("/auth?mode=signin");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // 1) PKCE code in query (?code=...)
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");
        const errorDesc = url.searchParams.get("error_description") || url.searchParams.get("error");

        if (errorDesc) {
          setErrorMsg(decodeURIComponent(errorDesc));
          setState("error");
          return;
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          // 2) Hash-based tokens (#access_token=...&type=signup)
          const hash = window.location.hash || "";
          if (hash.includes("error=") || hash.includes("error_code=")) {
            const params = new URLSearchParams(hash.replace(/^#/, ""));
            const msg = params.get("error_description") || params.get("error_code") || params.get("error") || "";
            setErrorMsg(decodeURIComponent(msg));
            setState("error");
            return;
          }
          // If session is already restored from hash, getSession returns it
        }

        const { data } = await supabase.auth.getSession();
        if (cancelled) return;

        if (data.session) {
          try {
            const route = await getDefaultAppRoute(data.session.user.id);
            setRedirectTarget(route);
          } catch {
            setRedirectTarget("/client");
          }
        }

        // Clean URL
        window.history.replaceState(null, "", "/auth/confirm");
        setState("success");
      } catch (err) {
        if (cancelled) return;
        setErrorMsg(err instanceof Error ? err.message : String(err));
        setState("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-redirect on success after 2s
  useEffect(() => {
    if (state !== "success") return;
    const timer = setTimeout(() => navigate(redirectTarget, { replace: true }), 2000);
    return () => clearTimeout(timer);
  }, [state, redirectTarget, navigate]);

  return (
    <div className="min-h-screen grid place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-lg">
        {state === "verifying" && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary mb-4" />
            <h1 className="text-xl font-bold mb-2">
              {ar ? "جاري التحقق من تفعيل البريد..." : "Verifying your email..."}
            </h1>
            <p className="text-sm text-muted-foreground">
              {ar ? "لحظة من فضلك" : "Just a moment"}
            </p>
          </>
        )}

        {state === "success" && (
          <>
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-bold mb-2">
              {ar ? "تم تفعيل حسابك بنجاح" : "Your account is activated"}
            </h1>
            <p className="text-sm text-muted-foreground mb-5">
              {ar
                ? "سنحوّلك تلقائيًا خلال ثوانٍ..."
                : "Redirecting you in a moment..."}
            </p>
            <Button className="w-full" onClick={() => navigate(redirectTarget, { replace: true })}>
              {ar ? "المتابعة الآن" : "Continue now"}
            </Button>
          </>
        )}

        {state === "error" && (
          <>
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-destructive/15 text-destructive">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-bold mb-2">
              {ar ? "تعذّر تفعيل البريد" : "Could not verify your email"}
            </h1>
            <p className="text-sm text-muted-foreground mb-5 break-words">
              {errorMsg ||
                (ar
                  ? "الرابط غير صالح أو منتهي الصلاحية. اطلب رابطًا جديدًا."
                  : "This link is invalid or expired. Please request a new one.")}
            </p>
            <Button className="w-full" onClick={() => navigate("/auth?mode=signin", { replace: true })}>
              {ar ? "العودة لتسجيل الدخول" : "Back to sign in"}
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthConfirm;
