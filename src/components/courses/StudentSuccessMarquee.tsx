import { useI18n } from "@/lib/i18n";
import { Sparkles } from "lucide-react";

type Role = "trainer" | "provider" | "entrepreneur" | "designer" | "marketer" | "developer";
type Student = {
  name_ar: string; name_en: string;
  gender: "m" | "f"; photoId: number;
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

const STUDENTS: Student[] = [
  { name_ar: "أحمد سامي", name_en: "Ahmed Samy", gender: "m", photoId: 32, role: "trainer" },
  { name_ar: "منة الله حسن", name_en: "Menna Hassan", gender: "f", photoId: 44, role: "designer" },
  { name_ar: "يوسف خالد", name_en: "Youssef Khaled", gender: "m", photoId: 15, role: "developer" },
  { name_ar: "سارة إبراهيم", name_en: "Sara Ibrahim", gender: "f", photoId: 68, role: "marketer" },
  { name_ar: "محمود علي", name_en: "Mahmoud Ali", gender: "m", photoId: 75, role: "entrepreneur" },
  { name_ar: "نور الدين", name_en: "Nour Eldin", gender: "f", photoId: 21, role: "trainer" },
  { name_ar: "كريم مصطفى", name_en: "Karim Mostafa", gender: "m", photoId: 41, role: "provider" },
  { name_ar: "ملك عمرو", name_en: "Malak Amr", gender: "f", photoId: 90, role: "entrepreneur" },
  { name_ar: "زياد طارق", name_en: "Ziad Tarek", gender: "m", photoId: 56, role: "designer" },
  { name_ar: "هاجر فتحي", name_en: "Hagar Fathy", gender: "f", photoId: 5, role: "developer" },
  { name_ar: "عمر شريف", name_en: "Omar Sherif", gender: "m", photoId: 83, role: "marketer" },
  { name_ar: "رنا أشرف", name_en: "Rana Ashraf", gender: "f", photoId: 33, role: "provider" },
  { name_ar: "حازم وليد", name_en: "Hazem Walid", gender: "m", photoId: 9, role: "entrepreneur" },
  { name_ar: "ياسمين رامي", name_en: "Yasmin Ramy", gender: "f", photoId: 52, role: "trainer" },
  { name_ar: "إسلام جمال", name_en: "Islam Gamal", gender: "m", photoId: 67, role: "developer" },
  { name_ar: "دينا حاتم", name_en: "Dina Hatem", gender: "f", photoId: 78, role: "designer" },
];

const avatarUrl = (s: Student) =>
  `https://randomuser.me/api/portraits/${s.gender === "m" ? "men" : "women"}/${s.photoId}.jpg`;

export const StudentSuccessMarquee = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const doubled = [...STUDENTS, ...STUDENTS];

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
        <div className="flex gap-6 w-max animate-marquee-left" style={{ animationDuration: "60s" }}>
          {doubled.map((s, i) => (
            <div key={i} className="flex flex-col items-center gap-2 shrink-0 w-28">
              <div className="relative h-24 w-24 rounded-full overflow-hidden ring-2 ring-primary/20 bg-secondary shadow-card">
                <img
                  src={avatarUrl(s)}
                  alt={isAr ? s.name_ar : s.name_en}
                  className="h-full w-full object-cover"
                  loading="lazy"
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
