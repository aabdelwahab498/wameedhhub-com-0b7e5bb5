import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mail,
  RefreshCw,
  Send,
  LifeBuoy,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { getDefaultAppRoute } from "@/lib/user-access";

type State = "verifying" | "success" | "error" | "already";
type ErrorKind = "expired" | "invalid" | "rate_limited" | "session" | "unknown";

const RESEND_COOLDOWN_SECONDS = 60;
const RESEND_DAILY_LIMIT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;
const LS_ACTIVATED = "auth_confirm_activated_email";
const LS_RESEND = "auth_confirm_resend_email";
const LS_RESEND_HISTORY = "auth_confirm_resend_history"; // { [email]: { attempts: ts[], last: { ts, ok, msg } } }
const LS_LAST_ATTEMPT = "auth_confirm_last_resend_attempt"; // { ts, email, ok, msg }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type AttemptRecord = { ts: number; email: string; ok: boolean; msg: string };
type HistoryMap = Record<string, { attempts: number[]; last?: AttemptRecord }>;

const readJSON = <T,>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const writeJSON = (key: string, val: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* ignore */ }
};

const getRecentAttempts = (email: string): number[] => {
  const hist = readJSON<HistoryMap>(LS_RESEND_HISTORY, {});
  const cutoff = Date.now() - DAY_MS;
  return (hist[email]?.attempts || []).filter((t) => t > cutoff);
};

const recordAttempt = (rec: AttemptRecord) => {
  const hist = readJSON<HistoryMap>(LS_RESEND_HISTORY, {});
  const cutoff = Date.now() - DAY_MS;
  const prev = hist[rec.email]?.attempts || [];
  hist[rec.email] = {
    attempts: [...prev.filter((t) => t > cutoff), rec.ts],
    last: rec,
  };
  writeJSON(LS_RESEND_HISTORY, hist);
  writeJSON(LS_LAST_ATTEMPT, rec);
};

const classifyError = (msg: string | null): ErrorKind => {
  const m = (msg || "").toLowerCase();
  if (!m) return "unknown";
  if (/expire|expired|otp.*expired/.test(m)) return "expired";
  if (/rate|too many|429/.test(m)) return "rate_limited";
  if (/session|jwt|token.*missing|not.*authenticated/.test(m)) return "session";
  if (/invalid|not\s*found|bad.*token|verifier/.test(m)) return "invalid";
  return "unknown";
};

const errorCopy = (kind: ErrorKind, ar: boolean) => {
  const map: Record<ErrorKind, { title: [string, string]; hint: [string, string] }> = {
    expired: {
      title: ["انتهت صلاحية رابط التفعيل", "Activation link expired"],
      hint: ["اطلب إرسال رابط تفعيل جديد من الحقل بالأسفل.", "Request a fresh activation link below."],
    },
    invalid: {
      title: ["رابط التفعيل غير صالح", "Invalid activation link"],
      hint: [
        "تأكد من فتح الرابط من نفس المتصفح، أو اطلب رابطًا جديدًا.",
        "Open the link in the same browser, or request a new one.",
      ],
    },
    rate_limited: {
      title: ["عدد محاولات زائد", "Too many attempts"],
      hint: ["انتظر دقيقة ثم حاول إعادة الإرسال مرة أخرى.", "Please wait a minute before trying again."],
    },
    session: {
      title: ["انتهت الجلسة", "Your session expired"],
      hint: ["سجّل الدخول مرة أخرى لإكمال التفعيل.", "Sign in again to complete activation."],
    },
    unknown: {
      title: ["تعذّر تفعيل البريد", "Could not verify your email"],
      hint: [
        "حاول مرة أخرى أو اطلب رابطًا جديدًا. إذا استمرت المشكلة تواصل مع الدعم.",
        "Retry or request a new link. Contact support if it persists.",
      ],
    },
  };
  const e = map[kind];
  return { title: ar ? e.title[0] : e.title[1], hint: ar ? e.hint[0] : e.hint[1] };
};

