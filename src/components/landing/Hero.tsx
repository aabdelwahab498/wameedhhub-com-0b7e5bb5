import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import heroVisual from "@/assets/hero-visual.jpg";
import { ArrowRight, Calendar } from "lucide-react";

export const Hero = () => {
  const { t, dir } = useI18n();
  return (
    <section className="relative overflow-hidden pt-16 pb-24 lg:pt-24 lg:pb-32">
      {/* Glow orbs */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/4 -left-20 h-96 w-96 rounded-full bg-primary/30 blur-[120px] animate-glow-pulse" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-secondary/30 blur-[120px] animate-glow-pulse" style={{ animationDelay: "2s" }} />
        <div className="absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-accent/20 blur-[100px]" />
      </div>

      <div className="container grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        <div className="animate-fade-in">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-semibold text-primary mb-6">
            {t("hero.badge")}
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold leading-[1.05] mb-6">
            <span className="gradient-text">{t("hero.title")}</span>
          </h1>
          <p className="text-lg lg:text-xl text-muted-foreground mb-8 max-w-xl">
            {t("hero.subtitle")}
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <a href="#contact">
              <Button variant="hero" size="xl" className="w-full sm:w-auto">
                {t("hero.cta.primary")}
                <ArrowRight className={dir === "rtl" ? "rotate-180" : ""} />
              </Button>
            </a>
            <a href="#contact">
              <Button variant="glow" size="xl" className="w-full sm:w-auto">
                <Calendar />
                {t("hero.cta.secondary")}
              </Button>
            </a>
          </div>

          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-accent shadow-[0_0_10px_hsl(var(--accent))]" />
              <span className="font-semibold">{t("hero.stat1")}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-secondary shadow-[0_0_10px_hsl(var(--secondary))]" />
              <span className="font-semibold">{t("hero.stat2")}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-primary shadow-[0_0_10px_hsl(var(--primary))]" />
              <span className="font-semibold">{t("hero.stat3")}</span>
            </div>
          </div>
        </div>

        <div className="relative animate-scale-in">
          <div className="absolute -inset-4 bg-gradient-primary opacity-30 blur-3xl rounded-full" />
          <div className="relative rounded-2xl overflow-hidden border border-border/60 shadow-elevate">
            <img
              src={heroVisual}
              alt="AI-powered marketing automation visualization"
              width={1280}
              height={960}
              className="w-full h-auto"
            />
          </div>
          {/* Floating cards */}
          <div className="absolute -top-4 -left-4 hidden md:block glass rounded-xl px-4 py-3 shadow-card animate-float">
            <div className="text-xs text-muted-foreground">Conversion</div>
            <div className="text-lg font-bold gradient-text">+47.2%</div>
          </div>
          <div className="absolute -bottom-4 -right-4 hidden md:block glass rounded-xl px-4 py-3 shadow-card animate-float" style={{ animationDelay: "1.5s" }}>
            <div className="text-xs text-muted-foreground">Active leads</div>
            <div className="text-lg font-bold text-accent">1,284</div>
          </div>
        </div>
      </div>
    </section>
  );
};
