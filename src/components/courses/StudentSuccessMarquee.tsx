import { useI18n } from "@/lib/i18n";
import { Sparkles, GraduationCap } from "lucide-react";
import { motion } from "framer-motion";

type Role = "trainer" | "provider" | "entrepreneur" | "designer" | "marketer" | "developer";
type Student = { name_ar: string; name_en: string; photo: string; role: Role };

const ROLES: Record<Role, { ar: string; en: string }> = {
  trainer: { ar: "مدرب معتمد", en: "Certified Trainer" },
  provider: { ar: "مزود خدمة", en: "Service Provider" },
  entrepreneur: { ar: "رائد أعمال", en: "Entrepreneur" },
  designer: { ar: "مصمم جرافيك", en: "Graphic Designer" },
  marketer: { ar: "مسوّق رقمي", en: "Digital Marketer" },
  developer: { ar: "مطور ويب", en: "Web Developer" },
};

const STUDENTS: Student[] = [
  { name_ar: "أحمد سامي", name_en: "Ahmed Samy", role: "trainer", photo: "https://randomuser.me/api/portraits/men/32.jpg" },
  { name_ar: "يوسف خالد", name_en: "Youssef Khaled", role: "developer", photo: "https://randomuser.me/api/portraits/men/15.jpg" },
  { name_ar: "محمود علي", name_en: "Mahmoud Ali", role: "entrepreneur", photo: "https://randomuser.me/api/portraits/men/75.jpg" },
  { name_ar: "كريم مصطفى", name_en: "Karim Mostafa", role: "provider", photo: "https://randomuser.me/api/portraits/men/41.jpg" },
  { name_ar: "زياد طارق", name_en: "Ziad Tarek", role: "designer", photo: "https://randomuser.me/api/portraits/men/56.jpg" },
  { name_ar: "عمر شريف", name_en: "Omar Sherif", role: "marketer", photo: "https://randomuser.me/api/portraits/men/83.jpg" },
  { name_ar: "حازم وليد", name_en: "Hazem Walid", role: "entrepreneur", photo: "https://randomuser.me/api/portraits/men/9.jpg" },
  { name_ar: "إسلام جمال", name_en: "Islam Gamal", role: "developer", photo: "https://randomuser.me/api/portraits/men/67.jpg" },
  { name_ar: "طارق منير", name_en: "Tarek Mounir", role: "marketer", photo: "https://randomuser.me/api/portraits/men/22.jpg" },
  { name_ar: "مصطفى نبيل", name_en: "Mostafa Nabil", role: "trainer", photo: "https://randomuser.me/api/portraits/men/48.jpg" },
  { name_ar: "أنس فاروق", name_en: "Anas Farouk", role: "provider", photo: "https://randomuser.me/api/portraits/men/91.jpg" },
  { name_ar: "بلال مجدي", name_en: "Belal Magdy", role: "designer", photo: "https://randomuser.me/api/portraits/men/29.jpg" },
  { name_ar: "منة الله حسن", name_en: "Menna Hassan", role: "designer", photo: "https://randomuser.me/api/portraits/women/44.jpg" },
  { name_ar: "سارة إبراهيم", name_en: "Sara Ibrahim", role: "marketer", photo: "https://randomuser.me/api/portraits/women/68.jpg" },
  { name_ar: "هاجر فتحي", name_en: "Hagar Fathy", role: "developer", photo: "https://randomuser.me/api/portraits/women/5.jpg" },
  { name_ar: "ياسمين رامي", name_en: "Yasmin Ramy", role: "trainer", photo: "https://randomuser.me/api/portraits/women/52.jpg" },
  { name_ar: "آية محمد", name_en: "Aya Mohamed", role: "entrepreneur", photo: "https://randomuser.me/api/portraits/women/12.jpg" },
  { name_ar: "فاطمة الزهراء", name_en: "Fatma Elzahraa", role: "provider", photo: "https://randomuser.me/api/portraits/women/76.jpg" },
  { name_ar: "أسماء صلاح", name_en: "Asmaa Salah", role: "designer", photo: "https://randomuser.me/api/portraits/women/40.jpg" },
  { name_ar: "مريم عادل", name_en: "Mariam Adel", role: "marketer", photo: "https://randomuser.me/api/portraits/women/85.jpg" },
  { name_ar: "ندى حسام", name_en: "Nada Hossam", role: "trainer", photo: "https://randomuser.me/api/portraits/women/19.jpg" },
  { name_ar: "هدى رضا", name_en: "Hoda Reda", role: "developer", photo: "https://randomuser.me/api/portraits/women/63.jpg" },
  { name_ar: "نور الدين", name_en: "Nour Eldin", role: "trainer", photo: "https://randomuser.me/api/portraits/women/21.jpg" },
  { name_ar: "ملك عمرو", name_en: "Malak Amr", role: "entrepreneur", photo: "https://randomuser.me/api/portraits/women/90.jpg" },
  { name_ar: "رنا أشرف", name_en: "Rana Ashraf", role: "provider", photo: "https://randomuser.me/api/portraits/women/33.jpg" },
  { name_ar: "دينا حاتم", name_en: "Dina Hatem", role: "designer", photo: "https://randomuser.me/api/portraits/women/78.jpg" },
  { name_ar: "ليلى سامح", name_en: "Layla Sameh", role: "marketer", photo: "https://randomuser.me/api/portraits/women/50.jpg" },
  { name_ar: "جنى وائل", name_en: "Jana Wael", role: "developer", photo: "https://randomuser.me/api/portraits/women/8.jpg" },
  { name_ar: "حبيبة طارق", name_en: "Habiba Tarek", role: "entrepreneur", photo: "https://randomuser.me/api/portraits/women/27.jpg" },
  { name_ar: "سلمى أيمن", name_en: "Salma Ayman", role: "trainer", photo: "https://randomuser.me/api/portraits/women/71.jpg" },
  { name_ar: "تالا خالد", name_en: "Tala Khaled", role: "designer", photo: "https://randomuser.me/api/portraits/women/16.jpg" },
  { name_ar: "روان عماد", name_en: "Rawan Emad", role: "provider", photo: "https://randomuser.me/api/portraits/women/56.jpg" },
];