const formatTime = (ts: number, ar: boolean) =>
  new Date(ts).toLocaleString(ar ? "ar-EG" : "en-US", {
    dateStyle: "short",
    timeStyle: "short",
  });

const AuthConfirm = () => {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();
  const [state, setState] = useState<State>("verifying");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [redirectTarget, setRedirectTarget] = useState<string>("/auth?mode=signin");
  const [activatedEmail, setActivatedEmail] = useState<string | null>(() => {
    try { return localStorage.getItem(LS_ACTIVATED); } catch { return null; }
  });
  const [resendEmail, setResendEmail] = useState<string>(() => {
    try { return localStorage.getItem(LS_RESEND) || ""; } catch { return ""; }
  });
  const [resendMsg, setResendMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [retryNonce, setRetryNonce] = useState(0);
  const [supportNumber, setSupportNumber] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastAttempt, setLastAttempt] = useState<AttemptRecord | null>(() =>
    readJSON<AttemptRecord | null>(LS_LAST_ATTEMPT, null),
  );
  const [serverBlock, setServerBlock] = useState<{
    nextAllowedAt: string;
    used: number;
    limit: number;
  } | null>(null);
  const [serverRecent, setServerRecent] = useState<
    { id: string; created_at: string; ok: boolean; reason: string | null }[]
  >([]);
  const [showTicketPreview, setShowTicketPreview] = useState(false);
  const cooldownRef = useRef<number | null>(null);
  const resendInFlight = useRef(false);
  const [resendBusy, setResendBusy] = useState(false);

  useEffect(() => {
    if (activatedEmail) { try { localStorage.setItem(LS_ACTIVATED, activatedEmail); } catch { /* */ } }
  }, [activatedEmail]);
  useEffect(() => {
    if (resendEmail) { try { localStorage.setItem(LS_RESEND, resendEmail); } catch { /* */ } }
  }, [resendEmail]);

  useEffect(() => {
    supabase
      .from("app_settings_public")
      .select("whatsapp_number")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.whatsapp_number) setSupportNumber(data.whatsapp_number);
      });
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    cooldownRef.current = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => { if (cooldownRef.current) window.clearTimeout(cooldownRef.current); };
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

      const { data: existing } = await supabase.auth.getSession();
      if (!code && existing.session) {
        const em = existing.session.user.email ?? null;
        setActivatedEmail(em);
        try {
          const r = await getDefaultAppRoute(existing.session.user.id);
          setRedirectTarget(r);
        } catch { setRedirectTarget("/client"); }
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
        const em = data.session.user.email ?? null;
        setActivatedEmail(em);
        try {
          const r = await getDefaultAppRoute(data.session.user.id);
          setRedirectTarget(r);
        } catch { setRedirectTarget("/client"); }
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

  useEffect(() => {
    if (state !== "success" && state !== "already") return;
    const timer = setTimeout(() => navigate(redirectTarget, { replace: true }), 2000);
    return () => clearTimeout(timer);
  }, [state, redirectTarget, navigate]);

  const handleResend = async () => {
    if (resendInFlight.current || resendBusy || cooldown > 0) return;
    setResendMsg(null);

    const email = (resendEmail || activatedEmail || "").trim().toLowerCase();

    // Validation
    if (!email) {
      setResendMsg({
        kind: "error",
        text: ar ? "أدخل بريدك الإلكتروني أولاً." : "Please enter your email first.",
      });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      setResendMsg({
        kind: "error",
        text: ar ? "صيغة البريد الإلكتروني غير صحيحة." : "Email format is invalid.",
      });
      return;
    }
    if (
      activatedEmail &&
      resendEmail &&
      activatedEmail.trim().toLowerCase() !== resendEmail.trim().toLowerCase()
    ) {
      setResendMsg({
        kind: "error",
        text: ar
          ? `البريد لا يطابق الحساب المُفعّل (${activatedEmail}).`
          : `Email does not match the activated account (${activatedEmail}).`,
      });
      return;
    }

    // Local pre-check (UI hint) — server is the authority
    const localRecent = getRecentAttempts(email);
    if (localRecent.length >= RESEND_DAILY_LIMIT) {
      const oldest = Math.min(...localRecent);
      const nextAllowedAt = new Date(oldest + DAY_MS).toISOString();
      setServerBlock({ nextAllowedAt, used: localRecent.length, limit: RESEND_DAILY_LIMIT });
      setResendMsg({
        kind: "error",
        text: ar
          ? `تجاوزت الحد اليومي محليًا. تحقق السيرفر بعد ${formatTime(oldest + DAY_MS, ar)}.`
          : `Local daily limit reached. Try again after ${formatTime(oldest + DAY_MS, ar)}.`,
      });
      return;
    }

    resendInFlight.current = true;
    setResendBusy(true);
    try {
      // 1) Server-side daily limit check & record
      const { data: gate, error: gateErr } = await supabase.functions.invoke(
        "check-resend-limit",
        { body: { email } },
      );
      if (gateErr) throw new Error(gateErr.message || "server_check_failed");

      if (gate?.recent) setServerRecent(gate.recent);

      if (gate?.allowed === false) {
        setServerBlock({
          nextAllowedAt: gate.nextAllowedAt,
          used: gate.used,
          limit: gate.limit,
        });
        const rec: AttemptRecord = {
          ts: Date.now(),
          email,
          ok: false,
          msg: ar ? "محظور من السيرفر — حد يومي" : "Blocked by server — daily limit",
        };
        recordAttempt(rec);
        setLastAttempt(rec);
        setResendMsg({
          kind: "error",
          text: ar
            ? `تجاوزت الحد اليومي على السيرفر (${gate.used}/${gate.limit}). جرّب بعد ${formatTime(new Date(gate.nextAllowedAt).getTime(), ar)}.`
            : `Server daily limit reached (${gate.used}/${gate.limit}). Try again after ${formatTime(new Date(gate.nextAllowedAt).getTime(), ar)}.`,
        });
        return;
      }

      // 2) Trigger Supabase to actually send the email
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
      });
      if (error) throw error;

      try { localStorage.setItem(LS_RESEND, email); } catch { /* */ }
      const rec: AttemptRecord = {
        ts: Date.now(), email, ok: true,
        msg: ar ? "تم الإرسال بنجاح" : "Sent successfully",
      };
      recordAttempt(rec);
      setLastAttempt(rec);
      setServerBlock(null);
      const remaining = typeof gate?.remaining === "number"
        ? gate.remaining
        : Math.max(0, RESEND_DAILY_LIMIT - getRecentAttempts(email).length);
      setResendMsg({
        kind: "success",
        text: ar
          ? `تم إرسال رابط جديد إلى ${email}. المحاولات المتبقية اليوم: ${remaining}.`
          : `A new link has been sent to ${email}. Remaining today: ${remaining}.`,
      });
      startCooldown();
    } catch (err) {
      const text = err instanceof Error ? err.message : String(err);
      const rec: AttemptRecord = { ts: Date.now(), email, ok: false, msg: text };
      recordAttempt(rec);
      setLastAttempt(rec);
      setResendMsg({ kind: "error", text });
    } finally {
      resendInFlight.current = false;
      setResendBusy(false);
    }
  };

  const errorKind = classifyError(errorMsg);
  const ec = errorCopy(errorKind, ar);

  const ticketDetails = useMemo(() => {
    const lines = [
      ar ? "مشكلة في تفعيل الحساب" : "Account activation issue",
      "----------------------",
      `${ar ? "الوقت" : "Time"}: ${new Date().toISOString()}`,
      `${ar ? "البريد المُفعّل" : "Activated email"}: ${activatedEmail || "-"}`,
      `${ar ? "بريد إعادة الإرسال" : "Resend email"}: ${resendEmail || "-"}`,
      `${ar ? "نوع الخطأ" : "Error kind"}: ${errorKind}`,
      `${ar ? "تفاصيل" : "Details"}: ${errorMsg || "-"}`,
      `URL: ${window.location.href}`,
      `UA: ${navigator.userAgent}`,
      lastAttempt
        ? `${ar ? "آخر محاولة إرسال" : "Last resend"}: ${formatTime(lastAttempt.ts, ar)} — ${lastAttempt.ok ? "OK" : "FAIL"} — ${lastAttempt.msg}`
        : "",
    ].filter(Boolean);
    return lines.join("\n");
  }, [activatedEmail, resendEmail, errorKind, errorMsg, lastAttempt, ar]);

  const supportHref = (() => {
    if (supportNumber) {
      const cleaned = supportNumber.replace(/[^\d]/g, "");
      return `https://wa.me/${cleaned}?text=${encodeURIComponent(ticketDetails)}`;
    }
    return `mailto:support@wameedhhub.com?subject=${encodeURIComponent(
      ar ? "مشكلة في تفعيل الحساب" : "Account activation issue",
    )}&body=${encodeURIComponent(ticketDetails)}`;
  })();

  const handleCopyTicket = async () => {
    try {
      await navigator.clipboard.writeText(ticketDetails);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setResendMsg({ kind: "error", text: ar ? "تعذّر النسخ" : "Copy failed" });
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

  const isDailyBlocked = !!serverBlock && new Date(serverBlock.nextAllowedAt).getTime() > Date.now();
  const blockReason: "none" | "cooldown" | "daily" =
    isDailyBlocked ? "daily" : cooldown > 0 ? "cooldown" : "none";

  const resendButtonLabel = (() => {
    if (resendBusy) return ar ? "جارٍ الإرسال..." : "Sending...";
    if (blockReason === "daily") {
      return ar
        ? `محظور — حد يومي (${serverBlock!.used}/${serverBlock!.limit})`
        : `Blocked — daily limit (${serverBlock!.used}/${serverBlock!.limit})`;
    }
    if (blockReason === "cooldown") {
      return ar ? `انتظر ${cooldown} ثانية (تهدئة)` : `Wait ${cooldown}s (cooldown)`;
    }
    return ar ? "إرسال رابط جديد" : "Send new link";
  })();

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
            <h1 className="text-xl font-bold mb-2">{ec.title}</h1>
            <p className="text-sm text-muted-foreground mb-2">{ec.hint}</p>
            {errorMsg && (
              <p className="text-xs text-muted-foreground/80 mb-3 break-words">
                <span className="font-medium">{ar ? "تفاصيل:" : "Details:"} </span>
                {errorMsg}
              </p>
            )}

            {errorKind === "rate_limited" && lastAttempt && (
              <div className="mb-4 rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-400 text-left" dir={ar ? "rtl" : "ltr"}>
                <div className="font-medium mb-0.5">
                  {ar ? "آخر محاولة إعادة إرسال:" : "Last resend attempt:"}
                </div>
                <div>{ar ? "الوقت" : "Time"}: {formatTime(lastAttempt.ts, ar)}</div>
                <div dir="ltr">Email: {lastAttempt.email}</div>
                <div>{ar ? "النتيجة" : "Result"}: {lastAttempt.ok ? "OK" : "FAIL"} — {lastAttempt.msg}</div>
              </div>
            )}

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
                  disabled={resendBusy || cooldown > 0 || isDailyBlocked}
                  variant="secondary"
                  className="w-full"
                  aria-busy={resendBusy}
                  aria-live="polite"
                >
                  {resendBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {resendButtonLabel}
                </Button>
                {blockReason === "cooldown" && (
                  <>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-primary transition-all duration-1000 ease-linear"
                        style={{ width: `${((RESEND_COOLDOWN_SECONDS - cooldown) / RESEND_COOLDOWN_SECONDS) * 100}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {ar
                        ? `تهدئة بين الإرسالات — انتظر ${cooldown} ثانية`
                        : `Cooldown between sends — wait ${cooldown}s`}
                    </p>
                  </>
                )}
                {blockReason === "daily" && serverBlock && (
                  <p className="text-[11px] text-destructive mt-2">
                    {ar
                      ? `الحد اليومي على السيرفر (${serverBlock.used}/${serverBlock.limit}). متاح بعد ${formatTime(new Date(serverBlock.nextAllowedAt).getTime(), ar)}.`
                      : `Server daily limit (${serverBlock.used}/${serverBlock.limit}). Available after ${formatTime(new Date(serverBlock.nextAllowedAt).getTime(), ar)}.`}
                  </p>
                )}
                {resendMsg && (
                  <p className={`text-xs mt-2 ${resendMsg.kind === "success" ? "text-emerald-600" : "text-destructive"}`}>
                    {resendMsg.text}
                  </p>
                )}
              </div>

              {(errorKind === "rate_limited" || isDailyBlocked) && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-left" dir={ar ? "rtl" : "ltr"}>
                  <div className="font-medium mb-2 text-amber-700 dark:text-amber-400">
                    {ar ? "آخر 5 محاولات إعادة إرسال" : "Last 5 resend attempts"}
                  </div>
                  {(() => {
                    const merged = [
                      ...serverRecent.map((r) => ({
                        ts: new Date(r.created_at).getTime(),
                        ok: r.ok,
                        msg: r.reason || (r.ok ? "ok" : "fail"),
                        src: "server" as const,
                      })),
                      ...readJSON<HistoryMap>(LS_RESEND_HISTORY, {})[
                        (resendEmail || activatedEmail || "").toLowerCase()
                      ]?.attempts.map((t) => ({ ts: t, ok: true, msg: "local", src: "local" as const })) || [],
                    ]
                      .sort((a, b) => b.ts - a.ts)
                      .slice(0, 5);
                    if (merged.length === 0) {
                      return <p className="text-muted-foreground">{ar ? "لا توجد محاولات بعد." : "No attempts yet."}</p>;
                    }
                    return (
                      <ul className="space-y-1">
                        {merged.map((m, i) => (
                          <li key={i} className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground">{formatTime(m.ts, ar)}</span>
                            <span className={m.ok ? "text-emerald-600" : "text-destructive"}>
                              {m.ok ? (ar ? "نجاح" : "OK") : (ar ? "فشل" : "FAIL")} · {m.src} · {m.msg}
                            </span>
                          </li>
                        ))}
                      </ul>
                    );
                  })()}
                </div>
              )}

              <div className="rounded-lg border border-border bg-muted/20 p-2 text-left" dir={ar ? "rtl" : "ltr"}>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <button
                    type="button"
                    className="text-xs font-medium text-foreground inline-flex items-center gap-1 hover:underline"
                    onClick={() => setShowTicketPreview((v) => !v)}
                    aria-expanded={showTicketPreview}
                  >
                    {showTicketPreview ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    {ar ? "معاينة نص التذكرة" : "Preview ticket text"}
                  </button>
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    onClick={handleCopyTicket}
                    className="h-7 px-2 text-xs"
                    aria-label={ar ? "نسخ تفاصيل التذكرة" : "Copy ticket details"}
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? (ar ? "تم النسخ" : "Copied") : (ar ? "نسخ" : "Copy")}
                  </Button>
                </div>
                {showTicketPreview && (
                  <pre dir="ltr" className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded bg-background/60 p-2 text-[11px] text-muted-foreground border border-border">
{ticketDetails}
                  </pre>
                )}
              </div>

              <div className="grid grid-cols-[1fr_auto] gap-2">
                <a href={supportHref} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" className="w-full" type="button">
                    <LifeBuoy className="h-4 w-4" />
                    {ar ? "تواصل مع الدعم" : "Contact support"}
                  </Button>
                </a>
                <Button
                  variant="outline"
                  type="button"
                  onClick={handleCopyTicket}
                  aria-label={ar ? "نسخ تفاصيل التذكرة" : "Copy ticket details"}
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                  {copied ? (ar ? "تم النسخ" : "Copied") : (ar ? "نسخ" : "Copy")}
                </Button>
              </div>

              <Button
                variant="ghost"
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
