import { useEffect, useState } from "react";
import { z } from "zod";
import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Send, MessageCircle, Facebook, Instagram, Youtube, Send as TelegramIcon } from "lucide-react";
import { useDocumentMeta } from "@/lib/useDocumentMeta";

const schema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(1).max(40),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
});

type SocialLinks = {
  whatsapp_number: string | null;
  whatsapp_community_url: string | null;
  telegram_url: string | null;
  instagram_page_url: string | null;
  facebook_page_url: string | null;
  youtube_url: string | null;
};

const Contact = () => {
  const { t, lang } = useI18n();
  const isAr = lang === "ar";
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [links, setLinks] = useState<SocialLinks | null>(null);

  useDocumentMeta({
    title: isAr ? "تواصل معنا — وميض" : "Contact Wameedh — Creative Studio",
    description: isAr
      ? "تواصل مع فريق وميض لاستشارة مجانية حول الهوية البصرية، المواقع، التطبيقات، والتسويق الرقمي. ردّ سريع عبر واتساب وتيليجرام."
      : "Reach the Wameedh team for a free consultation on branding, websites, apps, and digital marketing. Fast replies on WhatsApp and Telegram.",
    path: "/contact",
  });

  useEffect(() => {
    supabase
      .from("app_settings_public")
      .select("whatsapp_number, whatsapp_community_url, telegram_url, instagram_page_url, facebook_page_url, youtube_url")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => setLinks(data as SocialLinks | null));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(t("lead.invalid"));
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from("leads").insert({
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        message: parsed.data.message || null,
        source: "contact-page",
      });
      if (error) throw error;
      toast.success(t("lead.success"));
      setForm({ name: "", email: "", phone: "", message: "" });
      supabase.functions.invoke("lead-automation", { body: { ...parsed.data } }).catch(() => {});
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : t("lead.error"));
    } finally {
      setSubmitting(false);
    }
  };

  const waNumber = (links?.whatsapp_number || "").replace(/[^\d]/g, "");
  const channels = [
    {
      Icon: MessageCircle,
      label: isAr ? "واتساب" : "WhatsApp",
      desc: isAr ? "انضم لمجتمعنا على واتساب" : "Join our WhatsApp community",
      href: links?.whatsapp_community_url || (waNumber ? `https://wa.me/${waNumber}` : ""),
      color: "bg-[hsl(142_70%_45%)]",
    },
    {
      Icon: TelegramIcon,
      label: isAr ? "تيليجرام" : "Telegram",
      desc: isAr ? "قناتنا على تيليجرام" : "Our Telegram channel",
      href: links?.telegram_url || "",
      color: "bg-[hsl(200_85%_50%)]",
    },
    {
      Icon: Instagram,
      label: "Instagram",
      desc: isAr ? "تابعنا على إنستجرام" : "Follow on Instagram",
      href: links?.instagram_page_url || "",
      color: "bg-[linear-gradient(135deg,hsl(265_70%_50%),hsl(330_75%_55%)_45%,hsl(20_85%_60%)_85%,hsl(45_90%_60%))]",
    },
    {
      Icon: Facebook,
      label: "Facebook",
      desc: isAr ? "صفحتنا على فيسبوك" : "Our Facebook page",
      href: links?.facebook_page_url || "",
      color: "bg-[hsl(220_75%_50%)]",
    },
    {
      Icon: Youtube,
      label: "YouTube",
      desc: isAr ? "اشترك في قناتنا" : "Subscribe on YouTube",
      href: links?.youtube_url || "",
      color: "bg-[hsl(0_75%_50%)]",
    },
  ];

  return (
    <div className="relative min-h-screen bg-background">
      <Header />
      <main className="container max-w-5xl py-10 sm:py-16 lg:py-20">
        <div className="text-center mb-10">
          <div className="inline-flex items-center rounded-full bg-secondary px-5 py-1.5 text-sm font-semibold text-primary mb-5">
            {t("nav.contact")}
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl mb-4">
            {isAr ? "تواصل معنا" : "Get in touch"}
          </h1>
          <p className="text-base sm:text-lg text-foreground/70 max-w-xl mx-auto">
            {isAr
              ? "ابعتلنا بياناتك وانضم لمجتمع وميض على القنوات اللي تفضلها."
              : "Send us your details and join the Wameedh community on your favorite channels."}
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl bg-card border border-border shadow-card p-6 sm:p-8 space-y-5"
          >
            <div className="space-y-2">
              <Label htmlFor="name">{t("lead.name")}</Label>
              <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={200} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t("lead.email")}</Label>
              <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} maxLength={320} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">{t("lead.phone")}</Label>
              <Input id="phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={40} placeholder="+20 1xx xxx xxxx" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">{t("lead.message")}</Label>
              <Textarea id="message" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} maxLength={2000} rows={4} />
            </div>
            <Button type="submit" variant="hero" size="lg" className="w-full" disabled={submitting}>
              <Send />
              {submitting ? "…" : t("lead.submit")}
            </Button>
          </form>

          <div className="space-y-4">
            <h2 className="text-xl sm:text-2xl mb-2">
              {isAr ? "انضم لمجتمع وميض" : "Join the Wameedh community"}
            </h2>
            {channels.map((c, i) => {
              const valid = !!c.href;
              return (
                <a
                  key={i}
                  href={c.href || "#"}
                  target={valid ? "_blank" : undefined}
                  rel={valid ? "noopener noreferrer" : undefined}
                  onClick={(e) => { if (!valid) e.preventDefault(); }}
                  className={`flex items-center gap-4 rounded-2xl p-4 sm:p-5 border border-border bg-card hover:shadow-elevate hover:-translate-y-0.5 transition-all ${!valid ? "opacity-60 cursor-not-allowed" : ""}`}
                >
                  <div className={`${c.color} grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white shadow-card`}>
                    <c.Icon className="h-6 w-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold">{c.label}</div>
                    <div className="text-sm text-foreground/70 truncate">{c.desc}</div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Contact;
