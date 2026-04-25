import { useI18n } from "@/lib/i18n";
import { Facebook, Instagram, Linkedin } from "lucide-react";

export const FollowJourney = () => {
  const { t } = useI18n();

  const channels = [
    {
      Icon: Facebook,
      title: t("follow.facebook.title"),
      body: t("follow.facebook.body"),
      href: "#",
      bg: "bg-[hsl(220_55%_50%)]",
      iconColor: "text-[hsl(220_85%_55%)]",
    },
    {
      Icon: Instagram,
      title: t("follow.instagram.title"),
      body: t("follow.instagram.body"),
      href: "#",
      // Instagram-style gradient
      bg: "bg-[linear-gradient(135deg,hsl(265_70%_50%),hsl(330_75%_55%)_45%,hsl(20_85%_60%)_85%,hsl(45_90%_60%))]",
      iconColor: "text-[hsl(330_75%_55%)]",
    },
    {
      Icon: Linkedin,
      title: t("follow.linkedin.title"),
      body: t("follow.linkedin.body"),
      href: "#",
      bg: "bg-[hsl(200_70%_28%)]",
      iconColor: "text-[hsl(205_85%_45%)]",
    },
  ];

  return (
    <section className="py-20 lg:py-24">
      <div className="container">
        <div className="text-center mb-12 max-w-2xl mx-auto">
          <h2 className="text-4xl lg:text-5xl mb-4">{t("follow.title")}</h2>
          <p className="text-lg text-foreground/70">{t("follow.subtitle")}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-5 lg:gap-6">
          {channels.map((c, i) => (
            <a
              key={i}
              href={c.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`${c.bg} group rounded-3xl p-8 lg:p-10 text-center text-white shadow-card hover:shadow-elevate hover:-translate-y-1 transition-all duration-300 block`}
            >
              <div className={`mx-auto mb-5 grid h-12 w-12 place-items-center rounded-xl bg-white shadow-card`}>
                <c.Icon className={`h-6 w-6 ${c.iconColor}`} fill="currentColor" />
              </div>
              <h3 className="text-xl text-white mb-3">{c.title}</h3>
              <p className="text-sm text-white/85 leading-relaxed max-w-xs mx-auto">{c.body}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};
