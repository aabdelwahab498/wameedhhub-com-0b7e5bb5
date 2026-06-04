import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, Star, Clock, BookOpen, Facebook, Instagram, Youtube, PlayCircle, Radio, Users, MessageCircle, Send } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import coursesHeroBg from "@/assets/courses-hero-bg.png";

import { CourseEnrollDialog } from "@/components/courses/CourseEnrollDialog";
import { StudentSuccessMarquee } from "@/components/courses/StudentSuccessMarquee";

type Category = { id: string; code: string; name_en: string; name_ar: string; position: number };
type Tutor = { id: string; full_name: string; avatar_url: string | null; title_en: string | null; title_ar: string | null };
type Course = {
  id: string; category_id: string | null; tutor_id: string | null;
  title_en: string; title_ar: string;
  short_description_en: string | null; short_description_ar: string | null;
  cover_image_url: string | null;
  price_cents: number; currency: string;
  duration_hours: number | null; total_lessons: number;
  level: string; average_rating: number; enrollment_count: number;
  facebook_url: string | null; instagram_url: string | null; youtube_url: string | null;
  whatsapp_group_url: string | null; external_enroll_url: string | null;
  recorded_enabled?: boolean;
  live_enabled?: boolean;
  live_price_cents?: number;
  live_currency?: string;
  live_seats_total?: number | null;
  live_seats_taken?: number;
  live_starts_at?: string | null;
  live_schedule_notes_en?: string | null;
  live_schedule_notes_ar?: string | null;
};
type Review = { id: string; course_id: string; student_name: string; student_avatar_url: string | null; rating: number; comment: string | null; source: string };

