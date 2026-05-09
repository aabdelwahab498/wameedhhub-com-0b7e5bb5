import { useEffect, useRef, useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { ArrowLeft, LogOut, AlertCircle, ShieldCheck } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { getDefaultAppRoute, type AppRoute } from "@/lib/user-access";
import { mapAuthError } from "@/lib/auth-errors";

const credentialsSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(6).max(128),
});

// Stronger requirements for new accounts only (sign-in keeps min 6 for legacy users).
const signupPasswordSchema = z
  .string()
  .min(8, "min")
  .max(128, "max")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "mix");

type Mode = "signin" | "signup" | "forgot" | "reset" | "mfa";

const Auth = () => {
  const { t, dir, lang } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode: Mode = searchParams.get("mode") === "signup" ? "signup" : "signin";
  const switchAccount = searchParams.get("switch") === "1";
  const returnTo = searchParams.get("returnTo");
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "apple" | null>(null);
  const [currentSession, setCurrentSession] = useState<Session | null>(null);
  const [dashboardRoute, setDashboardRoute] = useState<AppRoute>("/client");
  const switchHandledRef = useRef(false);

  // Inline errors
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // MFA state
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaChallengeId, setMfaChallengeId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");

  // Post-signup success (email confirmation required)
  const [signupSentTo, setSignupSentTo] = useState<string | null>(null);
  const [signupInfo, setSignupInfo] = useState<{ kind: "info" | "success" | "error"; text: string } | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [checkLoading, setCheckLoading] = useState(false);

  const handleResendConfirmation = async () => {
    if (!signupSentTo) return;
    setResendLoading(true);
    setSignupInfo(null);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: signupSentTo,
        options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
      });
      if (error) throw error;
      setSignupInfo({
        kind: "success",
        text: ar
          ? "تم إرسال رابط تفعيل جديد إلى بريدك."
          : "A new confirmation link has been sent to your inbox.",
      });
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      const lower = raw.toLowerCase();
      let friendly = raw;
      if (lower.includes("rate") || lower.includes("too many") || lower.includes("for security")) {
        friendly = ar
          ? "محاولات كثيرة. انتظر دقيقة قبل إعادة المحاولة."
          : "Too many attempts. Wait a minute before trying again.";
      } else if (lower.includes("already") || lower.includes("confirmed")) {
        friendly = ar
          ? "هذا البريد مفعّل بالفعل. يمكنك تسجيل الدخول مباشرة."
          : "This email is already confirmed. You can sign in now.";
      }
      setSignupInfo({ kind: "error", text: friendly });
    } finally {
      setResendLoading(false);
    }
  };

  const handleCheckActivationNow = async () => {
    if (!signupSentTo) return;
    setCheckLoading(true);
    setSignupInfo(null);
    try {
      // 1) If a session was already established (e.g., user opened the link in another tab on the same browser)
      const { data: sessRes } = await supabase.auth.getSession();
      if (sessRes.session) {
        await finishSignInOrPromptMfa(sessRes.session.user.id);
        return;
      }
      // 2) Try password sign-in if user typed it (still in form state)
      if (password && password.length >= 6) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: signupSentTo,
          password,
        });
        if (!error && data.session) {
          await finishSignInOrPromptMfa(data.user!.id);
          return;
        }
        const lower = (error?.message || "").toLowerCase();
        if (lower.includes("not confirmed") || lower.includes("email not confirmed")) {
          setSignupInfo({
            kind: "info",
            text: ar
              ? "البريد لسه مش مفعّل. افتح الرابط من بريدك ثم اضغط 'تحقق الآن' مرة أخرى."
              : "Email not confirmed yet. Open the link from your inbox, then press 'Check now' again.",
          });
          return;
        }
        if (error) throw error;
      }
      setSignupInfo({
        kind: "info",
        text: ar
          ? "افتح رابط التفعيل من بريدك أولًا، ثم اضغط 'تحقق الآن'."
          : "Open the activation link from your inbox first, then press 'Check now'.",
      });
    } catch (err) {
      setSignupInfo({
        kind: "error",
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setCheckLoading(false);
    }
  };

  const clearErrors = () => {
    setEmailError(null);
    setPasswordError(null);
    setFormError(null);
  };

  // Detect password recovery link from email (Supabase puts type=recovery in URL hash)
  useEffect(() => {
    const hash = window.location.hash || "";
    if (hash.includes("type=recovery")) {
      setMode("reset");
    }
    // Detect expired-link error in hash (e.g. #error=access_denied&error_code=otp_expired)
    if (hash.includes("error=") || hash.includes("error_code=")) {
      const params = new URLSearchParams(hash.replace(/^#/, ""));
      const code = params.get("error_code") || params.get("error") || "";
      if (code) {
        setFormError(mapAuthError(new Error(code), lang).message);
        // Clean hash so the message doesn't reappear after reload
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    }
  }, [lang]);

  // Smart redirect: respect returnTo if provided AND user has access; otherwise role default
  const computeNextRoute = async (userId: string, defaultRoute: AppRoute) => {
    if (!returnTo || !returnTo.startsWith("/")) return defaultRoute;
    // Role gating for returnTo: prevent privilege escalation via ?returnTo=
    if (returnTo.startsWith("/admin") && defaultRoute !== "/admin") return defaultRoute;
    if (returnTo.startsWith("/team") && defaultRoute !== "/admin" && defaultRoute !== "/team") return defaultRoute;
    if (returnTo.startsWith("/instructor") && defaultRoute !== "/admin" && defaultRoute !== "/instructor") return defaultRoute;
    return returnTo;
  };

  useEffect(() => {
    if (mode === "reset" || mode === "mfa") return;
    setMode(searchParams.get("mode") === "signup" ? "signup" : "signin");
    if (switchAccount) switchHandledRef.current = false;
  }, [searchParams, switchAccount, mode]);

  useEffect(() => {
    const clearSwitchParam = () => {
      if (!switchAccount) return;
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("switch");
      setSearchParams(nextParams, { replace: true });
    };

    const syncSession = async (session: Session | null) => {
      if (session && (mode === "reset" || mode === "mfa")) {
        setCurrentSession(session);
        return;
      }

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
        if (switchAccount) clearSwitchParam();
        return;
      }

      try {
        const nextRoute = await getDefaultAppRoute(session.user.id);
        setDashboardRoute(nextRoute);
        if (!switchAccount && !searchParams.get("mode") && mode !== "reset" && mode !== "mfa") {
          const target = await computeNextRoute(session.user.id, nextRoute);
          navigate(target, { replace: true });
        }
      } catch {
        setDashboardRoute("/client");
        if (!switchAccount && !searchParams.get("mode") && mode !== "reset" && mode !== "mfa") {
          navigate(returnTo && returnTo.startsWith("/") ? returnTo : "/client", { replace: true });
        }
      }
    };

    supabase.auth.getSession().then(({ data }) => void syncSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => void syncSession(s));
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, searchParams, setSearchParams, switchAccount, mode, returnTo]);

  const handleSignOutCurrent = async () => {
    await supabase.auth.signOut();
    setCurrentSession(null);
    toast.success(ar ? "تم تسجيل الخروج من الحساب الحالي" : "Signed out from current account");
  };

  // After a successful password sign-in, check if the user requires MFA step-up.
  const finishSignInOrPromptMfa = async (userId: string) => {
    try {
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const verified = (factors?.totp ?? []).find((f) => f.status === "verified");
        if (verified) {
          const { data: chal, error: ce } = await supabase.auth.mfa.challenge({ factorId: verified.id });
          if (ce) throw ce;
          setMfaFactorId(verified.id);
          setMfaChallengeId(chal.id);
          setMode("mfa");
          return;
        }
      }
      const defaultRoute = await getDefaultAppRoute(userId);
      const target = await computeNextRoute(userId, defaultRoute);
      navigate(target, { replace: true });
    } catch (err) {
      const friendly = mapAuthError(err, lang);
      setFormError(friendly.message);
    }
  };

  const submitMfa = async () => {
    if (!mfaFactorId || !mfaChallengeId) return;
    setLoading(true);
    clearErrors();
    try {
      const { error } = await supabase.auth.mfa.verify({
        factorId: mfaFactorId,
        challengeId: mfaChallengeId,
        code: mfaCode.trim(),
      });
      if (error) throw error;
      const { data: sess } = await supabase.auth.getSession();
      if (sess.session) {
        const defaultRoute = await getDefaultAppRoute(sess.session.user.id);
        const target = await computeNextRoute(sess.session.user.id, defaultRoute);
        navigate(target, { replace: true });
      }
    } catch (err) {
      setFormError(ar ? "كود التحقق غير صحيح. حاول مرة أخرى." : "Incorrect verification code. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: "google" | "apple") => {
    clearErrors();
    setOauthLoading(provider);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        setFormError(result.error.message || (ar ? "تعذّر تسجيل الدخول" : "Sign-in failed"));
        return;
      }
      if (result.redirected) return;
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        await finishSignInOrPromptMfa(data.session.user.id);
      }
    } catch (err) {
      setFormError(mapAuthError(err, lang).message);
    } finally {
      setOauthLoading(null);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    if (mode === "mfa") {
      await submitMfa();
      return;
    }

    if (mode === "forgot") {
      const emailParse = z.string().trim().email().max(320).safeParse(email);
      if (!emailParse.success) {
        setEmailError(ar ? "أدخل بريدًا إلكترونيًا صالحًا" : "Enter a valid email");
        return;
      }
      setLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success(
          ar
            ? "تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك"
            : "Password reset link sent to your email"
        );
        setMode("signin");
      } catch (err) {
        const f = mapAuthError(err, lang);
        if (f.field === "email") setEmailError(f.message);
        else setFormError(f.message);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "reset") {
      if (password.length < 6) {
        setPasswordError(ar ? "كلمة المرور يجب أن تكون 6 أحرف على الأقل" : "Password must be at least 6 characters");
        return;
      }
      if (password !== confirmPassword) {
        setPasswordError(ar ? "كلمتا المرور غير متطابقتين" : "Passwords do not match");
        return;
      }
      setLoading(true);
      try {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        toast.success(ar ? "تم تحديث كلمة المرور بنجاح" : "Password updated successfully");
        window.history.replaceState(null, "", window.location.pathname);
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          await finishSignInOrPromptMfa(data.session.user.id);
        } else {
          setMode("signin");
        }
      } catch (err) {
        const f = mapAuthError(err, lang);
        if (f.field === "password") setPasswordError(f.message);
        else setFormError(f.message);
      } finally {
        setLoading(false);
      }
      return;
    }

    const parsed = credentialsSchema.safeParse({ email, password });
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      if (fieldErrors.email) setEmailError(ar ? "أدخل بريدًا صالحًا" : "Enter a valid email");
      if (fieldErrors.password) setPasswordError(ar ? "كلمة المرور 6 أحرف على الأقل" : "Password must be at least 6 characters");
      return;
    }

    if (mode === "signup") {
      const pw = signupPasswordSchema.safeParse(password);
      if (!pw.success) {
        const reason = pw.error.issues[0]?.message;
        setPasswordError(
          reason === "mix"
            ? ar
              ? "كلمة المرور يجب أن تحتوي على حروف وأرقام معًا."
              : "Password must include both letters and numbers."
            : ar
              ? "كلمة المرور يجب أن تكون 8 أحرف على الأقل."
              : "Password must be at least 8 characters.",
        );
        return;
      }
      if (password !== confirmPassword) {
        setPasswordError(ar ? "كلمتا المرور غير متطابقتين" : "Passwords do not match");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
        });
        if (error) throw error;
        if (data.session) {
          // Auto-confirm enabled → user is signed in
          toast.success(ar ? "تم إنشاء الحساب بنجاح" : "Account created successfully");
          await finishSignInOrPromptMfa(data.session.user.id);
        } else {
          // Email confirmation required → show clear inline success card
          setSignupSentTo(email);
          toast.success(
            ar
              ? "تم إنشاء الحساب. افحص بريدك لتأكيده."
              : "Account created. Check your email to confirm it."
          );
        }
      } else {
        // Server-side rate-limit check (cannot be bypassed by clearing localStorage)
        const pre = await supabase.functions.invoke("check-login-rate-limit", {
          body: { action: "check", email },
        });
        const preData = pre.data as { blocked?: boolean; blockSeconds?: number; reason?: string } | null;
        if (preData?.blocked) {
          const mins = Math.ceil((preData.blockSeconds ?? 60) / 60);
          const why =
            preData.reason === "ip_15"
              ? ar
                ? "تم رصد محاولات كثيرة من شبكتك."
                : "Too many attempts from your network."
              : ar
                ? "تم رصد محاولات دخول فاشلة كثيرة لهذا البريد."
                : "Too many failed sign-in attempts for this email.";
          setFormError(
            why +
              " " +
              (ar
                ? `حاول مجددًا بعد ${mins} دقيقة.`
                : `Try again in ${mins} minute${mins > 1 ? "s" : ""}.`),
          );
          setLoading(false);
          return;
        }

        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        // Record outcome (fire-and-forget)
        void supabase.functions.invoke("check-login-rate-limit", {
          body: { action: "record", email, success: !error },
        });
        if (error) throw error;
        toast.success(ar ? "تم تسجيل الدخول بنجاح" : "Signed in successfully");
        await finishSignInOrPromptMfa(data.user.id);
      }
    } catch (err) {
      const f = mapAuthError(err, lang);
      if (f.field === "email") setEmailError(f.message);
      else if (f.field === "password") setPasswordError(f.message);
      else setFormError(f.message);
    } finally {
      setLoading(false);
    }
  };

  const titleText =
    mode === "signin"
      ? t("auth.signIn")
      : mode === "signup"
      ? t("auth.signUp")
      : mode === "forgot"
      ? ar ? "نسيت كلمة المرور" : "Forgot password"
      : mode === "mfa"
      ? ar ? "التحقق بخطوتين" : "Two-factor verification"
      : ar ? "تعيين كلمة مرور جديدة" : "Set a new password";

  const subtitleText =
    mode === "signin"
      ? ar ? "مرحبًا بعودتك." : "Welcome back."
      : mode === "signup"
      ? ar ? "أنشئ حسابك في دقائق." : "Create your account in minutes."
      : mode === "forgot"
      ? ar ? "سنرسل رابط استعادة إلى بريدك." : "We'll email you a recovery link."
      : mode === "mfa"
      ? ar ? "أدخل الكود من تطبيق المصادقة." : "Enter the code from your authenticator app."
      : ar ? "أدخل كلمة المرور الجديدة." : "Enter your new password.";

  return (
    <div className="min-h-screen grid place-items-center px-4 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-primary/20 blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-secondary/20 blur-[120px]" />
      </div>
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className={`h-4 w-4 ${dir === "rtl" ? "rotate-180" : ""}`} />
          {ar ? "رجوع" : "Back"}
        </Link>
        <div className="rounded-3xl bg-card border border-border shadow-card p-8">
          <div className="mb-6">
            <span className="font-extrabold tracking-[0.2em] text-foreground/80">{t("brand.name")}</span>
          </div>
          <h1 className="text-2xl font-bold mb-1">{titleText}</h1>
          <p className="text-sm text-muted-foreground mb-6">{subtitleText}</p>

          {currentSession && mode !== "reset" && mode !== "mfa" && (
            <div className="mb-5 rounded-xl border border-border bg-muted/40 p-4 text-sm space-y-3">
              <div>
                <p className="font-semibold text-foreground">
                  {ar ? "أنت مسجّل دخول بالفعل" : "You're already signed in"}
                </p>
                <p className="text-xs text-muted-foreground mt-1 break-all">{currentSession.user.email}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button type="button" variant="hero" size="sm" className="flex-1" onClick={() => navigate(dashboardRoute)}>
                  {ar ? "الذهاب للداشبورد" : "Go to Dashboard"}
                </Button>
                <Button type="button" variant="outline" size="sm" className="flex-1" onClick={handleSignOutCurrent}>
                  <LogOut className="h-4 w-4" />
                  {ar ? "تسجيل دخول بحساب آخر" : "Sign in with another account"}
                </Button>
              </div>
            </div>
          )}

          {/* Form-level error */}
          {formError && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}

          {/* Post-signup confirmation card */}
          {signupSentTo ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 text-center">
                <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-primary/15 text-primary">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-bold mb-1">
                  {ar ? "تحقّق من بريدك الإلكتروني" : "Check your email"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {ar
                    ? "أرسلنا رابط تفعيل إلى:"
                    : "We sent a confirmation link to:"}
                </p>
                <p className="font-medium mt-1 break-all">{signupSentTo}</p>
                <p className="text-xs text-muted-foreground mt-3">
                  {ar
                    ? "افتح الرابط من بريدك لتفعيل الحساب، ثم اضغط 'تحقق الآن من التفعيل'."
                    : "Open the link from your inbox to activate your account, then press 'Check activation now'."}
                </p>
              </div>

              {signupInfo && (
                <Alert
                  variant={signupInfo.kind === "error" ? "destructive" : "default"}
                  className={
                    signupInfo.kind === "success"
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : signupInfo.kind === "info"
                      ? "border-primary/30 bg-primary/5"
                      : ""
                  }
                >
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{signupInfo.text}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-1 gap-2">
                <Button
                  type="button"
                  className="w-full"
                  onClick={handleCheckActivationNow}
                  disabled={checkLoading || resendLoading}
                >
                  {checkLoading ? "…" : ar ? "تحقق الآن من التفعيل" : "Check activation now"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={handleResendConfirmation}
                  disabled={resendLoading || checkLoading}
                >
                  {resendLoading
                    ? "…"
                    : ar
                    ? "إعادة إرسال رابط التفعيل"
                    : "Resend confirmation link"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setSignupSentTo(null);
                    setSignupInfo(null);
                    setMode("signin");
                    setPassword("");
                    setConfirmPassword("");
                    clearErrors();
                  }}
                >
                  {ar ? "العودة لتسجيل الدخول" : "Back to sign in"}
                </Button>
              </div>
            </div>
          ) : (
          <>
          {/* Social sign-in: only on signin / signup */}
          {(mode === "signin" || mode === "signup") && (
            <>
              <div className="grid grid-cols-1 gap-2 mb-4">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => handleOAuth("google")}
                  disabled={!!oauthLoading || loading}
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.2.8 3.9 1.5l2.7-2.6C17 3.3 14.7 2.3 12 2.3 6.9 2.3 2.8 6.4 2.8 11.5S6.9 20.7 12 20.7c6.9 0 9.4-4.8 9.4-7.4 0-.5 0-.9-.1-1.3H12z" />
                  </svg>
                  {oauthLoading === "google" ? "…" : ar ? "المتابعة باستخدام Google" : "Continue with Google"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => handleOAuth("apple")}
                  disabled={!!oauthLoading || loading}
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M16.365 1.43c0 1.14-.42 2.22-1.18 3.02-.82.86-2.13 1.52-3.22 1.43-.13-1.13.42-2.3 1.16-3.05.83-.85 2.24-1.48 3.24-1.4zM20.5 17.27c-.55 1.27-.81 1.83-1.52 2.95-.99 1.56-2.39 3.5-4.13 3.51-1.55.02-1.95-1-4.05-.99-2.1.01-2.55 1.01-4.1.99-1.74-.01-3.07-1.77-4.06-3.33C-.05 16.85-.36 11.7 2.13 8.96c1.05-1.16 2.66-1.89 4.18-1.89 1.55 0 2.52.83 3.8.83 1.24 0 2-.83 3.79-.83 1.36 0 2.8.74 3.83 2.02-3.36 1.84-2.81 6.65.77 8.18z" />
                  </svg>
                  {oauthLoading === "apple" ? "…" : ar ? "المتابعة باستخدام Apple" : "Continue with Apple"}
                </Button>
              </div>
              <div className="relative mb-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">{ar ? "أو" : "or"}</span>
                </div>
              </div>
            </>
          )}

          <form onSubmit={onSubmit} className="space-y-4">
            {mode === "mfa" ? (
              <div className="space-y-2">
                <Label htmlFor="mfa-code" className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  {ar ? "كود التحقق (6 أرقام)" : "Verification code (6 digits)"}
                </Label>
                <Input
                  id="mfa-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  className="font-mono tracking-widest text-center text-lg"
                />
              </div>
            ) : (
              <>
                {mode !== "reset" && (
                  <div className="space-y-2">
                    <Label htmlFor="email">{t("auth.email")}</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(null); }}
                      required
                      autoComplete="email"
                      placeholder={ar ? "name@example.com" : "name@example.com"}
                      aria-invalid={!!emailError}
                      className={emailError ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {emailError && <p className="text-xs text-destructive">{emailError}</p>}
                  </div>
                )}

                {mode !== "forgot" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">
                        {mode === "reset" ? (ar ? "كلمة المرور الجديدة" : "New password") : t("auth.password")}
                      </Label>
                      {mode === "signin" && (
                        <button
                          type="button"
                          onClick={() => { setMode("forgot"); clearErrors(); }}
                          className="text-xs text-muted-foreground hover:text-primary"
                        >
                          {ar ? "نسيت كلمة المرور؟" : "Forgot password?"}
                        </button>
                      )}
                    </div>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => { setPassword(e.target.value); if (passwordError) setPasswordError(null); }}
                      required
                      minLength={6}
                      autoComplete={mode === "signup" || mode === "reset" ? "new-password" : "current-password"}
                      placeholder={
                        mode === "signup"
                          ? ar ? "أنشئ كلمة مرور (6 أحرف على الأقل)" : "Create a password (min 6 chars)"
                          : mode === "reset"
                          ? ar ? "كلمة المرور الجديدة" : "New password"
                          : ar ? "كلمة المرور" : "Your password"
                      }
                      aria-invalid={!!passwordError}
                      className={passwordError ? "border-destructive focus-visible:ring-destructive" : ""}
                    />
                    {passwordError && <p className="text-xs text-destructive">{passwordError}</p>}
                  </div>
                )}

                {(mode === "signup" || mode === "reset") && (
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">{ar ? "تأكيد كلمة المرور" : "Confirm password"}</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder={ar ? "أعد إدخال كلمة المرور" : "Re-enter your password"}
                    />
                  </div>
                )}
              </>
            )}

            <Button type="submit" variant="hero" size="lg" className="w-full" disabled={loading || !!oauthLoading}>
              {loading
                ? "…"
                : mode === "signin"
                ? t("auth.signInBtn")
                : mode === "signup"
                ? t("auth.signUpBtn")
                : mode === "forgot"
                ? ar ? "إرسال رابط الاستعادة" : "Send recovery link"
                : mode === "mfa"
                ? ar ? "تحقق" : "Verify"
                : ar ? "تحديث كلمة المرور" : "Update password"}
            </Button>
          </form>

          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => { setMode("signin"); clearErrors(); }}
              className="mt-5 w-full text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              {ar ? "العودة لتسجيل الدخول" : "Back to sign in"}
            </button>
          )}

          {mode === "mfa" && (
            <button
              type="button"
              onClick={async () => {
                await supabase.auth.signOut();
                setMode("signin");
                setMfaCode("");
                setMfaFactorId(null);
                setMfaChallengeId(null);
                clearErrors();
              }}
              className="mt-5 w-full text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              {ar ? "إلغاء وتسجيل الخروج" : "Cancel and sign out"}
            </button>
          )}

          {(mode === "signin" || mode === "signup") && (
            <button
              type="button"
              onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); clearErrors(); }}
              className="mt-5 w-full text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              {mode === "signin" ? t("auth.toggle.toSignUp") : t("auth.toggle.toSignIn")}
            </button>
          )}
          </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
