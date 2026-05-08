import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Share2,
  Facebook,
  Instagram,
  Twitter,
  Linkedin,
  Music2,
  Globe,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
  Copy,
  Heart,
} from "lucide-react";
import { toast } from "sonner";

type Platform = "facebook" | "instagram" | "twitter" | "linkedin" | "tiktok" | "other";
type ShareStatus = "pending" | "verified" | "rejected";

interface ShareRow {
  id: string;
  platform: Platform;
  post_url: string;
  note: string | null;
  status: ShareStatus;
  created_at: string;
}

const PLATFORM_META: Record<
  Platform,
  { icon: typeof Facebook; label: string; color: string; intentUrl?: (text: string, url?: string) => string }
> = {
  facebook: {
    icon: Facebook,
    label: "Facebook",
    color: "bg-blue-600 hover:bg-blue-700 text-white",
    intentUrl: (text, url) =>
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url ?? "")}&quote=${encodeURIComponent(text)}`,
  },
  instagram: {
    icon: Instagram,
    label: "Instagram",
    color: "bg-gradient-to-br from-pink-500 via-rose-500 to-orange-400 hover:opacity-90 text-white",
  },
  twitter: {
    icon: Twitter,
    label: "Twitter / X",
    color: "bg-slate-900 hover:bg-slate-800 text-white",
    intentUrl: (text, url) =>
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}${url ? `&url=${encodeURIComponent(url)}` : ""}`,
  },
  linkedin: {
    icon: Linkedin,
    label: "LinkedIn",
    color: "bg-sky-700 hover:bg-sky-800 text-white",
    intentUrl: (_text, url) =>
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url ?? "")}`,
  },
  tiktok: { icon: Music2, label: "TikTok", color: "bg-slate-900 hover:bg-slate-800 text-white" },
  other: { icon: Globe, label: "Other", color: "bg-muted hover:bg-muted/80" },
};

const STATUS_STYLES: Record<ShareStatus, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  verified: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  rejected: "bg-red-500/15 text-red-700 dark:text-red-300",
};

const STATUS_ICON: Record<ShareStatus, typeof Clock> = {
  pending: Clock,
  verified: CheckCircle2,
  rejected: XCircle,
};

interface Props {
  projectId: string;
  clientEmail: string;
  projectTitle: string;
}

export function SocialShareCard({ projectId, clientEmail, projectTitle }: Props) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [shares, setShares] = useState<ShareRow[]>([]);
  const [platform, setPlatform] = useState<Platform>("facebook");
  const [postUrl, setPostUrl] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState<{
    fb: string | null;
    ig: string | null;
    msg: string | null;
  }>({ fb: null, ig: null, msg: null });

  const defaultMsg = ar
    ? `تجربة رائعة مع الفريق في "${projectTitle}"! أنصح بهم بشدة 🌟`
    : `Amazing experience working on "${projectTitle}" with this team! Highly recommend 🌟`;

  const load = async () => {
    const [sharesRes, settingsRes] = await Promise.all([
      supabase
        .from("client_social_shares")
        .select("id, platform, post_url, note, status, created_at")
        .eq("project_id", projectId)
        .order("created_at", { ascending: false }),
      supabase
        .from("app_settings_public")
        .select("facebook_page_url, instagram_page_url, social_share_message")
        .limit(1)
        .maybeSingle(),
    ]);
    setShares((sharesRes.data as ShareRow[]) ?? []);
    if (settingsRes.data) {
      setSettings({
        fb: settingsRes.data.facebook_page_url,
        ig: settingsRes.data.instagram_page_url,
        msg: settingsRes.data.social_share_message,
      });
    }
  };

  useEffect(() => {
    load();
  }, [projectId]);

  const shareMessage = settings.msg || defaultMsg;

  const copyMessage = async () => {
    await navigator.clipboard.writeText(shareMessage);
    toast.success(ar ? "تم نسخ الرسالة" : "Message copied");
  };

  const submit = async () => {
    if (!postUrl.trim() || !/^https?:\/\//i.test(postUrl.trim())) {
      toast.error(ar ? "أدخل رابط منشور صحيح" : "Enter a valid post URL");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("client_social_shares").insert({
      project_id: projectId,
      client_email: clientEmail,
      platform,
      post_url: postUrl.trim(),
      note: note.trim() || null,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(ar ? "شكراً جزيلاً على مشاركتك! ❤️" : "Thank you for sharing! ❤️");
    setPostUrl("");
    setNote("");
    load();
  };

  const PlatformIcon = PLATFORM_META[platform].icon;

  return (
    <div className="mt-5 rounded-xl border-2 border-pink-500/30 bg-gradient-to-br from-pink-500/10 via-rose-500/5 to-purple-500/10 p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-pink-500/20 shrink-0">
          <Heart className="h-5 w-5 text-pink-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-base flex items-center gap-2 flex-wrap">
            <Share2 className="h-4 w-4" />
            {ar ? "شاركنا تجربتك على السوشيال ميديا" : "Share your experience on social media"}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {ar
              ? "سعدنا بخدمتك! لو نالت تجربتك إعجابك، شاركها مع متابعينك على فيسبوك أو انستجرام أو أي منصة تفضلها — وكلمة منك بتفرق معانا كتير 💙"
              : "We loved working with you! If you enjoyed the experience, please share it on Facebook, Instagram, or any platform — your word means the world to us 💙"}
          </p>
        </div>
      </div>

      {/* Suggested message + quick share */}
      <div className="rounded-lg bg-background/70 border border-border p-3 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {ar ? "رسالة مقترحة (اختياري)" : "Suggested message (optional)"}
        </div>
        <p className="text-sm italic">"{shareMessage}"</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={copyMessage}>
            <Copy className="h-3.5 w-3.5" />
            {ar ? "نسخ الرسالة" : "Copy message"}
          </Button>
          {settings.fb && (
            <a href={settings.fb} target="_blank" rel="noopener noreferrer">
              <Button size="sm" className={PLATFORM_META.facebook.color}>
                <Facebook className="h-3.5 w-3.5" />
                {ar ? "صفحتنا على فيسبوك" : "Our Facebook"}
              </Button>
            </a>
          )}
          {settings.ig && (
            <a href={settings.ig} target="_blank" rel="noopener noreferrer">
              <Button size="sm" className={PLATFORM_META.instagram.color}>
                <Instagram className="h-3.5 w-3.5" />
                {ar ? "صفحتنا على انستجرام" : "Our Instagram"}
              </Button>
            </a>
          )}
          <a
            href={PLATFORM_META.facebook.intentUrl!(shareMessage, settings.fb ?? undefined)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button size="sm" variant="outline">
              <Share2 className="h-3.5 w-3.5" />
              {ar ? "نشر على فيسبوك" : "Post to Facebook"}
            </Button>
          </a>
          <a
            href={PLATFORM_META.twitter.intentUrl!(shareMessage, settings.fb ?? undefined)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button size="sm" variant="outline">
              <Twitter className="h-3.5 w-3.5" />
              {ar ? "نشر على X" : "Post to X"}
            </Button>
          </a>
        </div>
      </div>

      {/* Submit a posted share for confirmation */}
      <div className="rounded-lg bg-background/70 border border-border p-3 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {ar ? "نشرت بالفعل؟ ابعتلنا الرابط" : "Already posted? Send us the link"}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(Object.keys(PLATFORM_META) as Platform[]).map((pl) => {
            const Icon = PLATFORM_META[pl].icon;
            const active = platform === pl;
            return (
              <button
                key={pl}
                type="button"
                onClick={() => setPlatform(pl)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  active ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted/50"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {PLATFORM_META[pl].label}
              </button>
            );
          })}
        </div>
        <Input
          type="url"
          placeholder={ar ? "https://facebook.com/... رابط منشورك" : "https://facebook.com/... your post URL"}
          value={postUrl}
          onChange={(e) => setPostUrl(e.target.value)}
          dir="ltr"
        />
        <Textarea
          rows={2}
          placeholder={ar ? "ملاحظة إضافية (اختياري)" : "Optional note"}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button onClick={submit} disabled={busy} className="w-full">
          <PlatformIcon className="h-4 w-4" />
          {ar ? "إرسال رابط المنشور" : "Submit post link"}
        </Button>
      </div>

      {/* Submitted shares list */}
      {shares.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {ar ? "مشاركاتك" : "Your shares"}
          </div>
          {shares.map((s) => {
            const Icon = PLATFORM_META[s.platform].icon;
            const StatusIcon = STATUS_ICON[s.status];
            return (
              <div key={s.id} className="rounded-lg bg-background/60 border border-border p-3 flex items-start gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-md bg-muted shrink-0">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold">{PLATFORM_META[s.platform].label}</span>
                    <Badge className={`${STATUS_STYLES[s.status]} text-[10px]`}>
                      <StatusIcon className="h-3 w-3 me-1" />
                      {s.status === "pending"
                        ? ar ? "بانتظار التحقق" : "Pending"
                        : s.status === "verified"
                          ? ar ? "تم التحقق ❤️" : "Verified ❤️"
                          : ar ? "مرفوض" : "Rejected"}
                    </Badge>
                  </div>
                  <a
                    href={s.post_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1 break-all"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    <span className="truncate max-w-[260px]">{s.post_url}</span>
                  </a>
                  {s.note && <p className="text-xs text-muted-foreground mt-1">{s.note}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
