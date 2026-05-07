import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Sparkles, GraduationCap } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";

type Student = {
  id: string;
  photo_url: string;
  name_ar: string; name_en: string;
  role_ar: string; role_en: string;
};

type Settings = {
  marquee_badge_ar: string; marquee_badge_en: string;
  marquee_title_ar: string; marquee_title_en: string;
  marquee_stat_ar: string; marquee_stat_en: string;
};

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
          src={s.photo_url}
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
      {isAr ? s.role_ar : s.role_en}
    </span>
  </div>
);

export const StudentSuccessMarquee = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [students, setStudents] = useState<Student[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    (async () => {
      const [s, st] = await Promise.all([
        supabase.from("courses_page_settings")
          .select("marquee_badge_ar,marquee_badge_en,marquee_title_ar,marquee_title_en,marquee_stat_ar,marquee_stat_en")
          .limit(1).maybeSingle(),
        supabase.from("success_students")
          .select("id,photo_url,name_ar,name_en,role_ar,role_en")
          .eq("active", true).order("position"),
      ]);
      if (s.data) setSettings(s.data as Settings);
      if (st.data) setStudents(st.data as Student[]);
    })();
  }, []);

  if (students.length === 0 || !settings) return null;

  const loop = [...students, ...students];
  const DURATION = 80;

  return (
    <section className="my-14 sm:my-20">
      <div className="text-center mb-8 px-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-3">
          <Sparkles className="h-4 w-4" />
          {isAr ? settings.marquee_badge_ar : settings.marquee_badge_en}
        </div>
        <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold leading-tight max-w-2xl mx-auto">
          {isAr ? settings.marquee_title_ar : settings.marquee_title_en}
        </h3>
        <p className="mt-2 text-xs sm:text-sm text-muted-foreground inline-flex items-center gap-1.5">
          <GraduationCap className="h-3.5 w-3.5" />
          {isAr ? settings.marquee_stat_ar : settings.marquee_stat_en}
        </p>
      </div>

      <div
        className="group relative w-full overflow-hidden"
        style={{
          WebkitMaskImage: "linear-gradient(to right, transparent 0, #000 6%, #000 94%, transparent 100%)",
          maskImage: "linear-gradient(to right, transparent 0, #000 6%, #000 94%, transparent 100%)",
        }}
      >
        <motion.div
          className="flex w-max py-4"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: DURATION, ease: "linear", repeat: Infinity }}
          style={{ willChange: "transform" }}
        >
          {loop.map((s, i) => (
            <StudentCard key={`${s.id}-${i}`} s={s} i={i} isAr={isAr} />
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default StudentSuccessMarquee;
