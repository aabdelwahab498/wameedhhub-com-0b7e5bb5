import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  GraduationCap,
  Megaphone,
  Code2,
  Palette,
  PenTool,
  Brain,
  Briefcase,
  Search,
  Mail,
  BarChart3,
  Globe,
  Smartphone,
  Database,
  Figma,
  Image as ImageIcon,
  Video,
  FileText,
  Mic,
  MessageSquare,
  Users,
  Clock,
  Target,
  TrendingUp,
  DollarSign,
  ShoppingBag,
} from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type CategoryKey =
  | "digital_marketing"
  | "programming"
  | "designing"
  | "content"
  | "soft_skills"
  | "business";

type Course = { Icon: typeof GraduationCap; titleAr: string; titleEn: string; descAr: string; descEn: string };

const Courses = () => {
  const { lang } = useI18n();
  const [active, setActive] = useState<CategoryKey | "all">("all");

  useEffect(() => {
    document.title = lang === "ar" ? "كورساتنا | ومضة" : "Our Courses | WAMEEDH";
  }, [lang]);

  const categories: { key: CategoryKey; ar: string; en: string; Icon: typeof GraduationCap; tone: string; color: string }[] = [
    { key: "digital_marketing", ar: "التسويق الرقمي", en: "Digital Marketing", Icon: Megaphone, tone: "bg-pastel-violet", color: "text-primary" },
    { key: "programming", ar: "البرمجة", en: "Programming", Icon: Code2, tone: "bg-pastel-blue", color: "text-sky-700" },
    { key: "designing", ar: "التصميم", en: "Designing", Icon: Palette, tone: "bg-pastel-yellow", color: "text-amber-600" },
    { key: "content", ar: "المحتوى", en: "Content", Icon: PenTool, tone: "bg-pastel-violet", color: "text-primary" },
    { key: "soft_skills", ar: "المهارات الشخصية", en: "Soft Skills", Icon: Brain, tone: "bg-pastel-blue", color: "text-sky-700" },
    { key: "business", ar: "الأعمال", en: "Business", Icon: Briefcase, tone: "bg-pastel-yellow", color: "text-amber-600" },
  ];

  const data: Record<CategoryKey, Course[]> = {
    digital_marketing: [
      { Icon: Target, titleAr: "إعلانات الميديا (Media Buying)", titleEn: "Media Buying", descAr: "إدارة حملات Meta وGoogle Ads باحترافية.", descEn: "Run pro Meta & Google Ads campaigns." },
      { Icon: Search, titleAr: "تحسين محركات البحث (SEO)", titleEn: "SEO", descAr: "تصدّر نتائج البحث بخطوات عملية.", descEn: "Rank higher with practical SEO." },
      { Icon: Mail, titleAr: "التسويق بالبريد الإلكتروني", titleEn: "Email Marketing", descAr: "بناء قوائم بريدية وحملات تحويل.", descEn: "Build lists & high-converting flows." },
      { Icon: BarChart3, titleAr: "تحليل البيانات التسويقية", titleEn: "Marketing Analytics", descAr: "اتخذ قرارات بناءً على بيانات حقيقية.", descEn: "Make data-driven marketing decisions." },
    ],
    programming: [
      { Icon: Globe, titleAr: "تطوير الويب (Frontend)", titleEn: "Frontend Web Development", descAr: "HTML, CSS, JavaScript & React.", descEn: "HTML, CSS, JavaScript & React." },
      { Icon: Database, titleAr: "تطوير الـ Backend وقواعد البيانات", titleEn: "Backend & Databases", descAr: "Node.js, APIs، وSupabase.", descEn: "Node.js, APIs, and Supabase." },
      { Icon: Smartphone, titleAr: "تطبيقات الموبايل", titleEn: "Mobile Apps", descAr: "ابنِ تطبيقات حديثة بـ React Native.", descEn: "Build modern apps with React Native." },
      { Icon: Code2, titleAr: "بناء منتجات SaaS", titleEn: "SaaS Product Building", descAr: "من الفكرة لإطلاق منتج برمجي مربح.", descEn: "Idea to launched SaaS product." },
    ],
    designing: [
      { Icon: Figma, titleAr: "تصميم واجهات وتجربة المستخدم UI/UX", titleEn: "UI/UX Design", descAr: "Figma و أساسيات تجربة المستخدم.", descEn: "Figma and UX fundamentals." },
      { Icon: Palette, titleAr: "تصميم الجرافيك", titleEn: "Graphic Design", descAr: "هوية بصرية، سوشيال ميديا، وطباعة.", descEn: "Branding, social, and print design." },
      { Icon: ImageIcon, titleAr: "تصميم بالذكاء الاصطناعي", titleEn: "AI-Powered Design", descAr: "استخدم أدوات AI لتسريع تصميماتك.", descEn: "Use AI tools to accelerate design." },
    ],
    content: [
      { Icon: FileText, titleAr: "كتابة المحتوى التسويقي (Copywriting)", titleEn: "Copywriting", descAr: "اكتب نصوص تبيع وتُقنع.", descEn: "Write copy that sells & persuades." },
      { Icon: Video, titleAr: "صناعة محتوى الفيديو", titleEn: "Video Content Creation", descAr: "تصوير ومونتاج لمحتوى احترافي.", descEn: "Shoot & edit pro-level content." },
      { Icon: Mic, titleAr: "البودكاست وصناعة الصوت", titleEn: "Podcasting & Audio", descAr: "أطلق بودكاست من الصفر.", descEn: "Launch a podcast from scratch." },
      { Icon: MessageSquare, titleAr: "إدارة السوشيال ميديا", titleEn: "Social Media Management", descAr: "خطط محتوى تنمو بحساباتك.", descEn: "Content plans that grow accounts." },
    ],
    soft_skills: [
      { Icon: Clock, titleAr: "إدارة الوقت", titleEn: "Time Management", descAr: "اتقن وقتك وضاعف إنتاجيتك.", descEn: "Master your time, multiply output." },
      { Icon: Users, titleAr: "التواصل والعمل الجماعي", titleEn: "Communication & Teamwork", descAr: "مهارات تواصل فعّالة في الفِرق.", descEn: "Effective team communication skills." },
      { Icon: Brain, titleAr: "التفكير النقدي وحل المشكلات", titleEn: "Critical Thinking & Problem Solving", descAr: "اتخذ قرارات أذكى وأسرع.", descEn: "Smarter, faster decision-making." },
      { Icon: Mic, titleAr: "العرض والإلقاء", titleEn: "Public Speaking", descAr: "قدّم بثقة وأثّر في جمهورك.", descEn: "Present with confidence & impact." },
    ],
    business: [
      { Icon: TrendingUp, titleAr: "ريادة الأعمال", titleEn: "Entrepreneurship", descAr: "من الفكرة لشركة ناشئة قابلة للنمو.", descEn: "Idea to scalable startup." },
      { Icon: DollarSign, titleAr: "المالية للمبتدئين", titleEn: "Finance for Beginners", descAr: "افهم أرقام عملك واتخذ قرارات أفضل.", descEn: "Understand your numbers, decide better." },
      { Icon: Briefcase, titleAr: "إدارة المشاريع", titleEn: "Project Management", descAr: "خطط، نفّذ، وسلّم بنجاح.", descEn: "Plan, execute, and ship on time." },
      { Icon: ShoppingBag, titleAr: "التجارة الإلكترونية", titleEn: "E-Commerce", descAr: "ابنِ متجرك وابدأ البيع.", descEn: "Build your store and start selling." },
    ],
  };

  const allCourses = (Object.keys(data) as CategoryKey[]).flatMap((k) =>
    data[k].map((c) => ({ ...c, cat: k })),
  );
  const visible =
    active === "all" ? allCourses : data[active].map((c) => ({ ...c, cat: active }));

  const catLabel = (key: CategoryKey) => {
    const c = categories.find((x) => x.key === key)!;
    return lang === "ar" ? c.ar : c.en;
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <section className="py-12 sm:py-20 lg:py-28 relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[20rem] sm:h-[28rem] w-[90%] sm:w-[40rem] rounded-full bg-secondary/30 blur-[120px]" />
          </div>
          <div className="container">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
              <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-4">
                <GraduationCap className="h-4 w-4" />
                {lang === "ar" ? "كورساتنا" : "Our Courses"}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-6xl mb-4 leading-[1.1]">
                {lang === "ar" ? "اختر تخصصك وابدأ رحلتك" : "Pick your track. Start your journey."}
              </h1>
              <p className="text-base sm:text-lg text-foreground/70 leading-relaxed">
                {lang === "ar"
                  ? "كورسات عملية مقسمة حسب التخصص لتوصّلك من الصفر للاحتراف."
                  : "Practical courses, organized by track — from zero to pro."}
              </p>
            </div>

            {/* Category filter */}
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-10">
              <button
                onClick={() => setActive("all")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold transition-colors",
                  active === "all"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card hover:bg-muted text-foreground/80",
                )}
              >
                <GraduationCap className="h-4 w-4" />
                {lang === "ar" ? "الكل" : "All"}
              </button>
              {categories.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setActive(c.key)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold transition-colors",
                    active === c.key
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card hover:bg-muted text-foreground/80",
                  )}
                >
                  <c.Icon className="h-4 w-4" />
                  {lang === "ar" ? c.ar : c.en}
                </button>
              ))}
            </div>

            {/* Courses grid */}
            {active === "all" ? (
              <div className="space-y-12">
                {categories.map((cat) => (
                  <div key={cat.key}>
                    <div className="flex items-center gap-3 mb-5">
                      <div className={cn(cat.tone, "grid h-10 w-10 place-items-center rounded-xl")}>
                        <cat.Icon className={cn("h-5 w-5", cat.color)} />
                      </div>
                      <h2 className="text-xl sm:text-2xl font-bold">
                        {lang === "ar" ? cat.ar : cat.en}
                      </h2>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {data[cat.key].map((c, i) => (
                        <CourseCard key={i} course={c} lang={lang} category={catLabel(cat.key)} tone={cat.tone} color={cat.color} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {visible.map((c, i) => {
                  const cat = categories.find((x) => x.key === c.cat)!;
                  return (
                    <CourseCard
                      key={i}
                      course={c}
                      lang={lang}
                      category={catLabel(c.cat)}
                      tone={cat.tone}
                      color={cat.color}
                    />
                  );
                })}
              </div>
            )}

            <div className="text-center mt-14">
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

const CourseCard = ({
  course,
  lang,
  category,
  tone,
  color,
}: {
  course: Course;
  lang: "en" | "ar";
  category: string;
  tone: string;
  color: string;
}) => (
  <article className="rounded-2xl bg-card border border-border p-6 shadow-card hover:shadow-elevate transition-shadow flex flex-col gap-4">
    <div className="flex items-start justify-between gap-3">
      <div className={cn(tone, "grid h-12 w-12 place-items-center rounded-xl")}>
        <course.Icon className={cn("h-6 w-6", color)} />
      </div>
      <span className="text-[10px] uppercase tracking-wider font-bold rounded-full bg-secondary text-primary px-2.5 py-1">
        {category}
      </span>
    </div>
    <div className="flex-1">
      <h3 className="text-lg sm:text-xl font-bold mb-2">
        {lang === "ar" ? course.titleAr : course.titleEn}
      </h3>
      <p className="text-sm text-foreground/70 leading-relaxed">
        {lang === "ar" ? course.descAr : course.descEn}
      </p>
    </div>
    <a href="/#contact">
      <Button variant="outline" className="w-full">
        {lang === "ar" ? "اعرف المزيد" : "Learn more"}
      </Button>
    </a>
  </article>
);

export default Courses;