const FALLBACKS = [
  "https://i.pravatar.cc/300?img=12",
  "https://i.pravatar.cc/300?img=33",
  "https://i.pravatar.cc/300?img=47",
  "https://i.pravatar.cc/300?img=51",
  "https://i.pravatar.cc/300?img=60",
  "https://i.pravatar.cc/300?img=68",
];

const StudentCard = ({ s, i, isAr }: { s: Student; i: number; isAr: boolean }) => (
  <div className="group flex flex-col items-center gap-2.5 shrink-0 w-28 sm:w-32 mx-2 sm:mx-3">
    <div className="relative">
      <div className="absolute inset-0 -m-1 rounded-full bg-gradient-to-tr from-primary/40 via-secondary to-primary/20 opacity-0 group-hover:opacity-100 blur-md transition-opacity duration-500" />
      <div className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-full overflow-hidden ring-2 ring-border group-hover:ring-primary/40 bg-secondary shadow-card group-hover:shadow-elevate transition-all duration-300">
        <img
          src={s.photo}
          alt={isAr ? s.name_ar : s.name_en}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const img = e.currentTarget;
            const fb = FALLBACKS[i % FALLBACKS.length];
            if (img.src !== fb) img.src = fb;
          }}
        />
      </div>
    </div>
    <span className="text-[11px] sm:text-xs font-bold text-foreground text-center leading-tight">
      {isAr ? s.name_ar : s.name_en}
    </span>
    <span className="text-[9px] sm:text-[10px] font-semibold text-primary/80 text-center leading-tight">
      {isAr ? ROLES[s.role].ar : ROLES[s.role].en}
    </span>
  </div>
);

export const StudentSuccessMarquee = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";

  // Duplicate so a -50% translate produces a perfectly seamless loop
  const loop = [...STUDENTS, ...STUDENTS];
  // Constant speed in pixels-per-second feel — duration scales with list length
  const DURATION = 80;

  return (
    <section className="my-14 sm:my-20">
      <div className="text-center mb-8 px-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-3">
          <Sparkles className="h-4 w-4" />
          {isAr ? "نماذج من نجاحاتنا" : "Success stories"}
        </div>
        <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold leading-tight max-w-2xl mx-auto">
          {isAr
            ? "طلبة شاركونا النجاح وأصبحوا مدربين ومزودي خدمة ورواد أعمال"
            : "Students who became trainers, service providers & successful entrepreneurs"}
        </h3>
        <p className="mt-2 text-xs sm:text-sm text-muted-foreground inline-flex items-center gap-1.5">
          <GraduationCap className="h-3.5 w-3.5" />
          {isAr ? "أكثر من +500 طالب وطالبة" : "+500 students & graduates"}
        </p>
      </div>

      <div
        className="group relative w-full overflow-hidden"
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0, #000 6%, #000 94%, transparent 100%)",
          maskImage:
            "linear-gradient(to right, transparent 0, #000 6%, #000 94%, transparent 100%)",
        }}
      >
        <motion.div
          className="flex w-max py-4"
          animate={{ x: ["0%", "-50%"] }}
          transition={{
            duration: DURATION,
            ease: "linear",
            repeat: Infinity,
          }}
          style={{ willChange: "transform" }}
          // Slow down on hover via inline CSS variable trick
          whileHover={{ transition: { duration: DURATION * 3, ease: "linear", repeat: Infinity } }}
        >
          {loop.map((s, i) => (
            <StudentCard key={i} s={s} i={i} isAr={isAr} />
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default StudentSuccessMarquee;
