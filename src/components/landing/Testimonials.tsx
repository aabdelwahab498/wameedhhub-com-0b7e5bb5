import { useI18n } from "@/lib/i18n";

export const Testimonials = () => {
  const { t } = useI18n();
  const items = [
    { q: t("t1.quote"), n: t("t1.name"), r: t("t1.role"), tone: "bg-pastel-blue" },
    { q: t("t2.quote"), n: t("t2.name"), r: t("t2.role"), tone: "bg-pastel-violet" },
    { q: t("t3.quote"), n: t("t3.name"), r: t("t3.role"), tone: "bg-pastel-yellow" },
  ];
  return (
    <section id="testimonials" className="py-20 lg:py-28">
      <div className="container">
        <h2 className="text-center text-4xl lg:text-5xl mb-14">{t("testimonials.title")}</h2>
        <div className="grid md:grid-cols-3 gap-5">
          {items.map((it, i) => (
            <div key={i} className={`${it.tone} rounded-3xl p-7 flex flex-col shadow-card`}>
              <p className="text-base leading-relaxed mb-6 flex-grow">"{it.q}"</p>
              <div className="pt-4 border-t border-foreground/10">
                <div className="font-semibold">{it.n}</div>
                <div className="text-sm opacity-70 mt-1">{it.r}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
