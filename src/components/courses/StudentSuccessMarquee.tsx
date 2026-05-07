import { useI18n } from "@/lib/i18n";
import { Sparkles } from "lucide-react";

type Student = { name_ar: string; name_en: string; gender: "m" | "f"; seed: string };

const STUDENTS: Student[] = [
  { name_ar: "أحمد سامي", name_en: "Ahmed Samy", gender: "m", seed: "ahmed1" },
  { name_ar: "منة الله حسن", name_en: "Menna Hassan", gender: "f", seed: "menna1" },
  { name_ar: "يوسف خالد", name_en: "Youssef Khaled", gender: "m", seed: "youssef1" },
  { name_ar: "سارة إبراهيم", name_en: "Sara Ibrahim", gender: "f", seed: "sara1" },
  { name_ar: "محمود علي", name_en: "Mahmoud Ali", gender: "m", seed: "mahmoud1" },
  { name_ar: "نور الدين", name_en: "Nour Eldin", gender: "f", seed: "nour1" },
  { name_ar: "كريم مصطفى", name_en: "Karim Mostafa", gender: "m", seed: "karim1" },
  { name_ar: "ملك عمرو", name_en: "Malak Amr", gender: "f", seed: "malak1" },
  { name_ar: "زياد طارق", name_en: "Ziad Tarek", gender: "m", seed: "ziad1" },
  { name_ar: "هاجر فتحي", name_en: "Hagar Fathy", gender: "f", seed: "hagar1" },
  { name_ar: "عمر شريف", name_en: "Omar Sherif", gender: "m", seed: "omar1" },
  { name_ar: "رنا أشرف", name_en: "Rana Ashraf", gender: "f", seed: "rana1" },
  { name_ar: "حازم وليد", name_en: "Hazem Walid", gender: "m", seed: "hazem1" },
  { name_ar: "ياسمين رامي", name_en: "Yasmin Ramy", gender: "f", seed: "yasmin1" },
  { name_ar: "إسلام جمال", name_en: "Islam Gamal", gender: "m", seed: "islam1" },
  { name_ar: "دينا حاتم", name_en: "Dina Hatem", gender: "f", seed: "dina1" },
];

const avatarUrl = (s: Student) =>
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${s.seed}&gender=${s.gender === "m" ? "male" : "female"}&backgroundColor=ffd5dc,c0aede,d1d4f9,b6e3f4,ffdfbf`;

const Row = ({ list, dir }: { list: Student[]; dir: "left" | "right" }) => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const doubled = [...list, ...list];
  return (
    <div className="overflow-hidden mask-fade">
      <div
        className={`flex gap-5 w-max ${dir === "left" ? "animate-marquee-left" : "animate-marquee-right"}`}
        style={{ animationDuration: "45s" }}
      >
        {doubled.map((s, i) => (
          <div key={i} className="flex flex-col items-center gap-2 shrink-0 w-24">
            <div className="relative h-20 w-20 rounded-full overflow-hidden ring-2 ring-primary/20 bg-secondary shadow-card">
              <img
                src={avatarUrl(s)}
                alt={isAr ? s.name_ar : s.name_en}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
            <span className="text-xs font-semibold text-foreground/80 text-center leading-tight">
              {isAr ? s.name_ar : s.name_en}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const StudentSuccessMarquee = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const half = Math.ceil(STUDENTS.length / 2);
  const rowA = STUDENTS.slice(0, half);
  const rowB = STUDENTS.slice(half);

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

      <div className="space-y-5">
        <Row list={rowA} dir="left" />
        <Row list={rowB} dir="right" />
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
