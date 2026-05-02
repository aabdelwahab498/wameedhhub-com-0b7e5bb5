import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { GraduationCap, Rocket, ShoppingBag, Sparkles, BookOpen, Megaphone, Clock, Boxes } from "lucide-react";
import { useEffect } from "react";

const Courses = () => {
  const { t, lang } = useI18n();

  useEffect(() => {
    document.title = lang === "ar" ? "كورساتنا | ومضة" : "Our Courses | WAMEEDH";
  }, [lang]);

  const courses = [
    { Icon: Rocket, title: t("support.courses.f1"), desc: lang === "ar" ? "برنامج مكثف لإطلاق مسيرتك كفريلانسر." : "Intensive program to launch your freelance career." },
    { Icon: Sparkles, title: t("support.courses.f2"), desc: lang === "ar" ? "اطلق منتجك الرقمي من الفكرة للسوق." : "Launch your digital product from idea to market." },
    { Icon: ShoppingBag, title: t("support.courses.f3"), desc: lang === "ar" ? "ابنِ متجرك الإلكتروني وابدأ البيع." : "Build your e-commerce store and start selling." },
    { Icon: Boxes, title: t("support.courses.f4"), desc: lang === "ar" ? "اصنع منتج SaaS صغير ومربح." : "Build a profitable Mini SaaS product." },
    { Icon: BookOpen, title: t("support.courses.f5"), desc: lang === "ar" ? "نشر قصص أطفال باستخدام الذكاء الاصطناعي." : "Publishing kids stories using AI." },
    { Icon: Megaphone, title: t("support.courses.f6"), desc: lang === "ar" ? "أساسيات وأسرار التسويق الرقمي." : "Digital marketing essentials & strategies." },
    { Icon: Clock, title: t("support.courses.f7"), desc: lang === "ar" ? "اتقن إدارة وقتك وضاعف إنتاجيتك." : "Master your time, multiply your output." },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <section className="py-12 sm:py-20 lg:py-28 relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[20rem] sm:h-[28rem] w-[90%] sm:w-[40rem] rounded-full bg-secondary/30 blur-[120px]" />
          </div>
          <div className="container">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
              <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-4">
                <GraduationCap className="h-4 w-4" />
                {t("support.courses.title")}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-6xl mb-4 leading-[1.1]">
                {lang === "ar" ? "كورساتنا" : "Our Courses"}
              </h1>
              <p className="text-base sm:text-lg text-foreground/70 leading-relaxed">
                {t("support.courses.note")}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
              {courses.map((c, i) => (
                <article key={i} className="rounded-2xl bg-card border border-border p-6 shadow-card hover:shadow-elevate transition-shadow flex flex-col gap-4">
                  <div className="bg-pastel-violet grid h-12 w-12 place-items-center rounded-xl">
                    <c.Icon className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-lg sm:text-xl font-bold mb-2">{c.title}</h2>
                    <p className="text-sm text-foreground/70 leading-relaxed">{c.desc}</p>
                  </div>
                  <a href="/#contact">
                    <Button variant="outline" className="w-full">
                      {lang === "ar" ? "اعرف المزيد" : "Learn more"}
                    </Button>
                  </a>
                </article>
              ))}
            </div>

            <div className="text-center mt-12">
              <a href="/#contact">
                <Button variant="hero" size="lg">
                  {lang === "ar" ? "تواصل معنا للتسجيل" : "Contact us to enroll"}
                </Button>
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Courses;
