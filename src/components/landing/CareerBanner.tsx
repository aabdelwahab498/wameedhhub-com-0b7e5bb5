import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export const CareerBanner = () => {
  const { t } = useI18n();
  return (
    <section className="py-8 sm:py-12">
      <div className="container">
        <div className="text-center mb-6 sm:mb-8">
          <a href="#contact">
            <Button variant="hero" size="lg">{t("career.cta")}</Button>
          </a>
        </div>
        <div className="rounded-3xl bg-card border border-border shadow-card p-6 sm:p-10 lg:p-14">
          <h2 className="text-2xl sm:text-3xl lg:text-5xl text-center max-w-4xl mx-auto leading-[1.2]">
            {t("career.title")}
          </h2>
        </div>
      </div>
    </section>
  );
};
