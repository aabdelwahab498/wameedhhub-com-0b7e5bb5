import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, CheckCircle2 } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getProjectBySlug, portfolioProjects } from "@/data/portfolio";
import NotFound from "./NotFound";

const PortfolioDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const project = slug ? getProjectBySlug(slug) : undefined;

  if (!project) return <NotFound />;

  const related = portfolioProjects.filter((p) => p.slug !== project.slug).slice(0, 3);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container mx-auto px-4 py-10 sm:py-16">
        <Link
          to="/#portfolio"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to portfolio
        </Link>

        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            {project.isClientLive && (
              <Badge variant="outline" className="mb-3">
                Live client site
              </Badge>
            )}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-4">
              {project.title}
            </h1>
            <p className="text-lg text-muted-foreground">{project.shortDescription}</p>
          </div>

          <div className="rounded-2xl overflow-hidden border border-border bg-muted mb-12 shadow-lg">
            <img
              src={project.image}
              alt={`${project.title} screenshot`}
              width={1280}
              height={832}
              className="w-full h-auto"
            />
          </div>

          <section className="mb-10">
            <h2 className="text-2xl font-bold mb-3">Project overview</h2>
            <p className="text-muted-foreground leading-relaxed">{project.overview}</p>
          </section>

          <div className="grid gap-8 sm:grid-cols-2 mb-10">
            <section className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-bold mb-2">The problem</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{project.problem}</p>
            </section>
            <section className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-bold mb-2">Our solution</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{project.solution}</p>
            </section>
          </div>

          <section className="mb-12">
            <h2 className="text-2xl font-bold mb-4">Technologies used</h2>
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

          <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/10 via-card to-card p-8 sm:p-10 text-center mb-16">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">See it live</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Explore the live website and experience the final result for yourself.
            </p>
            <Button asChild size="lg">
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                Visit Live Website
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          </div>

          {related.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold mb-6">More projects</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {related.map((r) => (
                  <Link
                    key={r.slug}
                    to={`/portfolio/${r.slug}`}
                    className="group rounded-xl overflow-hidden border border-border bg-card hover:shadow-md hover:-translate-y-0.5 transition-all"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-muted">
                      <img
                        src={r.image}
                        alt={r.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-sm group-hover:text-primary transition-colors">
                        {r.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PortfolioDetail;
