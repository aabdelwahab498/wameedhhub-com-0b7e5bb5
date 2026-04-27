import { useEffect, useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { TeamMemberWallets } from "@/components/team/TeamMemberWallets";
import { ArrowLeft, Mail, Phone, MessageCircle, ShieldCheck, User as UserIcon, Globe, PartyPopper } from "lucide-react";

export default function TeamProfile() {
  const navigate = useNavigate();
  const { lang, setLang } = useI18n();
  const [searchParams] = useSearchParams();
  const isWelcome = searchParams.get("welcome") === "1";
  const t = (ar: string, en: string) => (lang === "ar" ? ar : en);

  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ full_name: "", gmail: "", phone: "", whatsapp: "" });

  useEffect(() => {
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) { navigate("/auth", { replace: true }); return; }
      const uid = sess.session.user.id;
      setUserId(uid);
      setEmail(sess.session.user.email ?? "");

      const { data: profile } = await supabase
        .from("team_member_profiles")
        .select("*")
        .eq("user_id", uid)
        .maybeSingle();

      setForm({
        full_name: profile?.full_name ?? "",
        gmail: profile?.gmail ?? sess.session.user.email ?? "",
        phone: profile?.phone ?? "",
        whatsapp: profile?.whatsapp ?? "",
      });
      setLoading(false);
    })();
  }, [navigate]);

  const save = async () => {
    if (!userId) return;
    if (!form.gmail) return toast.error(t("البريد الإلكتروني مطلوب", "Email is required"));
    setSaving(true);
    const { error } = await supabase.from("team_member_profiles").upsert(
      {
        user_id: userId,
        full_name: form.full_name || null,
        gmail: form.gmail.trim(),
        phone: form.phone || null,
        whatsapp: form.whatsapp || null,
      },
      { onConflict: "user_id" }
    );
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(t("تم حفظ بياناتك", "Profile saved"));
  };

  if (loading) {
    return <div className="min-h-screen grid place-items-center text-muted-foreground">{t("جاري التحميل...", "Loading...")}</div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="h-14 border-b border-border bg-card/50 backdrop-blur-md flex items-center px-4 gap-2 sticky top-0 z-10">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/team"><ArrowLeft className="h-4 w-4" /> {t("لوحة الفريق", "Team Dashboard")}</Link>
        </Button>
        <div className="flex-1" />
        <Button variant="ghost" size="sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
          <Globe className="h-4 w-4" /> {lang === "ar" ? "EN" : "AR"}
        </Button>
      </header>

      <main className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
        {isWelcome && (
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5 sm:p-6 flex items-start gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
              <PartyPopper className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-bold text-base mb-1">
                {t("أهلاً بك في الفريق! 🎉", "Welcome to the team! 🎉")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {t(
                  "من فضلك أكمل بياناتك الشخصية وأرقام محافظك المالية في الأسفل. كل البيانات الحساسة مشفرة وآمنة.",
                  "Please complete your contact information and payment wallets below. All sensitive data is encrypted and secure."
                )}
              </p>
            </div>
          </div>
        )}

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">{t("ملفي الشخصي", "My Profile")}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t("بياناتك الشخصية والمحافظ المالية المشفرة", "Your personal info and encrypted payment wallets")}
          </p>
        </div>

        {/* Profile card */}
        <div className="rounded-2xl bg-card border border-border shadow-card p-5 sm:p-6">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <UserIcon className="h-4 w-4" /> {t("بيانات التواصل", "Contact Information")}
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>{t("الاسم الكامل", "Full Name")}</Label>
              <Input value={form.full_name} onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div>
              <Label className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> Gmail</Label>
              <Input type="email" value={form.gmail} onChange={(e) => setForm((f) => ({ ...f, gmail: e.target.value }))} />
            </div>
            <div>
              <Label className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {t("رقم الهاتف", "Phone")}</Label>
              <Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div>
              <Label className="flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5 text-emerald-500" /> {t("رقم واتساب", "WhatsApp")}</Label>
              <Input value={form.whatsapp} onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-muted-foreground font-mono">{email}</p>
            <Button onClick={save} disabled={saving}>
              {saving ? t("جاري الحفظ...", "Saving...") : t("حفظ", "Save")}
            </Button>
          </div>
        </div>

        {/* Wallets */}
        {userId && <TeamMemberWallets userId={userId} isAdmin={false} lang={lang} />}

        <div className="text-xs text-muted-foreground flex items-start gap-1.5 px-2">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-500" />
          <span>
            {t(
              "أرقام حساباتك مخزنة بتشفير AES قوي. لا يمكن لأي شخص قراءتها سواك أنت أو الأدمن.",
              "Your account numbers are stored with strong AES encryption. Only you and the admin can read them."
            )}
          </span>
        </div>
      </main>
    </div>
  );
}
