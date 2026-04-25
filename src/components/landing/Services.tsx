import { useI18n } from "@/lib/i18n";
import { Code2, Zap, Network } from "lucide-react";

export const Services = () => {
  const { t } = useI18n();
  const services = [
    {
      icon: Code2,
      title: t("services.web.title"),
      desc: t("services.web.desc"),
      tone: "primary" as const,
    },
    {
      icon: Zap,
      title: t("services.marketing.title"),
      desc: t("services.marketing.desc"),
      tone: "secondary" as const,
    },
    {
      icon: Network,
      title: t("services.systems.title"),
      desc: t("services.systems.desc"),
      tone: "accent" as const,
    },
  ];

  const toneClasses = {
    primary: "bg-primary/10 text-primary",
    secondary: "bg-secondary/10 text-secondary",
    accent: "bg-accent/15 text-accent",
  };

  return (
    <section id="services" className="py-24 lg:py-32">
      <div className="container">
        <div className="text-center mb-16 max-w-2xl mx-auto">
          <div className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            {t("services.eyebrow")}
          </div>
          <h2 className="text-4xl lg:text-5xl font-bold mb-4">{t("services.title")}</h2>
          <p className="text-lg text-muted-foreground">{t("services.subtitle")}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {services.map((s, i) => (
            <div
              key={i}
              className="group relative p-8 rounded-2xl bg-card border border-border hover:border-primary/40 shadow-card hover:shadow-elevate transition-all duration-300 hover:-translate-y-1"
            >
              <div className={`mb-6 inline-grid h-14 w-14 place-items-center rounded-xl ${toneClasses[s.tone]} group-hover:scale-110 transition-transform`}>
                <s.icon className="h-7 w-7" />
              </div>
              <h3 className="text-xl font-bold mb-3">{s.title}</h3>
              <p className="text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
