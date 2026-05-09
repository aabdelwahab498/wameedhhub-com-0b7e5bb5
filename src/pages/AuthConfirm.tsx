import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CheckCircle2, AlertCircle, Loader2, Mail, RefreshCw, Send } from "lucide-react";
import { getDefaultAppRoute } from "@/lib/user-access";

type State = "verifying" | "success" | "error" | "already";

const RESEND_COOLDOWN_SECONDS = 60;

const AuthConfirm = () => {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();
  const [state, setState] = useState<State>("verifying");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [redirectTarget, setRedirectTarget] = useState<string>("/auth?mode=signin");
  const [activatedEmail, setActivatedEmail] = useState<string | null>(null);
  const [resendEmail, setResendEmail] = useState("");
  const [resendMsg, setResendMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [resendBusy, setResendBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [retryNonce, setRetryNonce] = useState(0);
  const cooldownRef = useRef<number | null>(null);

  // Cooldown ticker
  useEffect(() => {
    if (cooldown <= 0) return;
    cooldownRef.current = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => {
      if (cooldownRef.current) window.clearTimeout(cooldownRef.current);
    };
  }, [cooldown]);

  const startCooldown = () => setCooldown(RESEND_COOLDOWN_SECONDS);

  const verify = async () => {
    setState("verifying");
    setErrorMsg(null);
    try {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const errorDesc = url.searchParams.get("error_description") || url.searchParams.get("error");

      if (errorDesc) {
        setErrorMsg(decodeURIComponent(errorDesc));
        setState("error");
        return;
      }

      // Already signed in? Treat as success and route to dashboard.
      const { data: existing } = await supabase.auth.getSession();
      if (!code && existing.session) {
        setActivatedEmail(existing.session.user.email ?? null);
        try {
          const r = await getDefaultAppRoute(existing.session.user.id);
          setRedirectTarget(r);
        } catch {
          setRedirectTarget("/client");
        }
        setState("already");
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) throw error;
      } else {
        const hash = window.location.hash || "";
        if (hash.includes("error=") || hash.includes("error_code=")) {
          const params = new URLSearchParams(hash.replace(/^#/, ""));
          const msg =
            params.get("error_description") || params.get("error_code") || params.get("error") || "";
          setErrorMsg(decodeURIComponent(msg));
          setState("error");
          return;
        }
      }

      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setActivatedEmail(data.session.user.email ?? null);
        try {
          const r = await getDefaultAppRoute(data.session.user.id);
          setRedirectTarget(r);
        } catch {
          setRedirectTarget("/client");
        }
      }

      window.history.replaceState(null, "", "/auth/confirm");
      setState("success");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setState("error");
    }
  };

  useEffect(() => {
    verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryNonce]);

  // Auto-redirect on success/already after 2s
  useEffect(() => {
    if (state !== "success" && state !== "already") return;
    const timer = setTimeout(() => navigate(redirectTarget, { replace: true }), 2000);
    return () => clearTimeout(timer);
  }, [state, redirectTarget, navigate]);

  const handleResend = async () => {
    setResendMsg(null);
    const email = (resendEmail || activatedEmail || "").trim();
    if (!email) {
      setResendMsg({
        kind: "error",
        text: ar ? "أدخل بريدك الإلكتروني أولاً" : "Please enter your email first",
      });
      return;
    }
    if (cooldown > 0) return;
    setResendBusy(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
      });
      if (error) throw error;
      setResendMsg({
        kind: "success",
        text: ar ? "تم إرسال رابط جديد إلى بريدك" : "A new link has been sent to your email",
      });
      startCooldown();
    } catch (err) {
      setResendMsg({
        kind: "error",
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setResendBusy(false);
    }
  };

  const successView = (titleAr: string, titleEn: string) => (
    <>
      <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
        <CheckCircle2 className="h-7 w-7" />
      </div>
      <h1 className="text-xl font-bold mb-2">{ar ? titleAr : titleEn}</h1>
      {activatedEmail && (
        <p className="text-sm text-muted-foreground mb-1 inline-flex items-center justify-center gap-2">
          <Mail className="h-4 w-4" />
          <span dir="ltr" className="font-medium text-foreground">{activatedEmail}</span>
        </p>
      )}
      <p className="text-sm text-muted-foreground mb-5">
        {ar ? "سنحوّلك تلقائيًا خلال ثوانٍ..." : "Redirecting you in a moment..."}
      </p>
      <div className="grid gap-2">
        <Button className="w-full" onClick={() => navigate(redirectTarget, { replace: true })}>
          {ar ? "المتابعة إلى لوحة التحكم" : "Continue to dashboard"}
        </Button>
        <Button
          variant="outline"
          className="w-full"
          onClick={() => navigate("/auth?mode=signin", { replace: true })}
        >
          {ar ? "تسجيل الدخول" : "Sign in"}
        </Button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen grid place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-lg">
        {state === "verifying" && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary mb-4" />
            <h1 className="text-xl font-bold mb-2">
              {ar ? "جاري التحقق من تفعيل البريد..." : "Verifying your email..."}
            </h1>
            <p className="text-sm text-muted-foreground">{ar ? "لحظة من فضلك" : "Just a moment"}</p>
          </>
        )}

        {state === "success" && successView("تم تفعيل حسابك بنجاح", "Your account is activated")}
        {state === "already" &&
          successView("أنت مفعّل ومسجّل الدخول بالفعل", "You're already activated and signed in")}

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
                  ? "الرابط غير صالح أو منتهي الصلاحية."
                  : "This link is invalid or expired.")}
            </p>

            <div className="grid gap-3 text-left" dir={ar ? "rtl" : "ltr"}>
              <Button onClick={() => setRetryNonce((n) => n + 1)} className="w-full">
                <RefreshCw className="h-4 w-4" />
                {ar ? "إعادة المحاولة" : "Retry verification"}
              </Button>

              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <label className="text-xs font-medium text-muted-foreground block mb-2">
                  {ar ? "إرسال رابط تفعيل جديد" : "Send a new activation link"}
                </label>
                <Input
                  type="email"
                  placeholder={ar ? "بريدك الإلكتروني" : "Your email"}
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  dir="ltr"
                  className="mb-2"
                />
                <Button
                  onClick={handleResend}
                  disabled={resendBusy || cooldown > 0}
                  variant="secondary"
                  className="w-full"
                >
                  {resendBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {cooldown > 0
                    ? ar
                      ? `يمكنك إعادة الإرسال خلال ${cooldown} ثانية`
                      : `Resend available in ${cooldown}s`
                    : ar
                      ? "إرسال رابط جديد"
                      : "Send new link"}
                </Button>
                {resendMsg && (
                  <p
                    className={`text-xs mt-2 ${
                      resendMsg.kind === "success" ? "text-emerald-600" : "text-destructive"
                    }`}
                  >
                    {resendMsg.text}
                  </p>
                )}
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => navigate("/auth?mode=signin", { replace: true })}
              >
                {ar ? "العودة لتسجيل الدخول" : "Back to sign in"}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AuthConfirm;
