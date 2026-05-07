import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Sparkles, Gauge } from "lucide-react";

type Role = "trainer" | "provider" | "entrepreneur" | "designer" | "marketer" | "developer";
type Student = {
  name_ar: string; name_en: string;
  photo: string;
  role: Role;
};

const ROLES: Record<Role, { ar: string; en: string }> = {
  trainer: { ar: "مدرب معتمد", en: "Certified Trainer" },
  provider: { ar: "مزود خدمة", en: "Service Provider" },
  entrepreneur: { ar: "رائد أعمال", en: "Entrepreneur" },
  designer: { ar: "مصمم جرافيك", en: "Graphic Designer" },
  marketer: { ar: "مسوّق رقمي", en: "Digital Marketer" },
  developer: { ar: "مطور ويب", en: "Web Developer" },
};

// Curated Unsplash portraits of Middle Eastern / Arab people
// Mix of men, hijabi women, and non-hijabi women with Arab features
const STUDENTS: Student[] = [
  // Men (Arab features)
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

  // Hijabi women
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

  // Non-hijabi women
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

const avatarUrl = (s: Student) => s.photo;
const FALLBACKS = [
  "https://i.pravatar.cc/300?img=12",
  "https://i.pravatar.cc/300?img=33",
  "https://i.pravatar.cc/300?img=47",
  "https://i.pravatar.cc/300?img=51",
  "https://i.pravatar.cc/300?img=60",
  "https://i.pravatar.cc/300?img=68",
];

type Speed = "slow" | "normal" | "fast";
const SPEED_SECONDS: Record<Speed, number> = { slow: 140, normal: 90, fast: 55 };
const SPEED_LABELS: Record<Speed, { ar: string; en: string }> = {
  slow: { ar: "بطيء", en: "Slow" },
  normal: { ar: "عادي", en: "Normal" },
  fast: { ar: "سريع", en: "Fast" },
};

export const StudentSuccessMarquee = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [speed, setSpeed] = useState<Speed>("normal");
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  // Duplicate the list so a -50% translate yields a perfect seamless loop
  const repeated = [...STUDENTS, ...STUDENTS];

  return (
    <section className="my-14 sm:my-20">
      <div className="text-center mb-6 px-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-3">
          <Sparkles className="h-4 w-4" />
          {isAr ? "نماذج من نجاحاتنا" : "Success stories"}
        </div>
        <h3 className="text-xl sm:text-2xl font-bold leading-tight max-w-2xl mx-auto">
          {isAr
            ? "طلبة شاركونا النجاح وأصبحوا مدربين ومزودي خدمة ورواد أعمال"
            : "Students who became trainers, service providers & successful entrepreneurs"}
        </h3>
      </div>

      <div className="overflow-hidden w-full">
        <div
          className="flex gap-4 sm:gap-6 w-max animate-marquee-left motion-reduce:animate-none"
          style={{
            animationDuration: `${SPEED_SECONDS[speed]}s`,
            animationTimingFunction: "linear",
            animationIterationCount: "infinite",
            animationPlayState: reducedMotion ? "paused" : "running",
            willChange: "transform",
          }}
        >
          {repeated.map((s, i) => (
            <div key={i} className="flex flex-col items-center gap-2 shrink-0 w-20 sm:w-28" aria-hidden={i >= STUDENTS.length}>
              <div className="relative h-16 w-16 sm:h-24 sm:w-24 rounded-full overflow-hidden ring-2 ring-primary/20 bg-secondary shadow-card">
                <img
                  src={avatarUrl(s)}
                  alt={isAr ? s.name_ar : s.name_en}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  onError={(e) => {
                    const img = e.currentTarget;
                    const fb = FALLBACKS[i % FALLBACKS.length];
                    if (img.src !== fb) img.src = fb;
                  }}
                />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-foreground text-center leading-tight">
                {isAr ? s.name_ar : s.name_en}
              </span>
              <span className="text-[9px] sm:text-[10px] font-semibold text-primary/80 text-center leading-tight">
                {isAr ? ROLES[s.role].ar : ROLES[s.role].en}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Speed control */}
      <div className="mt-5 flex items-center justify-center gap-2">
        <Gauge className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
        <span className="text-[11px] text-muted-foreground">{isAr ? "السرعة:" : "Speed:"}</span>
        <div role="radiogroup" aria-label={isAr ? "سرعة الشريط" : "Marquee speed"} className="inline-flex rounded-full border border-border bg-card p-0.5">
          {(["slow", "normal", "fast"] as Speed[]).map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={speed === s}
              onClick={() => setSpeed(s)}
              className={`px-3 py-1 text-[11px] font-semibold rounded-full transition-colors ${
                speed === s ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:text-foreground"
              }`}
            >
              {isAr ? SPEED_LABELS[s].ar : SPEED_LABELS[s].en}
            </button>
          ))}
        </div>
        {reducedMotion && (
          <span className="text-[10px] text-muted-foreground ms-2">
            {isAr ? "(الحركة معطّلة من النظام)" : "(motion disabled by system)"}
          </span>
        )}
      </div>
    </section>
  );
};

export default StudentSuccessMarquee;

