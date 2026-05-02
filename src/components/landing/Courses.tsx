import { useI18n } from "@/lib/i18n";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { GraduationCap, Rocket, ShoppingBag, Sparkles, BookOpen, Megaphone, Clock, Boxes } from "lucide-react";

export const Courses = () => {
  const { t, lang } = useI18n();

  const items = [
    { Icon: Rocket, title: t("support.courses.f1"), tone: "bg-pastel-violet", color: "text-primary" },
    { Icon: Sparkles, title: t("support.courses.f2"), tone: "bg-pastel-yellow", color: "text-amber-600" },
    { Icon: ShoppingBag, title: t("support.courses.f3"), tone: "bg-pastel-blue", color: "text-sky-700" },
    { Icon: Boxes, title: t("support.courses.f4"), tone: "bg-pastel-violet", color: "text-primary" },
    { Icon: BookOpen, title: t("support.courses.f5"), tone: "bg-pastel-yellow", color: "text-amber-600" },
    { Icon: Megaphone, title: t("support.courses.f6"), tone: "bg-pastel-blue", color: "text-sky-700" },
    { Icon: Clock, title: t("support.courses.f7"), tone: "bg-pastel-violet", color: "text-primary" },
  ];

  return (
    <section id="courses" className="py-12 sm:py-20 lg:py-28">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-4">
            <GraduationCap className="h-4 w-4" />
            {t("support.courses.title")}
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl mb-4">
            {lang === "ar" ? "كورساتنا" : "Our Courses"}
          </h2>
          <p className="text-sm sm:text-base text-foreground/70 leading-relaxed">
            {t("support.courses.note")}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 mb-8">
          {items.map((c, i) => (
            <article key={i} className="rounded-2xl bg-card border border-border p-5 shadow-card hover:shadow-elevate transition-shadow flex items-start gap-3">
              <div className={`${c.tone} grid h-11 w-11 place-items-center rounded-xl shrink-0`}>
                <c.Icon className={`h-5 w-5 ${c.color}`} />
              </div>
              <h3 className="text-sm sm:text-base font-semibold leading-snug">{c.title}</h3>
            </article>
          ))}
        </div>

        <div className="text-center">
          <Link to="/courses">
            <Button variant="hero" size="lg">
              {lang === "ar" ? "تصفح جميع الكورسات" : "Browse all courses"}
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};
