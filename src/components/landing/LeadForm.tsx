import { useState, useEffect } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MessageCircle, Send } from "lucide-react";



const schema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const LeadForm = () => {
  const { t } = useI18n();
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState<string | null>(null);

  useEffect(() => {
    supabase.from("app_settings_public").select("whatsapp_number").limit(1).maybeSingle()
      .then(({ data }) => { if (data?.whatsapp_number) setWhatsappNumber(data.whatsapp_number); });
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
        phone: parsed.data.phone || null,
        message: parsed.data.message || null,
      });
      if (error) throw error;
      toast.success(t("lead.success"));
      setForm({ name: "", email: "", phone: "", message: "" });

      // Fire-and-forget automation hook (n8n / email)
      supabase.functions.invoke("lead-automation", {
        body: { ...parsed.data },
      }).catch(() => { /* non-blocking */ });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("lead.error");
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappLink = () => {
    const text = encodeURIComponent(
      `Hi! I'm interested in your services.${form.name ? ` My name is ${form.name}.` : ""}`
    );
    const cleaned = (whatsappNumber || "").replace(/[^\d]/g, "");
    return `https://wa.me/${cleaned}?text=${text}`;
  };

  return (
    <section id="contact" className="py-20 lg:py-28 relative">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-0 left-1/4 h-80 w-80 rounded-full bg-secondary/30 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-info/30 blur-[120px]" />
      </div>
      <div className="container max-w-2xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center rounded-full bg-secondary px-5 py-1.5 text-sm font-semibold text-primary mb-5">
            {t("lead.eyebrow")}
          </div>
          <h2 className="text-4xl lg:text-5xl mb-4">{t("lead.title")}</h2>
          <p className="text-lg text-foreground/70">{t("lead.subtitle")}</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-card border border-border shadow-card p-6 sm:p-8 space-y-5"
        >
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label htmlFor="name">{t("lead.name")}</Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                maxLength={200}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{t("lead.email")}</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                maxLength={320}
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">{t("lead.phone")}</Label>
            <Input
              id="phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              maxLength={40}
              placeholder="+1 555 123 4567"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message">{t("lead.message")}</Label>
            <Textarea
              id="message"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              maxLength={2000}
              rows={4}
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button type="submit" variant="hero" size="lg" className="flex-1" disabled={submitting}>
              <Send />
              {submitting ? "…" : t("lead.submit")}
            </Button>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex-1">
              <Button type="button" variant="glow" size="lg" className="w-full">
                <MessageCircle />
                {t("lead.whatsapp")}
              </Button>
            </a>
          </div>
        </form>
      </div>
    </section>
  );
};
