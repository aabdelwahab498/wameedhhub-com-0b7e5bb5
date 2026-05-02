import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";

interface PortfolioRow {
  id: string;
  slug: string;
  title_en: string;
  title_ar: string | null;
  short_description_en: string;
  short_description_ar: string | null;
  image_url: string | null;
  live_url: string;
  is_client_live: boolean;
}

export const Portfolio = () => {
  const { t, lang } = useI18n();
  const isAr = lang === "ar";
  const [items, setItems] = useState<PortfolioRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("portfolio_projects")
      .select("id, slug, title_en, title_ar, short_description_en, short_description_ar, image_url, live_url, is_client_live")
      .eq("active", true)
      .order("position", { ascending: true })
      .then(({ data }) => {
        setItems((data as PortfolioRow[]) ?? []);
        setLoading(false);
      });
  }, []);

  if (!loading && items.length === 0) return null;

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
          <p className="text-muted-foreground text-base sm:text-lg">{t("portfolio.subtitle")}</p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2 xl:gap-8 mb-10">
          {items.map((p) => {
            const title = isAr ? p.title_ar || p.title_en : p.title_en;
            const desc = isAr ? p.short_description_ar || p.short_description_en : p.short_description_en;
            return (
              <Card
                key={p.id}
                className="group overflow-hidden border-border/60 bg-card hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  {p.image_url && (
                    <img
                      src={p.image_url}
                      alt={`${title} screenshot`}
                      loading="lazy"
                      decoding="async"
                      width={1600}
                      height={1000}
                      sizes="(min-width: 1280px) 560px, (min-width: 640px) 45vw, 100vw"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  {p.is_client_live && (
                    <Badge className="absolute top-3 end-3 bg-background/90 text-foreground border border-border backdrop-blur-sm">
                      {t("portfolio.liveBadge")}
                    </Badge>
                  )}
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold mb-2 group-hover:text-primary transition-colors">{title}</h3>
                  <p className="text-sm text-muted-foreground mb-5 line-clamp-2">{desc}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <Link to={`/portfolio/${p.slug}`}>
                        {t("portfolio.viewDetails")}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                    {p.live_url && (
                      <Button asChild size="sm" variant="outline">
                        <a
                          href={p.live_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${title} – ${t("portfolio.liveDemo")}`}
                        >
                          {t("portfolio.liveDemo")}
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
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