const Courses = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  useDocumentMeta({
    title: isAr ? "دورات وميض الاحترافية | Wameedh Courses" : "Wameedh Professional Courses | دورات وميض",
    description: isAr
      ? "تعلم التصميم، التسويق الرقمي، والمهارات الإبداعية مع نخبة من المدربين في وميض. دورات مسجلة ومباشرة بشهادات معتمدة."
      : "Learn design, digital marketing, and creative skills with top instructors at Wameedh. Recorded and live courses with verified certificates.",
    path: "/courses",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Wameedh Courses",
      url: "https://wameedhhub.com/courses",
      provider: { "@type": "Organization", name: "Wameedh Creative Studio" },
    },
  });
  const [active, setActive] = useState<string>("all");
  const [categories, setCategories] = useState<Category[]>([]);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [communityOpen, setCommunityOpen] = useState(false);
  const [enrollCourse, setEnrollCourse] = useState<Course | null>(null);
  const [enrollCurrency, setEnrollCurrency] = useState<string | undefined>(undefined);
  const [enrollMode, setEnrollMode] = useState<"recorded" | "live">("recorded");
  const [pageSettings, setPageSettings] = useState<{
    hero_badge_ar: string; hero_badge_en: string;
    hero_title_ar: string; hero_title_en: string;
    hero_subtitle_ar: string; hero_subtitle_en: string;
    hero_highlight_ar: string; hero_highlight_en: string;
    community_facebook_url: string | null;
    community_whatsapp_url: string | null;
    community_telegram_url: string | null;
  } | null>(null);

  useEffect(() => {
    document.title = isAr ? "كورساتنا | وميض" : "Our Courses | WAMEEDH";
  }, [isAr]);

  useEffect(() => {
    (async () => {
      const [c, t, co, r, ps] = await Promise.all([
        supabase.from("course_categories").select("id, code, name_en, name_ar, position").eq("active", true).order("position"),
        supabase.from("course_tutors_public" as any).select("id, full_name, avatar_url, title_en, title_ar"),
        supabase.from("courses").select("*").eq("status", "published").order("position"),
        supabase.from("course_reviews_public" as any).select("id, course_id, student_name, student_avatar_url, rating, comment, source").order("created_at", { ascending: false }).limit(12),
        supabase.from("courses_page_settings").select("hero_badge_ar,hero_badge_en,hero_title_ar,hero_title_en,hero_subtitle_ar,hero_subtitle_en,hero_highlight_ar,hero_highlight_en,community_facebook_url,community_whatsapp_url,community_telegram_url").limit(1).maybeSingle(),
      ]);
      if (c.data) setCategories(c.data as Category[]);
      if (t.data) setTutors(t.data as unknown as Tutor[]);
      if (co.data) setCourses(co.data as Course[]);
      if (r.data) setReviews(r.data as unknown as Review[]);
      if (ps.data) setPageSettings(ps.data as any);
      setLoading(false);
    })();
  }, []);

  const visible = useMemo(() => active === "all" ? courses : courses.filter((c) => c.category_id === active), [active, courses]);
  const tutorById = (id: string | null) => tutors.find((x) => x.id === id);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <section className="py-12 sm:py-16 lg:py-20 relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[20rem] sm:h-[28rem] w-[90%] sm:w-[40rem] rounded-full bg-secondary/30 blur-[120px]" />
          </div>
          <div className="container">
            <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center mb-12 sm:mb-14">
              {/* Text */}
              <div className="relative isolate text-center lg:text-start max-w-xl mx-auto lg:mx-0 order-2 lg:order-1">
                <div className="relative z-10 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-4">
                  <GraduationCap className="h-4 w-4" />
                  {pageSettings ? (isAr ? pageSettings.hero_badge_ar : pageSettings.hero_badge_en) : (isAr ? "كورساتنا" : "Our Courses")}
                </div>
                <h1 className="relative z-10 text-3xl sm:text-4xl lg:text-5xl xl:text-6xl mb-4 leading-[1.1]">
                  {pageSettings ? (isAr ? pageSettings.hero_title_ar : pageSettings.hero_title_en) : (isAr ? "خليك ذكي واستثمر في نفسك صح" : "Be smart — invest in yourself the right way")}
                </h1>
                <p className="relative z-10 text-base sm:text-lg text-foreground/70 leading-relaxed">
                  {pageSettings ? (isAr ? pageSettings.hero_subtitle_ar : pageSettings.hero_subtitle_en) : ""}
                </p>
                <p className="relative z-10 mt-2 text-sm font-semibold text-primary">
                  {pageSettings ? (isAr ? pageSettings.hero_highlight_ar : pageSettings.hero_highlight_en) : ""}
                </p>
              </div>

              {/* Image card */}
              <div className="order-1 lg:order-2 relative mx-auto w-full max-w-md lg:max-w-none">
                <div className="absolute -inset-3 sm:-inset-4 rounded-[2rem] bg-gradient-to-br from-primary/20 via-secondary/40 to-accent/20 blur-2xl opacity-70" aria-hidden="true" />
                <div className="absolute -top-3 -end-3 h-20 w-20 rounded-full bg-primary/10 blur-2xl" aria-hidden="true" />
                <div className="relative rounded-3xl overflow-hidden border border-border/60 bg-card shadow-elevate ring-1 ring-foreground/5">
                  <div className="aspect-square sm:aspect-[4/3] lg:aspect-square w-full">
                    <img
                      src={coursesHeroBg}
                      alt={isAr ? "تخصصات الكورسات" : "Course tracks"}
                      className="w-full h-full object-cover"
                      loading="eager"
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/30 via-transparent to-transparent" />
                </div>
              </div>
            </div>

            {/* Category filter */}
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-10">
              <FilterChip active={active === "all"} onClick={() => setActive("all")} label={isAr ? "الكل" : "All"} />
              {categories.map((c) => (
                <FilterChip key={c.id} active={active === c.id} onClick={() => setActive(c.id)} label={isAr ? c.name_ar : c.name_en} />
              ))}
            </div>

            {loading ? (
              <div className="text-center text-muted-foreground py-12">{isAr ? "جاري التحميل..." : "Loading..."}</div>
            ) : visible.length === 0 ? (
              <div className="text-center text-muted-foreground py-12">{isAr ? "لا توجد كورسات حالياً، تابعنا قريباً!" : "No courses yet — check back soon!"}</div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {visible.map((c) => {
                  const tutor = tutorById(c.tutor_id);
                  const cat = categories.find((x) => x.id === c.category_id);
                  return (
                    <article key={c.id} className="rounded-2xl bg-card border border-border overflow-hidden shadow-card hover:shadow-elevate transition-shadow flex flex-col">
                      {c.cover_image_url ? (
                        <img src={c.cover_image_url} alt={isAr ? c.title_ar : c.title_en} className="w-full h-40 object-cover" loading="lazy" />
                      ) : (
                        <div className="w-full h-40 bg-pastel-violet grid place-items-center"><BookOpen className="h-10 w-10 text-primary" /></div>
                      )}
                      <div className="p-5 flex flex-col gap-3 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          {cat && <Badge variant="secondary">{isAr ? cat.name_ar : cat.name_en}</Badge>}
                          {c.average_rating > 0 && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {c.average_rating}
                            </span>
                          )}
                        </div>
                        <h2 className="text-lg font-bold leading-tight">{isAr ? c.title_ar : c.title_en}</h2>
                        {(c.short_description_en || c.short_description_ar) && (
                          <p className="text-sm text-foreground/70 line-clamp-2">{isAr ? c.short_description_ar : c.short_description_en}</p>
                        )}
                        {tutor && (
                          <div className="flex items-center gap-2 text-xs text-foreground/70">
                            {tutor.avatar_url ? (
                              <img src={tutor.avatar_url} alt={tutor.full_name} className="h-6 w-6 rounded-full object-cover" />
                            ) : (
                              <div className="h-6 w-6 rounded-full bg-secondary grid place-items-center"><GraduationCap className="h-3 w-3 text-primary" /></div>
                            )}
                            <span>{tutor.full_name}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          {c.duration_hours && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{c.duration_hours}h</span>}
                          {c.total_lessons > 0 && <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{c.total_lessons}</span>}
                        </div>
                        <div className="flex items-center gap-2 mt-auto">
                          {c.facebook_url && <a href={c.facebook_url} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-foreground/60 hover:text-foreground"><Facebook className="h-4 w-4" /></a>}
                          {c.instagram_url && <a href={c.instagram_url} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-foreground/60 hover:text-foreground"><Instagram className="h-4 w-4" /></a>}
                          {c.youtube_url && <a href={c.youtube_url} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="text-foreground/60 hover:text-foreground"><Youtube className="h-4 w-4" /></a>}
                        </div>
                        {(() => {
                          const recordedOn = c.recorded_enabled !== false;
                          const liveOn = !!c.live_enabled;
                          const seatsLeft = c.live_seats_total != null
                            ? Math.max(0, c.live_seats_total - (c.live_seats_taken ?? 0))
                            : null;
                          const liveFull = c.live_seats_total != null && seatsLeft === 0;

                          const priceLines = (cents: number, cur: string) => {
                            const base = cents / 100;
                            const u = cur.toUpperCase();
                            const usd = u === "USD" ? base : u === "EGP" ? +(base / 50).toFixed(2) : base;
                            const egp = u === "EGP" ? base : u === "USD" ? Math.round(base * 50) : base;
                            return { usd, egp };
                          };

                          const openEnroll = (mode: "recorded" | "live", currency: "USD" | "EGP") => {
                            setEnrollCourse(c); setEnrollMode(mode); setEnrollCurrency(currency); setEnrollOpen(true);
                          };

                          if (c.price_cents === 0 && !liveOn) {
                            return (
                              <div className="pt-2 border-t border-border flex items-center justify-between">
                                <div className="text-base font-bold">{isAr ? "مجاني" : "Free"}</div>
                                <Button size="sm" onClick={() => { setEnrollCourse(c); setEnrollMode("recorded"); setEnrollCurrency(undefined); setEnrollOpen(true); }}>
                                  {isAr ? "اشترك الآن" : "Enroll"}
                                </Button>
                              </div>
                            );
                          }

                          return (
                            <div className="pt-2 border-t border-border space-y-3">
                              {recordedOn && (
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold inline-flex items-center gap-1">
                                      <PlayCircle className="h-3.5 w-3.5" />
                                      {isAr ? "كورس مسجّل" : "Recorded"}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground">{isAr ? "ابدأ فورًا" : "Start anytime"}</span>
                                  </div>
                                  {(() => {
                                    const p = priceLines(c.price_cents, c.currency);
                                    return (
                                      <div className="grid grid-cols-2 gap-2">
                                        <Button size="sm" variant="outline" className="flex-col h-auto py-1.5" onClick={() => openEnroll("recorded", "USD")}>
                                          <span className="text-[10px] opacity-70">USD</span>
                                          <span className="text-xs font-bold">{p.usd} USD</span>
                                        </Button>
                                        <Button size="sm" variant="outline" className="flex-col h-auto py-1.5" onClick={() => openEnroll("recorded", "EGP")}>
                                          <span className="text-[10px] opacity-70">EGP</span>
                                          <span className="text-xs font-bold">{p.egp.toLocaleString()} EGP</span>
                                        </Button>
                                      </div>
                                    );
                                  })()}
                                </div>
                              )}

                              {liveOn && (
                                <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold inline-flex items-center gap-1 text-primary">
                                      <Radio className="h-3.5 w-3.5" />
                                      {isAr ? "احجز مقعدك أونلاين مع المعلم" : "Reserve your live seat with the instructor"}
                                    </span>
                                    {seatsLeft != null && (
                                      <span className={cn("text-[10px] font-semibold whitespace-nowrap", liveFull ? "text-destructive" : "text-emerald-600")}>
                                        {liveFull
                                          ? (isAr ? "اكتملت المقاعد" : "Sold out")
                                          : (isAr ? `متبقي ${seatsLeft} مقعد` : `${seatsLeft} seats left`)}
                                      </span>
                                    )}
                                  </div>
                                  {c.live_starts_at && (
                                    <div className="text-[10px] text-muted-foreground">
                                      {isAr ? "يبدأ" : "Starts"}: {new Date(c.live_starts_at).toLocaleDateString(isAr ? "ar-EG" : "en-US")}
                                    </div>
                                  )}
                                  <p className="text-[11px] text-foreground/70 leading-snug">
                                    {isAr
                                      ? "جلسات مباشرة مع المعلم — هنتواصل معاك لتحديد ميعاد المحاضرات. اختر طريقة الدفع المناسبة:"
                                      : "Live sessions with the instructor — we'll contact you to set the schedule. Pick your payment currency:"}
                                  </p>
                                  {(() => {
                                    const p = priceLines(c.live_price_cents ?? c.price_cents, c.live_currency ?? c.currency);
                                    return (
                                      <div className="grid grid-cols-2 gap-2">
                                        <Button size="sm" disabled={liveFull} className="flex-col h-auto py-1.5" onClick={() => openEnroll("live", "USD")}>
                                          <span className="text-[10px] opacity-80">{isAr ? "احجز بالدولار" : "Reserve • USD"}</span>
                                          <span className="text-xs font-bold">{p.usd} USD</span>
                                        </Button>
                                        <Button size="sm" disabled={liveFull} className="flex-col h-auto py-1.5" onClick={() => openEnroll("live", "EGP")}>
                                          <span className="text-[10px] opacity-80">{isAr ? "احجز بالجنيه" : "Reserve • EGP"}</span>
                                          <span className="text-xs font-bold">{p.egp.toLocaleString()} EGP</span>
                                        </Button>
                                      </div>
                                    );
                                  })()}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Reviews */}
            {reviews.length > 0 && (
              <div className="mt-20">
                <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8">{isAr ? "آراء طلابنا" : "What our students say"}</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {reviews.map((r) => (
                    <article key={r.id} className="rounded-2xl bg-card border border-border p-5 shadow-card">
                      <div className="flex items-center gap-3 mb-3">
                        {r.student_avatar_url ? (
                          <img src={r.student_avatar_url} alt={r.student_name} className="h-10 w-10 rounded-full object-cover" />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-secondary grid place-items-center font-bold text-primary">{r.student_name.charAt(0)}</div>
                        )}
                        <div className="flex-1">
                          <div className="font-semibold text-sm">{r.student_name}</div>
                          <div className="flex items-center gap-0.5">
                            {[1,2,3,4,5].map((i) => <Star key={i} className={`h-3 w-3 ${i <= r.rating ? "fill-amber-400 text-amber-400" : "text-muted"}`} />)}
                          </div>
                        </div>
                      </div>
                      {r.comment && <p className="text-sm text-foreground/80 leading-relaxed">{r.comment}</p>}
                    </article>
                  ))}
                </div>
              </div>
            )}

            <StudentSuccessMarquee />

            <div className="text-center mt-14 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a href="/#contact"><Button variant="hero" size="lg">{isAr ? "تواصل معنا للتسجيل" : "Contact us to enroll"}</Button></a>
              <Button variant="outline" size="lg" className="gap-2" onClick={() => setCommunityOpen(true)}>
                <Users className="h-4 w-4" />
                {isAr ? "انضم لمجتمع وميض" : "Join our WAMEEDH community"}
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />

      {/* Community choice dialog */}
      <Dialog open={communityOpen} onOpenChange={setCommunityOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">
              {isAr ? "انضم لمجتمع وميض" : "Join WAMEEDH community"}
            </DialogTitle>
            <DialogDescription className="text-center">
              {isAr ? "اختر المنصة المفضلة لك" : "Pick your preferred platform"}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 mt-2">
            <a href={pageSettings?.community_facebook_url || "https://www.facebook.com/groups/wameedh"} target="_blank" rel="noopener noreferrer" className="block">
              <Button variant="outline" size="lg" className="w-full justify-start gap-3 h-14">
                <Facebook className="h-5 w-5 text-[#1877F2]" />
                <div className="text-start flex-1">
                  <div className="font-bold text-sm">{isAr ? "جروب فيسبوك" : "Facebook Group"}</div>
                  <div className="text-[11px] text-muted-foreground">{isAr ? "نقاشات ومحتوى تعليمي" : "Discussions & content"}</div>
                </div>
              </Button>
            </a>
            <a href={pageSettings?.community_whatsapp_url || "https://chat.whatsapp.com/wameedh-community"} target="_blank" rel="noopener noreferrer" className="block">
              <Button variant="outline" size="lg" className="w-full justify-start gap-3 h-14">
                <MessageCircle className="h-5 w-5 text-[#25D366]" />
                <div className="text-start flex-1">
                  <div className="font-bold text-sm">{isAr ? "جروب واتساب" : "WhatsApp Group"}</div>
                  <div className="text-[11px] text-muted-foreground">{isAr ? "تواصل سريع وإشعارات" : "Quick chat & alerts"}</div>
                </div>
              </Button>
            </a>
            <a href={pageSettings?.community_telegram_url || "https://t.me/wameedh_community"} target="_blank" rel="noopener noreferrer" className="block">
              <Button variant="outline" size="lg" className="w-full justify-start gap-3 h-14">
                <Send className="h-5 w-5 text-[#229ED9]" />
                <div className="text-start flex-1">
                  <div className="font-bold text-sm">{isAr ? "قناة تيليجرام" : "Telegram Channel"}</div>
                  <div className="text-[11px] text-muted-foreground">{isAr ? "إعلانات وعروض حصرية" : "Updates & offers"}</div>
                </div>
              </Button>
            </a>
          </div>
        </DialogContent>
      </Dialog>
      <CourseEnrollDialog
        open={enrollOpen}
        onOpenChange={setEnrollOpen}
        course={enrollCourse ? {
          id: enrollCourse.id,
          title_en: enrollCourse.title_en,
          title_ar: enrollCourse.title_ar,
          price_cents: enrollMode === "live" ? (enrollCourse.live_price_cents ?? enrollCourse.price_cents) : enrollCourse.price_cents,
          currency: enrollMode === "live" ? (enrollCourse.live_currency ?? enrollCourse.currency) : enrollCourse.currency,
        } : null}
        preselectedCurrency={enrollCurrency}
        enrollmentMode={enrollMode}
      />
    </div>
  );
};

const FilterChip = ({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) => (
  <button
    onClick={onClick}
    className={cn(
      "inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold transition-colors",
      active ? "bg-primary text-primary-foreground border-primary" : "bg-card hover:bg-muted text-foreground/80",
    )}
  >
    {label}
  </button>
);

export default Courses;
