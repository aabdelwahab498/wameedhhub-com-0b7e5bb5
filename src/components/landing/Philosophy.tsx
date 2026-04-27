import { useI18n } from "@/lib/i18n";
import philosophyImg from "@/assets/philosophy-portrait.webp";
import { Compass, Star, Users } from "lucide-react";

export const Philosophy = () => {
  const { t } = useI18n();

  const diff = [
    { icon: Compass, title: t("diff.tailored.title"), body: t("diff.tailored.body") },
    { icon: Star, title: t("diff.proven.title"), body: t("diff.proven.body") },
    { icon: Users, title: t("diff.real.title"), body: t("diff.real.body") },
  ];

  return (
    <section className="py-12 sm:py-20 lg:py-28">
      <div className="container">
        {/* Top split: text + portrait */}
        <div className="grid lg:grid-cols-2 gap-8 sm:gap-10 lg:gap-16 items-center mb-12 sm:mb-20">
          <div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl mb-4 sm:mb-6">{t("philosophy.title")}</h2>
            <p className="text-base sm:text-lg text-foreground/70 leading-relaxed">{t("philosophy.body")}</p>
          </div>
          <div className="relative">
            <div className="rounded-3xl overflow-hidden bg-pastel-yellow">
              <img
                src={philosophyImg}
                alt="Coach portrait"
                width={800}
                height={700}
                className="w-full h-auto"
                loading="lazy"
              />
            </div>
            {/* Floating emoji-style cards */}
            <div className="absolute -top-4 -left-4 hidden sm:grid h-14 w-14 place-items-center rounded-2xl bg-card shadow-card text-2xl">✅</div>
            <div className="absolute top-1/2 -right-3 hidden sm:grid h-14 w-14 place-items-center rounded-2xl bg-card shadow-card text-2xl">🤝</div>
            <div className="absolute bottom-6 -left-5 hidden sm:grid h-14 w-14 place-items-center rounded-2xl bg-card shadow-card text-2xl">🔥</div>
          </div>
        </div>

        {/* Difference grid */}
        <h2 className="text-center text-3xl sm:text-4xl lg:text-5xl mb-8 sm:mb-12">{t("diff.title")}</h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
          {diff.map((d, i) => (
            <div key={i} className="rounded-2xl bg-card border border-border p-5 sm:p-6 shadow-card">
              <d.icon className="h-6 w-6 text-foreground/70 mb-3 sm:mb-4" />
              <h3 className="text-base sm:text-lg mb-2">{d.title}</h3>
              <p className="text-sm text-foreground/70 leading-relaxed">{d.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
