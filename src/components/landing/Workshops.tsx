import { useI18n } from "@/lib/i18n";
import { Play, BarChart3, Code2 } from "lucide-react";

export const Workshops = () => {
  const { t } = useI18n();

  const items = [
    {
      title: t("workshops.w1.title"),
      body: t("workshops.w1.body"),
      date: "30.09.2025",
      Icon: Play,
      tone: "bg-pastel-violet",
      iconColor: "text-primary",
      pattern: "stripes-violet",
    },
    {
      title: t("workshops.w2.title"),
      body: t("workshops.w2.body"),
      date: "09.10.2025",
      Icon: BarChart3,
      tone: "bg-pastel-yellow",
      iconColor: "text-amber-600",
      pattern: "stripes-yellow",
    },
    {
      title: t("workshops.w3.title"),
      body: t("workshops.w3.body"),
      date: "18.10.2025",
      Icon: Code2,
      tone: "bg-pastel-blue",
      iconColor: "text-sky-700",
      pattern: "stripes-blue",
    },
  ];

  return (
    <section className="py-12 sm:py-20 lg:py-28">
      <div className="container">
        <h2 className="text-center text-3xl sm:text-4xl lg:text-5xl mb-8 sm:mb-12">{t("workshops.title")}</h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {items.map((w, i) => (
            <article key={i} className="rounded-2xl bg-card border border-border overflow-hidden shadow-card hover:shadow-elevate transition-shadow">
              {/* Cover */}
              <div className={`${w.tone} relative h-36 sm:h-44 grid place-items-center overflow-hidden`}>
                <div
                  className="absolute inset-0 opacity-40"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(45deg, currentColor 0 2px, transparent 2px 14px)",
                    color: "rgba(0,0,0,0.15)",
                  }}
                />
                <div className="relative grid h-16 w-24 sm:h-20 sm:w-32 place-items-center rounded-xl bg-card shadow-card">
                  <w.Icon className={`h-7 w-7 sm:h-9 sm:w-9 ${w.iconColor}`} />
                </div>
              </div>
              <div className="p-5 sm:p-6">
                <h3 className="text-base sm:text-lg mb-2">{w.title}</h3>
                <p className="text-sm text-foreground/70 leading-relaxed mb-4">{w.body}</p>
                <div className="text-sm font-medium text-foreground/80">{w.date}</div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
