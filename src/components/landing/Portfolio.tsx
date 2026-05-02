import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { portfolioProjects } from "@/data/portfolio";
import { useI18n } from "@/lib/i18n";

export const Portfolio = () => {
  const { t } = useI18n();

  return (
    <section id="portfolio" className="relative py-12 sm:py-20 lg:py-28">
      <div className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block text-xs font-semibold uppercase tracking-[0.2em] text-primary mb-3">
            {t("portfolio.eyebrow")}
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">
            {t("portfolio.title")}
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg">
            {t("portfolio.subtitle")}
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:gap-8 mb-10">
          {portfolioProjects.map((p) => {
            const title = t(`${p.i18nKey}.title`);
            return (
              <Card
                key={p.slug}
                className="group overflow-hidden border-border/60 bg-card hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  <img
                    src={p.image}
                    alt={`${title} screenshot`}
                    loading="lazy"
                    width={1280}
                    height={832}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {p.isClientLive && (
                    <Badge className="absolute top-3 end-3 bg-background/90 text-foreground border border-border backdrop-blur-sm">
                      {t("portfolio.liveBadge")}
                    </Badge>
                  )}
                </div>

                <div className="p-6">
                  <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">
                    {title}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-5 line-clamp-2">
                    {t(`${p.i18nKey}.short`)}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <Link to={`/portfolio/${p.slug}`}>
                        {t("portfolio.viewDetails")}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <a
                        href={p.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${title} – ${t("portfolio.liveDemo")}`}
                      >
                        {t("portfolio.liveDemo")}
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Info className="h-4 w-4" />
          <span>{t("portfolio.note")}</span>
        </div>
      </div>
    </section>
  );
};
