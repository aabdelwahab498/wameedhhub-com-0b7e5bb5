import { useI18n } from "@/lib/i18n";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { GraduationCap, Sparkles, Tag, CalendarDays, Briefcase } from "lucide-react";

export const Courses = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";

  const highlights = isAr
    ? [
        {
          Icon: Sparkles,
          tone: "bg-pastel-violet",
          color: "text-primary",
          title: "كورسات متنوعة في مجالات السوق",
          desc: "تخصصات عملية تؤهلك لسوق العمل وتفتح لك أبواب الفرص الحقيقية.",
        },
        {
          Icon: Tag,
          tone: "bg-pastel-yellow",
          color: "text-amber-600",
          title: "خصومات عند التسجيل في أكثر من كورس",
          desc: "اسأل عن باقات الخصم الخاصة لما تجمع أكتر من تخصص في رحلتك.",
        },
        {
          Icon: CalendarDays,
          tone: "bg-pastel-blue",
          color: "text-sky-700",
          title: "ورش عمل و Events مستمرة",
          desc: "فعاليات حية وورش تطبيقية تخليك دايمًا على تواصل بأحدث ما في المجال.",
        },
        {
          Icon: Briefcase,
          tone: "bg-pastel-violet",
          color: "text-primary",
          title: "فرص توظيف لطلابنا المتميزين",
          desc: "قريبًا هنختار من دفعاتنا أفضل الطلاب للعمل معنا — ومعًا دايمًا بنكبر أكتر وأكتر.",
        },
      ]
    : [
        {
          Icon: Sparkles,
          tone: "bg-pastel-violet",
          color: "text-primary",
          title: "Diverse market-ready courses",
          desc: "Practical tracks across in-demand fields that prepare you for the job market.",
        },
        {
          Icon: Tag,
          tone: "bg-pastel-yellow",
          color: "text-amber-600",
          title: "Discounts on multiple courses",
          desc: "Ask about our bundle discounts when you enroll in more than one course.",
        },
        {
          Icon: CalendarDays,
          tone: "bg-pastel-blue",
          color: "text-sky-700",
          title: "Workshops & live events",
          desc: "Hands-on workshops and events that keep you connected to the latest trends.",
        },
        {
          Icon: Briefcase,
          tone: "bg-pastel-violet",
          color: "text-primary",
          title: "Hiring our top students",
          desc: "Soon, we'll hire the most outstanding students from our cohorts — together we keep growing.",
        },
      ];

  return (
    <section id="courses" className="py-12 sm:py-20 lg:py-28">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-4">
            <GraduationCap className="h-4 w-4" />
            {isAr ? "كورساتنا" : "Our Courses"}
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl mb-4">
            {isAr ? "كورساتنا تأهلك لسوق العمل" : "Courses that prepare you for the market"}
          </h2>
          <p className="text-sm sm:text-base text-foreground/70 leading-relaxed">
            {isAr
              ? "كورسات متنوعة في مجالات مختلفة تأهلك لسوق العمل، مع خصومات عند التسجيل في أكثر من كورس، بالإضافة لورش العمل والـ Events. وقريبًا من دفع طلابنا، هنقوم بتعيين أحد طلابنا المتميزين للعمل معنا — ومعًا دائمًا نكبر أكثر وأكثر."
              : "Diverse courses across fields that qualify you for the job market, with discounts when you enroll in multiple courses, plus workshops and events. Soon, we'll hire one of our outstanding students to join our team — together we always grow more and more."}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 sm:gap-5 mb-10 max-w-4xl mx-auto">
          {highlights.map((h, i) => (
            <article
              key={i}
              className="rounded-2xl bg-card border border-border p-5 shadow-card hover:shadow-elevate transition-shadow flex items-start gap-4"
            >
              <div className={`${h.tone} grid h-12 w-12 place-items-center rounded-xl shrink-0`}>
                <h.Icon className={`h-6 w-6 ${h.color}`} />
              </div>
              <div className="flex-1">
                <h3 className="text-base sm:text-lg font-bold leading-snug mb-1">{h.title}</h3>
                <p className="text-sm text-foreground/70 leading-relaxed">{h.desc}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="text-center">
          <Link to="/courses">
            <Button variant="hero" size="lg">
              {isAr ? "تصفح جميع الكورسات" : "Browse all courses"}
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};
