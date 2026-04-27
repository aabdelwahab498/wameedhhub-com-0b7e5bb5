import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import {
  Facebook,
  Instagram,
  ExternalLink,
  CheckCircle2,
  Star,
  Linkedin,
  Twitter,
} from "lucide-react";

type Platform = "facebook" | "instagram" | "twitter" | "linkedin" | "tiktok" | "other";

interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  platform?: Platform;
  postUrl?: string;
  verified?: boolean;
  rating?: number | null;
}

// Rotation: violet → yellow → blue
const TONES = ["bg-pastel-violet", "bg-pastel-yellow", "bg-pastel-blue"];

const PLATFORM_ICON: Record<Platform, typeof Facebook> = {
  facebook: Facebook,
  instagram: Instagram,
  twitter: Twitter,
  linkedin: Linkedin,
  tiktok: ExternalLink,
  other: ExternalLink,
};

const PLATFORM_COLOR: Record<Platform, string> = {
  facebook: "text-blue-600",
  instagram: "text-pink-600",
  twitter: "text-sky-500",
  linkedin: "text-blue-700",
  tiktok: "text-foreground",
  other: "text-foreground",
};

export const Testimonials = () => {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const [dynamic, setDynamic] = useState<Testimonial[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    (async () => {
      const [sharesRes, reviewsRes] = await Promise.all([
        supabase
          .from("client_social_shares")
          .select("id, platform, post_url, note, client_email, created_at, status")
          .eq("status", "verified")
          .order("created_at", { ascending: false })
          .limit(40),
        supabase
          .from("client_reviews")
          .select("id, kind, rating, comment, client_email, created_at")
          .eq("kind", "final_review")
          .gte("rating", 4)
          .order("created_at", { ascending: false })
          .limit(40),
      ]);

      const fromShares: Testimonial[] = ((sharesRes.data as any[]) ?? [])
        .filter((s) => s.note && s.note.trim().length > 0)
        .map((s) => ({
          id: `share-${s.id}`,
          quote: s.note,
          name: s.client_email?.split("@")[0] ?? (ar ? "عميل سعيد" : "Happy client"),
          role: ar ? "تجربة موثقة" : "Verified client",
          platform: s.platform,
          postUrl: s.post_url,
          verified: true,
        }));

      const fromReviews: Testimonial[] = ((reviewsRes.data as any[]) ?? [])
        .filter((r) => r.comment && r.comment.trim().length > 0)
        .map((r) => ({
          id: `rev-${r.id}`,
          quote: r.comment,
          name: r.client_email?.split("@")[0] ?? (ar ? "عميل" : "Client"),
          role: ar ? "تقييم نهائي" : "Final review",
          verified: true,
          rating: r.rating,
        }));

      setDynamic([...fromShares, ...fromReviews]);
    })();
  }, [ar]);

  const fallback: Testimonial[] = useMemo(
    () => [
      { id: "f1", quote: t("t1.quote"), name: t("t1.name"), role: t("t1.role"), platform: "facebook", postUrl: "#" },
      { id: "f2", quote: t("t2.quote"), name: t("t2.name"), role: t("t2.role"), platform: "instagram", postUrl: "#" },
      { id: "f3", quote: t("t3.quote"), name: t("t3.name"), role: t("t3.role"), platform: "facebook", postUrl: "#" },
    ],
    [t],
  );

  const all = useMemo<Testimonial[]>(
    () => (dynamic.length > 0 ? [...dynamic, ...fallback] : fallback),
    [dynamic, fallback],
  );

  // auto-advance every 3 seconds
  useEffect(() => {
    if (all.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % all.length);
    }, 3000);
    return () => clearInterval(id);
  }, [all.length]);

  const current = all[index % all.length];
  const tone = TONES[index % TONES.length];

  if (!current) return null;

  return (
    <section id="testimonials" className="py-12 sm:py-20 lg:py-28">
      <div className="container">
        <div className="text-center mb-8 sm:mb-10 lg:mb-14">
          <h2 className="text-3xl sm:text-4xl lg:text-5xl mb-3 sm:mb-4">{t("testimonials.title")}</h2>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
            {ar
              ? "آراء عملائنا بعد تجربتهم معنا — تقييمات حقيقية ومنشورات على السوشيال ميديا."
              : "Real words from our clients — verified reviews and social media posts."}
          </p>
        </div>

        {/* Single centered card that flips horizontally every 3s */}
        <div className="max-w-2xl mx-auto relative" style={{ perspective: "1200px" }}>
          <div
            key={current.id + "-" + index}
            className={`${tone} rounded-3xl p-6 sm:p-8 lg:p-10 shadow-card relative animate-flip-in min-h-[240px] sm:min-h-[260px] flex flex-col`}
          >
            {current.verified && (
              <Badge className="absolute top-4 end-4 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] gap-1 border-0">
                <CheckCircle2 className="h-3 w-3" />
                {ar ? "موثّق" : "Verified"}
              </Badge>
            )}

            {current.rating && (
              <div className="flex gap-0.5 mb-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${i < current.rating! ? "fill-amber-500 text-amber-500" : "text-foreground/20"}`}
                  />
                ))}
              </div>
            )}

            <p className="text-base lg:text-lg leading-relaxed mb-6 flex-grow">
              "{current.quote}"
            </p>

            <div className="pt-4 border-t border-foreground/10 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold truncate">{current.name}</div>
                <div className="text-xs opacity-70 mt-0.5 truncate">{current.role}</div>
              </div>

              {/* Social icon — bottom-left in LTR (which is bottom-right visually in RTL handled by flex order) */}
              {current.platform && current.postUrl && (() => {
                const Icon = PLATFORM_ICON[current.platform];
                const color = PLATFORM_COLOR[current.platform];
                return (
                  <a
                    href={current.postUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={ar ? "عرض المنشور" : "View post"}
                    className={`grid h-10 w-10 place-items-center rounded-full bg-background/80 hover:bg-background shadow-sm transition shrink-0 ${color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                );
              })()}
            </div>
          </div>

          {/* dots indicator */}
          <div className="flex items-center justify-center gap-2 mt-6">
            {all.slice(0, Math.min(all.length, 8)).map((_, i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                aria-label={`testimonial ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === index % all.length ? "w-6 bg-foreground" : "w-2 bg-foreground/30"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
