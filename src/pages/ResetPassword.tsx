import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, KeyRound, AlertCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { mapAuthError } from "@/lib/auth-errors";
import { getDefaultAppRoute } from "@/lib/user-access";

/**
 * Dedicated /reset-password page.
 * Handles the recovery link from email (Supabase puts type=recovery in URL hash).
 * Public route — does NOT require auth, but a recovery session must be present.
 */
export default function ResetPassword() {
  const { lang, dir } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();

  const [phase, setPhase] = useState<"checking" | "ready" | "no-session" | "done">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const hash = window.location.hash || "";
    // Detect explicit error in hash (expired link, etc.)
    if (hash.includes("error=") || hash.includes("error_code=")) {
      const params = new URLSearchParams(hash.replace(/^#/, ""));
      const code = params.get("error_code") || params.get("error") || "";
      setError(mapAuthError(new Error(code), lang).message);
      setPhase("no-session");
      window.history.replaceState(null, "", window.location.pathname);
      return;
    }

    // Wait for Supabase to process the recovery hash and emit a PASSWORD_RECOVERY event.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (session && hash.includes("type=recovery"))) {
        setPhase("ready");
      }
    });

    // Fallback: if a session already exists, allow update.
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setPhase("ready");
      } else if (!hash.includes("type=recovery")) {
        setPhase("no-session");
      }
    });

    return () => sub.subscription.unsubscribe();
  }, [lang]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError(ar ? "كلمة المرور 8 أحرف على الأقل وتحتوي على حروف وأرقام." : "Password must be at least 8 chars with letters and numbers.");
      return;
    }
    if (password !== confirm) {
      setError(ar ? "كلمتا المرور غير متطابقتين." : "Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const { error: upErr } = await supabase.auth.updateUser({ password });
      if (upErr) throw upErr;
      toast.success(ar ? "تم تحديث كلمة المرور بنجاح" : "Password updated successfully");
      setPhase("done");
      // Sign out the recovery session and send to /auth so the user logs in fresh.
      await supabase.auth.signOut();
      setTimeout(() => navigate("/auth", { replace: true }), 800);
    } catch (err) {
      setError(mapAuthError(err, lang).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir={dir} className="min-h-screen grid place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">{ar ? "تعيين كلمة مرور جديدة" : "Set a new password"}</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {ar ? "اختر كلمة مرور قوية لحماية حسابك." : "Choose a strong password to protect your account."}
            </p>
          </div>
        </div>

        {phase === "checking" && (
          <div className="grid place-items-center py-10 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        )}

        {phase === "no-session" && (
          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {error ||
                  (ar
                    ? "رابط إعادة التعيين غير صالح أو منتهي. اطلب رابطًا جديدًا."
                    : "Reset link is invalid or expired. Request a new one.")}
              </AlertDescription>
            </Alert>
            <Button className="w-full" onClick={() => navigate("/auth")}>
              {ar ? "اطلب رابطًا جديدًا" : "Request a new link"}
            </Button>
          </div>
        )}

        {phase === "ready" && (
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="pw">{ar ? "كلمة المرور الجديدة" : "New password"}</Label>
              <Input
                id="pw"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cpw">{ar ? "تأكيد كلمة المرور" : "Confirm password"}</Label>
              <Input
                id="cpw"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                disabled={loading}
              />
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {ar ? "حفظ كلمة المرور" : "Save password"}
            </Button>
          </form>
        )}

        {phase === "done" && (
          <Alert>
            <AlertDescription>
              {ar ? "تم. سيتم تحويلك لتسجيل الدخول..." : "Done. Redirecting you to sign in..."}
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}
