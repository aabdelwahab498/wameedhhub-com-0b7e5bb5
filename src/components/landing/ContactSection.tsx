import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const schema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const ContactSection = () => {
  const { t } = useI18n();
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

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
        message: parsed.data.message || null,
        source: "contact-section",
      });
      if (error) throw error;
      toast.success(t("lead.success"));
      setForm({ name: "", email: "", message: "" });
      supabase.functions
        .invoke("lead-automation", { body: { ...parsed.data } })
        .catch(() => {});
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("lead.error");
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-12 sm:py-20 lg:py-28">
      <div className="container max-w-2xl">
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center rounded-full bg-secondary px-4 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-4 sm:mb-6">
            {t("contact.eyebrow")}
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl mb-4 sm:mb-5 leading-[1.05]">
            {t("contact.title")}
          </h2>
          <p className="text-base sm:text-lg text-foreground/70 max-w-xl mx-auto leading-relaxed">
            {t("contact.subtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder={t("contact.name")}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            maxLength={200}
            required
            className="w-full rounded-2xl bg-card border border-border px-6 py-4 text-base placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 transition-colors"
          />
          <input
            type="email"
            placeholder={t("contact.email")}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            maxLength={320}
            required
            className="w-full rounded-2xl bg-card border border-border px-6 py-4 text-base placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 transition-colors"
          />
          <textarea
            placeholder={t("contact.message")}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            maxLength={2000}
            rows={4}
            className="w-full rounded-2xl bg-card border border-border px-6 py-4 text-base placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 transition-colors resize-none"
          />
          <div className="pt-2">
            <Button type="submit" variant="hero" size="lg" disabled={submitting}>
              {submitting ? "…" : t("contact.send")}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
};
