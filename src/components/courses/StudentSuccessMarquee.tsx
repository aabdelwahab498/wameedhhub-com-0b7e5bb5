import { useI18n } from "@/lib/i18n";
import { Sparkles } from "lucide-react";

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
  { name_ar: "أحمد سامي", name_en: "Ahmed Samy", role: "trainer", photo: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "يوسف خالد", name_en: "Youssef Khaled", role: "developer", photo: "https://images.unsplash.com/photo-1564564321837-a57b7070ac4f?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "محمود علي", name_en: "Mahmoud Ali", role: "entrepreneur", photo: "https://images.unsplash.com/photo-1542178243-bc20204b769f?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "كريم مصطفى", name_en: "Karim Mostafa", role: "provider", photo: "https://images.unsplash.com/photo-1507081323647-4d250478b919?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "زياد طارق", name_en: "Ziad Tarek", role: "designer", photo: "https://images.unsplash.com/photo-1506634572416-48cdfe530110?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "عمر شريف", name_en: "Omar Sherif", role: "marketer", photo: "https://images.unsplash.com/photo-1492288991661-058aa541ff43?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "حازم وليد", name_en: "Hazem Walid", role: "entrepreneur", photo: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "إسلام جمال", name_en: "Islam Gamal", role: "developer", photo: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&h=300&fit=crop&crop=faces" },

  // Hijabi women
  { name_ar: "منة الله حسن", name_en: "Menna Hassan", role: "designer", photo: "https://images.unsplash.com/photo-1611432579402-7037e3e2c1e4?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "سارة إبراهيم", name_en: "Sara Ibrahim", role: "marketer", photo: "https://images.unsplash.com/photo-1587614382346-4ec70e388b28?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "هاجر فتحي", name_en: "Hagar Fathy", role: "developer", photo: "https://images.unsplash.com/photo-1622030411594-c542e10b3a01?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "ياسمين رامي", name_en: "Yasmin Ramy", role: "trainer", photo: "https://images.unsplash.com/photo-1619895862022-09114b41f16f?w=300&h=300&fit=crop&crop=faces" },

  // Non-hijabi women (Arab features)
  { name_ar: "نور الدين", name_en: "Nour Eldin", role: "trainer", photo: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "ملك عمرو", name_en: "Malak Amr", role: "entrepreneur", photo: "https://images.unsplash.com/photo-1614283233556-f35b0c801ef1?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "رنا أشرف", name_en: "Rana Ashraf", role: "provider", photo: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=300&h=300&fit=crop&crop=faces" },
  { name_ar: "دينا حاتم", name_en: "Dina Hatem", role: "designer", photo: "https://images.unsplash.com/photo-1601412436009-d964bd02edbc?w=300&h=300&fit=crop&crop=faces" },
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

export const StudentSuccessMarquee = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  // Repeat 4x so the row always overflows on wide screens and the loop is seamless
  const repeated = [...STUDENTS, ...STUDENTS, ...STUDENTS, ...STUDENTS];

  return (
    <section className="my-14 sm:my-20">
      <div className="text-center mb-6">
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

      <div className="overflow-hidden mask-fade">
        <div
          className="flex gap-6 w-max animate-marquee-left"
          style={{ animationDuration: "80s", animationTimingFunction: "linear", animationIterationCount: "infinite", willChange: "transform" }}
        >
          {repeated.map((s, i) => (
            <div key={i} className="flex flex-col items-center gap-2 shrink-0 w-28">
              <div className="relative h-24 w-24 rounded-full overflow-hidden ring-2 ring-primary/20 bg-secondary shadow-card">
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
              <span className="text-xs font-bold text-foreground text-center leading-tight">
                {isAr ? s.name_ar : s.name_en}
              </span>
              <span className="text-[10px] font-semibold text-primary/80 text-center leading-tight">
                {isAr ? ROLES[s.role].ar : ROLES[s.role].en}
              </span>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        .mask-fade {
          -webkit-mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
                  mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
        }
      `}</style>
    </section>
  );
};

export default StudentSuccessMarquee;
