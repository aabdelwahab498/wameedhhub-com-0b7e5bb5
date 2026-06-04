import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, CheckCircle2 } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import NotFound from "./NotFound";

interface ProjectRow {
  id: string;
  slug: string;
  title_en: string;
  title_ar: string | null;
  short_description_en: string;
  short_description_ar: string | null;
  overview_en: string;
  overview_ar: string | null;
  problem_en: string;
  problem_ar: string | null;
  solution_en: string;
  solution_ar: string | null;
  technologies: string[];
  image_url: string | null;
  live_url: string;
  is_client_live: boolean;
}

const PortfolioDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const { t, lang } = useI18n();
  const isAr = lang === "ar";
  const [project, setProject] = useState<ProjectRow | null>(null);
  const [related, setRelated] = useState<ProjectRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data: p } = await supabase
        .from("portfolio_projects")
        .select("*")
        .eq("slug", slug)
        .eq("active", true)
        .maybeSingle();
      if (cancelled) return;
      setProject((p as ProjectRow) ?? null);
      if (p) {
        const { data: rel } = await supabase
          .from("portfolio_projects")
          .select("*")
          .eq("active", true)
          .neq("id", (p as ProjectRow).id)
          .order("position", { ascending: true })
          .limit(3);
        if (!cancelled) setRelated((rel as ProjectRow[]) ?? []);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container mx-auto px-4 py-20 text-center text-muted-foreground">
          {isAr ? "جارٍ التحميل..." : "Loading..."}
        </main>
      </div>
    );
  }

  if (!project) return <NotFound />;

  const title = isAr ? project.title_ar || project.title_en : project.title_en;
  const short = isAr ? project.short_description_ar || project.short_description_en : project.short_description_en;
  const overview = isAr ? project.overview_ar || project.overview_en : project.overview_en;
  const problem = isAr ? project.problem_ar || project.problem_en : project.problem_en;
  const solution = isAr ? project.solution_ar || project.solution_en : project.solution_en;
  const pageTitle = `${title} — ${isAr ? "أعمال وميض" : "Wameedh Portfolio"}`.slice(0, 60);
  const pageDesc = (short || overview || "").slice(0, 160);

  return (
    <div className="min-h-screen bg-background">
      <PortfolioMeta title={pageTitle} description={pageDesc} slug={project.slug} />
      <Header />
      <main className="container mx-auto px-4 py-10 sm:py-16">
        <Link
          to="/#portfolio"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("portfolio.back")}
        </Link>

        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            {project.is_client_live && (
              <Badge variant="outline" className="mb-3">
                {t("portfolio.liveBadge")}
              </Badge>
            )}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">{title}</h1>
            <p className="text-lg text-muted-foreground">{short}</p>
          </div>

          {project.image_url && (
            <div className="rounded-2xl overflow-hidden border border-border bg-muted mb-12 shadow-lg aspect-[16/10]">
              <img
                src={project.image_url}
                alt={`${title} screenshot`}
                width={1600}
                height={1000}
                decoding="async"
                fetchPriority="high"
                sizes="(min-width: 1024px) 896px, 100vw"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {overview && (
            <section className="mb-10">
              <h2 className="text-2xl font-bold mb-3">{t("portfolio.overview")}</h2>
              <p className="text-muted-foreground leading-relaxed">{overview}</p>
            </section>
          )}

          <div className="grid gap-8 sm:grid-cols-2 mb-10">
            {problem && (
              <section className="rounded-xl border border-border bg-card p-6">
                <h3 className="text-lg font-bold mb-2">{t("portfolio.problem")}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{problem}</p>
              </section>
            )}
            {solution && (
              <section className="rounded-xl border border-border bg-card p-6">
                <h3 className="text-lg font-bold mb-2">{t("portfolio.solution")}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{solution}</p>
              </section>
            )}
          </div>

          {project.technologies.length > 0 && (
            <section className="mb-12">
              <h2 className="text-2xl font-bold mb-4">{t("portfolio.tech")}</h2>
              <div className="flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary text-secondary-foreground text-sm font-medium"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                    {tech}
                  </span>
                ))}
              </div>
            </section>
          )}

          {project.live_url && (
            <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-8 sm:p-10 text-center mb-16">
              <h2 className="text-2xl sm:text-3xl font-bold mb-3">{t("portfolio.ctaTitle")}</h2>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">{t("portfolio.ctaSubtitle")}</p>
              <Button asChild size="lg">
                <a href={project.live_url} target="_blank" rel="noopener noreferrer">
                  {t("portfolio.ctaButton")}
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </div>
          )}

          {related.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold mb-6">{t("portfolio.related")}</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {related.map((r) => {
                  const rTitle = isAr ? r.title_ar || r.title_en : r.title_en;
                  return (
                    <Link
                      key={r.id}
                      to={`/portfolio/${r.slug}`}
                      className="group rounded-xl overflow-hidden border border-border bg-card hover:shadow-md hover:-translate-y-0.5 transition-all"
                    >
                      <div className="aspect-[16/10] overflow-hidden bg-muted">
                        {r.image_url && (
                          <img
                            src={r.image_url}
                            alt={rTitle}
                            loading="lazy"
                            decoding="async"
                            width={1600}
                            height={1000}
                            sizes="(min-width: 640px) 33vw, 100vw"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-sm group-hover:text-primary transition-colors">
                          {rTitle}
                        </h3>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

function PortfolioMeta({ title, description, slug }: { title: string; description: string; slug: string }) {
  useDocumentMeta({
    title,
    description,
    path: `/portfolio/${slug}`,
    ogType: "article",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: title,
      description,
      url: `https://wameedhhub.com/portfolio/${slug}`,
    },
  });
  return null;
}

export default PortfolioDetail;
