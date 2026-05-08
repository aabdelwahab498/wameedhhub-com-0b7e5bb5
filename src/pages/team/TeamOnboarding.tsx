import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { TeamMemberWallets } from "@/components/team/TeamMemberWallets";
import {
  PartyPopper,
  Mail,
  Phone,
  MessageCircle,
  User as UserIcon,
  Lock,
  ShieldCheck,
  CheckCircle2,
  Globe,
} from "lucide-react";

type Step = "password" | "profile" | "wallet" | "done";

export default function TeamOnboarding() {
  const navigate = useNavigate();
  const { lang, setLang } = useI18n();
  const t = (ar: string, en: string) => (lang === "ar" ? ar : en);

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<Step>("password");

  // step 1
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  // step 2
  const [form, setForm] = useState({
    full_name: "",
    gmail: "",
    phone: "",
    whatsapp: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        navigate("/auth", { replace: true });
        return;
      }
      const u = sess.session.user;
      setUserId(u.id);
      setEmail(u.email ?? "");

      const { data: profile } = await supabase
        .from("team_member_profiles")
        .select("*")
        .eq("user_id", u.id)
        .maybeSingle();

      setForm({
        full_name: profile?.full_name ?? (u.user_metadata?.full_name ?? ""),
        gmail: profile?.gmail ?? u.email ?? "",
        phone: profile?.phone ?? "",
        whatsapp: profile?.whatsapp ?? "",
      });
      setLoading(false);
    })();
  }, [navigate]);

  const submitPassword = async () => {
    if (password.length < 8)
      return toast.error(t("كلمة المرور 8 أحرف على الأقل", "Password must be 8+ chars"));
    if (password !== password2)
      return toast.error(t("كلمتا المرور غير متطابقتين", "Passwords don't match"));
    setSavingPwd(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSavingPwd(false);
    if (error) return toast.error(error.message);
    toast.success(t("تم ضبط كلمة المرور", "Password set"));
    setStep("profile");
  };

  const submitProfile = async () => {
    if (!userId) return;
    if (!form.full_name.trim())
      return toast.error(t("الاسم مطلوب", "Full name required"));
    if (!form.phone.trim())
      return toast.error(t("رقم الهاتف مطلوب", "Phone required"));
    if (!form.whatsapp.trim())
      return toast.error(t("رقم واتساب مطلوب", "WhatsApp required"));
    setSavingProfile(true);
    const { error } = await supabase.from("team_member_profiles").upsert(
      {
        user_id: userId,
        full_name: form.full_name.trim(),
        gmail: form.gmail.trim() || email,
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim(),
      },
      { onConflict: "user_id" },
    );
    setSavingProfile(false);
    if (error) return toast.error(error.message);
    toast.success(t("تم حفظ بياناتك", "Profile saved"));
    setStep("wallet");
  };

  const finish = () => {
    setStep("done");
    setTimeout(() => navigate("/team", { replace: true }), 800);
  };

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center text-muted-foreground">
        {t("جاري التحميل...", "Loading...")}
      </div>
    );
  }

  const stepIndex = step === "password" ? 1 : step === "profile" ? 2 : 3;

  return (
    <div className="min-h-screen bg-background">
      <header className="h-14 border-b border-border bg-card/50 backdrop-blur-md flex items-center px-4 gap-2 sticky top-0 z-10">
        <div className="font-bold">{t("إعداد حسابك", "Account Setup")}</div>
        <div className="flex-1" />
        <Button variant="ghost" size="sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
          <Globe className="h-4 w-4" /> {lang === "ar" ? "EN" : "AR"}
        </Button>
      </header>

      <main className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5 flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
            <PartyPopper className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-base mb-1">
              {t("أهلاً بك في الفريق! 🎉", "Welcome to the team! 🎉")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t(
                "خطوات سريعة لإكمال إعداد حسابك قبل ما تبدأ.",
                "Quick steps to finish your account setup before you start.",
              )}
            </p>
          </div>
        </div>

        {/* Steps progress */}
        <div className="flex items-center gap-2 text-xs">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 flex-1 rounded-full ${
                n <= stepIndex ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>

        {step === "password" && (
          <div className="rounded-2xl bg-card border border-border shadow-card p-5 sm:p-6 space-y-4">
            <h3 className="font-bold flex items-center gap-2">
              <Lock className="h-4 w-4" /> {t("الخطوة 1: كلمة المرور", "Step 1: Set Password")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t(
                "اختر كلمة مرور قوية (8 أحرف على الأقل) لتسجيل الدخول لاحقًا.",
                "Choose a strong password (8+ chars) for future logins.",
              )}
            </p>
            <div className="space-y-3">
              <div>
                <Label className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" /> {t("البريد الإلكتروني", "Email")}
                </Label>
                <Input value={email} disabled dir="ltr" />
              </div>
              <div>
                <Label>{t("كلمة المرور", "Password")}</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  dir="ltr"
                  autoFocus
                />
              </div>
              <div>
                <Label>{t("تأكيد كلمة المرور", "Confirm Password")}</Label>
                <Input
                  type="password"
                  value={password2}
                  onChange={(e) => setPassword2(e.target.value)}
                  dir="ltr"
                />
              </div>
            </div>
            <Button onClick={submitPassword} disabled={savingPwd} className="w-full">
              {savingPwd ? t("جاري الحفظ...", "Saving...") : t("متابعة", "Continue")}
            </Button>
          </div>
        )}

        {step === "profile" && (
          <div className="rounded-2xl bg-card border border-border shadow-card p-5 sm:p-6 space-y-4">
            <h3 className="font-bold flex items-center gap-2">
              <UserIcon className="h-4 w-4" /> {t("الخطوة 2: بياناتك الشخصية", "Step 2: Your Info")}
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>
                  {t("الاسم الكامل", "Full Name")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={form.full_name}
                  onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                />
              </div>
              <div>
                <Label className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5" /> Gmail
                </Label>
                <Input
                  type="email"
                  dir="ltr"
                  value={form.gmail}
                  onChange={(e) => setForm((f) => ({ ...f, gmail: e.target.value }))}
                />
              </div>
              <div>
                <Label className="flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" /> {t("رقم الهاتف", "Phone")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  dir="ltr"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
              <div>
                <Label className="flex items-center gap-1">
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />{" "}
                  {t("رقم واتساب", "WhatsApp")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  dir="ltr"
                  value={form.whatsapp}
                  onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))}
                />
              </div>
            </div>
            <Button onClick={submitProfile} disabled={savingProfile} className="w-full">
              {savingProfile ? t("جاري الحفظ...", "Saving...") : t("متابعة", "Continue")}
            </Button>
          </div>
        )}

        {step === "wallet" && userId && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-card border border-border shadow-card p-5 sm:p-6">
              <h3 className="font-bold flex items-center gap-2 mb-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />{" "}
                {t("الخطوة 3: محافظك المالية", "Step 3: Payment Wallets")}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t(
                  "أضف على الأقل محفظة واحدة لاستلام أرباحك. أرقامك مشفرة وآمنة (تقدر تأجلها وتضيفها لاحقاً من ملفك الشخصي).",
                  "Add at least one wallet to receive your earnings. Your numbers are encrypted (you can also add them later from your profile).",
                )}
              </p>
              <TeamMemberWallets userId={userId} isAdmin={false} lang={lang} />
            </div>
            <Button onClick={finish} className="w-full" size="lg">
              {t("ابدأ العمل", "Go to Dashboard")}
            </Button>
          </div>
        )}

        {step === "done" && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 text-center space-y-2">
            <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
            <h3 className="font-bold">{t("تمام! بنوديك للوحة التحكم...", "All set! Redirecting...")}</h3>
          </div>
        )}
      </main>
    </div>
  );
}
