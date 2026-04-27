import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Facebook,
  Instagram,
  ExternalLink,
  Quote,
  CheckCircle2,
  Star,
} from "lucide-react";

type Platform = "facebook" | "instagram" | "twitter" | "linkedin" | "tiktok" | "other";

interface Testimonial {
  id: string;
  quote: string;
  name: string;
  role: string;
  tone: string;
  platform?: Platform;
  postUrl?: string;
  verified?: boolean;
  rating?: number | null;
}

const TONES = [
  "bg-pastel-blue",
  "bg-pastel-violet",
  "bg-pastel-yellow",
  "bg-pastel-pink",
  "bg-pastel-green",
  "bg-pastel-peach",
];

const PLATFORM_ICON: Record<Platform, typeof Facebook> = {
  facebook: Facebook,
  instagram: Instagram,
  twitter: ExternalLink,
  linkedin: ExternalLink,
  tiktok: ExternalLink,
  other: ExternalLink,
};

export const Testimonials = () => {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const [dynamic, setDynamic] = useState<Testimonial[]>([]);
  const [social, setSocial] = useState<{ fb: string | null; ig: string | null }>({
    fb: null,
    ig: null,
  });
  const [openAll, setOpenAll] = useState(false);

  useEffect(() => {
    (async () => {
      const [sharesRes, reviewsRes, settingsRes] = await Promise.all([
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
        supabase
          .from("app_settings")
          .select("facebook_page_url, instagram_page_url")
          .limit(1)
          .maybeSingle(),
      ]);

      const fromShares: Testimonial[] = ((sharesRes.data as any[]) ?? [])
        .filter((s) => s.note && s.note.trim().length > 0)
        .map((s, i) => ({
          id: `share-${s.id}`,
          quote: s.note,
          name: s.client_email?.split("@")[0] ?? (ar ? "عميل سعيد" : "Happy client"),
          role: ar ? "تجربة موثقة" : "Verified client",
          tone: TONES[i % TONES.length],
          platform: s.platform,
          postUrl: s.post_url,
          verified: true,
        }));

      const fromReviews: Testimonial[] = ((reviewsRes.data as any[]) ?? [])
        .filter((r) => r.comment && r.comment.trim().length > 0)
        .map((r, i) => ({
          id: `rev-${r.id}`,
          quote: r.comment,
          name: r.client_email?.split("@")[0] ?? (ar ? "عميل" : "Client"),
          role: ar ? "تقييم نهائي" : "Final review",
          tone: TONES[(i + 2) % TONES.length],
          verified: true,
          rating: r.rating,
        }));

      setDynamic([...fromShares, ...fromReviews]);
      if (settingsRes.data) {
        setSocial({
          fb: settingsRes.data.facebook_page_url ?? null,
          ig: settingsRes.data.instagram_page_url ?? null,
        });
      }
    })();
  }, [ar]);

  const fallback: Testimonial[] = useMemo(
    () => [
      { id: "f1", quote: t("t1.quote"), name: t("t1.name"), role: t("t1.role"), tone: TONES[0] },
      { id: "f2", quote: t("t2.quote"), name: t("t2.name"), role: t("t2.role"), tone: TONES[1] },
      { id: "f3", quote: t("t3.quote"), name: t("t3.name"), role: t("t3.role"), tone: TONES[2] },
    ],
    [t],
  );

  // Combine dynamic and fallback so the marquee always feels alive
  const all = useMemo<Testimonial[]>(() => {
    const merged = [...dynamic, ...fallback];
    // pad up to 9 by repeating fallback if needed so columns look full
    const padded = [...merged];
    let i = 0;
    while (padded.length < 9) {
      padded.push({ ...fallback[i % fallback.length], id: `pad-${padded.length}` });
      i++;
    }
    return padded;
  }, [dynamic, fallback]);

  // split into 3 columns
  const columns: Testimonial[][] = [[], [], []];
  all.forEach((it, idx) => columns[idx % 3].push(it));

  const colAnimations = ["animate-marquee-up", "animate-marquee-down", "animate-marquee-up-slow"];

  return (
    <section id="testimonials" className="py-20 lg:py-28 overflow-hidden">
      <div className="container">
        <div className="text-center mb-10 lg:mb-14">
          <h2 className="text-4xl lg:text-5xl mb-4">{t("testimonials.title")}</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            {ar
              ? "آراء عملائنا بعد تجربتهم معنا — تقييمات حقيقية ومنشورات على السوشيال ميديا."
              : "Real words from our clients — verified reviews and social media posts."}
          </p>

          {/* Social follow row */}
          <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
            {social.fb && (
              <a href={social.fb} target="_blank" rel="noopener noreferrer">
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white gap-2">
                  <Facebook className="h-4 w-4" />
                  {ar ? "تابعنا على فيسبوك" : "Follow on Facebook"}
                </Button>
              </a>
            )}
            {social.ig && (
              <a href={social.ig} target="_blank" rel="noopener noreferrer">
                <Button
                  size="sm"
                  className="bg-gradient-to-br from-pink-500 via-rose-500 to-orange-400 hover:opacity-90 text-white gap-2"
                >
                  <Instagram className="h-4 w-4" />
                  {ar ? "تابعنا على انستجرام" : "Follow on Instagram"}
                </Button>
              </a>
            )}
            <Dialog open={openAll} onOpenChange={setOpenAll}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="gap-2">
                  <Quote className="h-4 w-4" />
                  {ar ? "شاهد كل التقييمات" : "View all testimonials"}
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{t("testimonials.title")}</DialogTitle>
                </DialogHeader>
                <div className="grid sm:grid-cols-2 gap-4 mt-2">
                  {all.map((it) => (
                    <TestimonialCard key={`all-${it.id}`} item={it} ar={ar} compact />
                  ))}
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* 3-column vertical marquee — max 3 cards visible per column at once */}
        <div className="relative">
          {/* fade overlays */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-background to-transparent z-10" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background to-transparent z-10" />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 h-[640px] overflow-hidden">
            {columns.map((col, ci) => (
              <div key={ci} className="relative overflow-hidden group">
                <div
                  className={`flex flex-col gap-5 ${colAnimations[ci]} group-hover:[animation-play-state:paused]`}
                >
                  {/* duplicate list for seamless loop */}
                  {[...col, ...col].map((it, idx) => (
                    <TestimonialCard key={`${ci}-${idx}-${it.id}`} item={it} ar={ar} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

const TestimonialCard = ({
  item,
  ar,
  compact,
}: {
  item: Testimonial;
  ar: boolean;
  compact?: boolean;
}) => {
  const PIcon = item.platform ? PLATFORM_ICON[item.platform] : null;
  return (
    <div
      className={`${item.tone} rounded-3xl ${compact ? "p-5" : "p-6"} flex flex-col shadow-card relative`}
    >
      {item.verified && (
        <Badge className="absolute top-3 end-3 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] gap-1 border-0">
          <CheckCircle2 className="h-3 w-3" />
          {ar ? "موثّق" : "Verified"}
        </Badge>
      )}
      {item.rating && (
        <div className="flex gap-0.5 mb-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star
              key={i}
              className={`h-3.5 w-3.5 ${i < item.rating! ? "fill-amber-500 text-amber-500" : "text-foreground/20"}`}
            />
          ))}
        </div>
      )}
      <p className="text-sm leading-relaxed mb-4 flex-grow line-clamp-6">"{item.quote}"</p>
      <div className="pt-3 border-t border-foreground/10 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold truncate">{item.name}</div>
          <div className="text-xs opacity-70 mt-0.5 truncate">{item.role}</div>
        </div>
        {item.postUrl && PIcon && (
          <a
            href={item.postUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="grid h-8 w-8 place-items-center rounded-full bg-foreground/10 hover:bg-foreground/20 transition shrink-0"
            title={ar ? "عرض المنشور" : "View post"}
          >
            <PIcon className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </div>
  );
};
