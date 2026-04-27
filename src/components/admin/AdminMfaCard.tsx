import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ShieldCheck, ShieldOff, Smartphone, KeyRound } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";

interface Factor {
  id: string;
  status: string;
  friendly_name?: string | null;
  factor_type: string;
}

export function AdminMfaCard() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [loading, setLoading] = useState(true);
  const [factors, setFactors] = useState<Factor[]>([]);
  const [enrolling, setEnrolling] = useState<{
    factorId: string;
    qr: string;
    secret: string;
  } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    setLoading(true);
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) {
      toast.error(error.message);
      setLoading(false);
      return;
    }
    const totp = (data?.totp ?? []) as Factor[];
    setFactors(totp);
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, []);

  const verifiedFactor = factors.find((f) => f.status === "verified");

  const startEnroll = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `Admin TOTP ${new Date().toISOString().slice(0, 10)}`,
      });
      if (error) throw error;
      setEnrolling({
        factorId: data.id,
        qr: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Enroll failed");
    } finally {
      setBusy(false);
    }
  };

  const cancelEnroll = async () => {
    if (!enrolling) return;
    await supabase.auth.mfa.unenroll({ factorId: enrolling.factorId });
    setEnrolling(null);
    setCode("");
    refresh();
  };

  const verifyEnroll = async () => {
    if (!enrolling) return;
    setBusy(true);
    try {
      const { data: chal, error: ce } = await supabase.auth.mfa.challenge({ factorId: enrolling.factorId });
      if (ce) throw ce;
      const { error: ve } = await supabase.auth.mfa.verify({
        factorId: enrolling.factorId,
        challengeId: chal.id,
        code: code.trim(),
      });
      if (ve) throw ve;
      toast.success(ar ? "تم تفعيل المصادقة الثنائية" : "Two-factor authentication enabled");
      setEnrolling(null);
      setCode("");
      refresh();
    } catch (err) {
      toast.error(ar ? "كود غير صحيح" : (err instanceof Error ? err.message : "Verify failed"));
    } finally {
      setBusy(false);
    }
  };

  const removeFactor = async (factorId: string) => {
    if (!confirm(ar ? "تعطيل المصادقة الثنائية؟" : "Disable two-factor authentication?")) return;
    setBusy(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(ar ? "تم التعطيل" : "Disabled");
    refresh();
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-start gap-3 mb-4">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary shrink-0">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold">{ar ? "المصادقة الثنائية (2FA)" : "Two-factor authentication (2FA)"}</h3>
            {verifiedFactor ? (
              <Badge className="bg-green-500/15 text-green-700 dark:text-green-300 border-green-500/30">
                {ar ? "مفعّلة" : "Enabled"}
              </Badge>
            ) : (
              <Badge variant="outline">{ar ? "غير مفعّلة" : "Disabled"}</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {ar
              ? "أمّن حسابك بكود من تطبيق Google Authenticator أو Authy."
              : "Protect your account with a code from Google Authenticator or Authy."}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="text-sm text-muted-foreground">…</div>
      ) : enrolling ? (
        <div className="space-y-4">
          <Alert>
            <Smartphone className="h-4 w-4" />
            <AlertDescription className="text-xs">
              {ar
                ? "افتح تطبيق المصادقة وامسح رمز QR، ثم أدخل الكود المكوّن من 6 أرقام."
                : "Open your authenticator app, scan the QR code, then enter the 6-digit code."}
            </AlertDescription>
          </Alert>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <img
              src={enrolling.qr}
              alt="2FA QR"
              className="w-44 h-44 rounded-lg border border-border bg-white p-2"
            />
            <div className="flex-1 w-full space-y-2">
              <div>
                <Label className="text-xs">{ar ? "أو أدخل المفتاح يدويًا" : "Or enter key manually"}</Label>
                <code className="block mt-1 rounded-md bg-muted px-2 py-1.5 text-xs break-all font-mono">
                  {enrolling.secret}
                </code>
              </div>
              <div>
                <Label htmlFor="totp-code" className="text-xs">{ar ? "كود التحقق" : "Verification code"}</Label>
                <Input
                  id="totp-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  className="font-mono tracking-widest text-center"
                />
              </div>
              <div className="flex gap-2 pt-1">
                <Button onClick={verifyEnroll} disabled={code.length !== 6 || busy} className="flex-1">
                  <KeyRound className="h-4 w-4" />
                  {ar ? "تفعيل" : "Enable"}
                </Button>
                <Button onClick={cancelEnroll} variant="outline" disabled={busy}>
                  {ar ? "إلغاء" : "Cancel"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : verifiedFactor ? (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 p-3 text-sm">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-muted-foreground" />
            <span>{verifiedFactor.friendly_name || (ar ? "تطبيق المصادقة" : "Authenticator app")}</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => removeFactor(verifiedFactor.id)} disabled={busy}>
            <ShieldOff className="h-4 w-4" />
            {ar ? "تعطيل" : "Disable"}
          </Button>
        </div>
      ) : (
        <Button onClick={startEnroll} disabled={busy}>
          <ShieldCheck className="h-4 w-4" />
          {ar ? "تفعيل المصادقة الثنائية" : "Enable two-factor authentication"}
        </Button>
      )}
    </div>
  );
}
