import { useI18n } from "@/lib/i18n";
import { Quote, Star } from "lucide-react";

export const Testimonials = () => {
  const { t } = useI18n();
  const items = [
    { q: t("t1.quote"), n: t("t1.name"), r: t("t1.role") },
    { q: t("t2.quote"), n: t("t2.name"), r: t("t2.role") },
    { q: t("t3.quote"), n: t("t3.name"), r: t("t3.role") },
  ];
  return (
    <section id="testimonials" className="py-24 bg-muted/30 relative overflow-hidden">
      <div className="pointer-events-none absolute top-0 right-0 h-96 w-96 rounded-full bg-primary/10 blur-[100px]" />
      <div className="container relative">
        <div className="text-center mb-14">
          <div className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            {t("testimonials.eyebrow")}
          </div>
          <h2 className="text-4xl lg:text-5xl font-bold">{t("testimonials.title")}</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {items.map((it, i) => (
            <div key={i} className="p-7 rounded-2xl bg-card border border-border shadow-card flex flex-col">
              <Quote className="h-8 w-8 text-primary/40 mb-4" />
              <p className="text-base leading-relaxed mb-6 flex-grow">{it.q}</p>
              <div className="flex items-center justify-between pt-4 border-t border-border">
                <div>
                  <div className="font-semibold">{it.n}</div>
                  <div className="text-sm text-muted-foreground">{it.r}</div>
                </div>
                <div className="flex gap-0.5 text-accent">
                  {Array.from({ length: 5 }).map((_, k) => (
                    <Star key={k} className="h-4 w-4 fill-current" />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
