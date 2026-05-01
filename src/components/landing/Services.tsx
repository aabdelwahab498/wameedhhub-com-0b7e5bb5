import { useI18n } from "@/lib/i18n";
import { CheckCircle2 } from "lucide-react";

export const Services = () => {
  const { t } = useI18n();

  const cards = [
    {
      title: t("support.service.title"),
      bg: "bg-pastel-violet",
      check: "text-primary",
      items: [
        t("support.service.f1"),
        t("support.service.f2"),
        t("support.service.f3"),
        t("support.service.f4"),
      ],
      note: t("support.service.note"),
    },
    {
      title: t("support.school.title"),
      bg: "bg-pastel-blue",
      check: "text-sky-700",
      items: [
        t("support.school.f1"),
        t("support.school.f2"),
        t("support.school.f3"),
      ],
      note: t("support.school.note"),
    },
    {
      title: t("support.courses.title"),
      bg: "bg-pastel-peach",
      check: "text-orange-700",
      items: [
        t("support.courses.f1"),
        t("support.courses.f2"),
        t("support.courses.f3"),
        t("support.courses.f4"),
        t("support.courses.f5"),
        t("support.courses.f6"),
        t("support.courses.f7"),
      ],
      note: t("support.courses.note"),
    },
  ];

  return (
    <section id="services" className="py-12 sm:py-20 lg:py-28">
      <div className="container">
        <h2 className="text-center text-3xl sm:text-4xl lg:text-5xl mb-8 sm:mb-14">{t("support.title")}</h2>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
          {cards.map((card, i) => (
            <div
              key={i}
              className={`${card.bg} rounded-3xl p-5 sm:p-7 lg:p-8 flex flex-col h-full shadow-card hover:shadow-elevate transition-shadow duration-300`}
            >
              <h3 className="text-2xl sm:text-3xl mb-4 sm:mb-6">{card.title}</h3>
              <ul className="space-y-3 sm:space-y-3.5 mb-5 sm:mb-6 flex-grow">
                {card.items.map((item, k) => (
                  <li key={k} className="flex items-start gap-3 text-sm sm:text-base">
                    <CheckCircle2 className={`${card.check} h-5 w-5 shrink-0 mt-0.5`} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs sm:text-sm opacity-80 leading-relaxed">{card.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
