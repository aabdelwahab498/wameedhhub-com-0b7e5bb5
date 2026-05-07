import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import aboutTeam from "@/assets/about-team.avif";

export const AboutSection = () => {
  const { t } = useI18n();
  return (
    <section id="about" className="py-12 sm:py-20 lg:py-28 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[20rem] sm:h-[28rem] w-[90%] sm:w-[40rem] rounded-full bg-secondary/30 blur-[120px]" />
      </div>
      <div className="container max-w-4xl text-center">
        <div className="inline-flex items-center rounded-full bg-secondary px-4 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-4 sm:mb-6">
          {t("about.eyebrow")}
        </div>
        <h2 className="text-3xl sm:text-4xl lg:text-6xl mb-6 sm:mb-10 leading-[1.1]">{t("about.title")}</h2>

        <div className="relative mx-auto max-w-2xl mb-6 sm:mb-8">
          <div className="absolute -inset-4 bg-gradient-glow opacity-70 blur-3xl -z-10" />
          <img
            src={aboutTeam}
            alt="Our team collaborating"
            width={1024}
            height={700}
            className="w-full h-auto rounded-3xl shadow-card"
            loading="lazy"
          />
        </div>

        <p className="text-base sm:text-lg text-foreground/70 mb-6 sm:mb-8 max-w-2xl mx-auto leading-relaxed">
          {t("about.body")}
        </p>
        <a href="/contact">
          <Button variant="hero" size="lg">{t("about.cta")}</Button>
        </a>
      </div>
    </section>
  );
};
