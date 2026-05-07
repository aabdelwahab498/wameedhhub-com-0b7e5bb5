import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export const FinalCTA = () => {
  const { t } = useI18n();
  return (
    <section className="py-10 sm:py-12 lg:py-16">
      <div className="container">
        <div className="rounded-3xl bg-gradient-cta-bg border border-border p-6 sm:p-10 lg:p-16 text-center shadow-card">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl mb-3 sm:mb-4">{t("finalCta.title")}</h2>
          <p className="text-base sm:text-lg text-foreground/70 mb-6 sm:mb-8">{t("finalCta.body")}</p>
          <a href="/contact">
            <Button variant="hero" size="lg">{t("finalCta.button")}</Button>
          </a>
        </div>
      </div>
    </section>
  );
};
