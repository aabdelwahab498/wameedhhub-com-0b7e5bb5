import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  RefreshCw,
  Star,
  ExternalLink,
  Lock,
  Upload,
  Wallet,
  Package,
  Link as LinkIcon,
  FileText,
  Key,
  BookOpen,
  GraduationCap,
  MoreHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { SocialShareCard } from "./SocialShareCard";

type DeliverableKind = "link" | "file" | "credentials" | "documentation" | "training" | "other";
interface Deliverable {
  id: string;
  kind: DeliverableKind;
  title: string;
  url: string | null;
  notes: string | null;
  created_at: string;
}
const KIND_ICON: Record<DeliverableKind, typeof LinkIcon> = {
  link: LinkIcon,
  file: FileText,
  credentials: Key,
  documentation: BookOpen,
  training: GraduationCap,
  other: MoreHorizontal,
};

interface Props {
  projectId: string;
  projectStatus: string;
  previewUrl: string | null;
  previewApprovedAt: string | null;
  finalPaid: boolean;
  finalRating: number | null;
  finalReviewText: string | null;
  productionReleasedAt: string | null;
  productionUrl: string | null;
  deliveryConfirmedAt: string | null;
  deliveryNotes: string | null;
  clientEmail: string;
  projectTitle?: string;
  finalAmountCents: number;
  hasPendingFinalProof: boolean;
  onChanged: () => void;
  onUploadFinalProof: () => void;
}

export function PreviewReviewCard(p: Props) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [busy, setBusy] = useState(false);
  const [revisionMsg, setRevisionMsg] = useState("");
  const [showRevision, setShowRevision] = useState(false);
  const [rating, setRating] = useState<number>(p.finalRating ?? 0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState(p.finalReviewText ?? "");
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);

  useEffect(() => {
    if (!p.finalPaid) return;
    supabase
      .from("project_deliverables")
      .select("id, kind, title, url, notes, created_at")
      .eq("project_id", p.projectId)
      .order("created_at", { ascending: false })
      .then(({ data }) => setDeliverables((data as Deliverable[]) ?? []));
  }, [p.projectId, p.finalPaid, p.deliveryConfirmedAt]);

  const canApprovePreview = p.projectStatus === "in_review" && !p.previewApprovedAt;
  const canSubmitFinalReview = p.previewApprovedAt && p.finalPaid && !p.finalRating;
  const isReleased = !!p.productionReleasedAt;

  const submit = async (kind: "preview_approval" | "preview_revision_request" | "final_review") => {
    setBusy(true);
    const payload: {
      project_id: string;
      client_email: string;
      kind: typeof kind;
      comment?: string;
      rating?: number;
    } = { project_id: p.projectId, client_email: p.clientEmail, kind };
    if (kind === "preview_revision_request") payload.comment = revisionMsg;
    if (kind === "final_review") {
      payload.rating = rating;
      payload.comment = reviewText;
    }
    const { error } = await supabase.from("client_reviews").insert(payload);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(ar ? "تم الإرسال بنجاح" : "Submitted successfully");
    setRevisionMsg("");
    setShowRevision(false);
    p.onChanged();
  };

  if (
    !["in_review", "awaiting_final_payment", "delivered"].includes(p.projectStatus) &&
    !p.previewApprovedAt
  ) {
    return null;
  }

  return (
    <div className="mt-5 pt-5 border-t border-border space-y-4">
      <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4" />
        {ar ? "مراجعة العميل والتسليم" : "Review & Delivery"}
      </h4>

      {p.previewUrl && (
        <div className="rounded-lg border border-border p-3 flex items-center justify-between gap-2 flex-wrap">
          <div className="text-sm">
            <div className="font-semibold">{ar ? "رابط المعاينة" : "Preview link"}</div>
            <div className="text-xs text-muted-foreground truncate max-w-[280px]">{p.previewUrl}</div>
          </div>
          <a href={p.previewUrl} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              {ar ? "فتح" : "Open"}
            </Button>
          </a>
        </div>
      )}

      {canApprovePreview && (
        <div className="rounded-lg bg-teal-500/5 border border-teal-500/20 p-4 space-y-3">
          <p className="text-sm">
            {ar
              ? "راجع المعاينة جيداً. لا يتم تسليم النسخة النهائية للإنتاج إلا بعد موافقتك على البريفيو ودفع الدفعة النهائية."
              : "Review the preview carefully. The production release happens only after you approve the preview AND complete the final payment."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => submit("preview_approval")} disabled={busy}>
              <CheckCircle2 className="h-4 w-4" />
              {ar ? "أوافق على البريفيو" : "I approve the preview"}
            </Button>
            <Button variant="outline" onClick={() => setShowRevision((s) => !s)} disabled={busy}>
              <RefreshCw className="h-4 w-4" />
              {ar ? "أحتاج تعديلات" : "Request revisions"}
            </Button>
          </div>
          {showRevision && (
            <div className="space-y-2">
              <Textarea
                rows={3}
                placeholder={ar ? "ما الذي تريد تعديله؟" : "What would you like changed?"}
                value={revisionMsg}
                onChange={(e) => setRevisionMsg(e.target.value)}
              />
              <Button
                size="sm"
                onClick={() => submit("preview_revision_request")}
                disabled={busy || revisionMsg.trim().length < 3}
              >
                {ar ? "إرسال طلب التعديل" : "Send revision request"}
              </Button>
            </div>
          )}
        </div>
      )}

      {p.previewApprovedAt && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 text-sm flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span className="font-semibold">
            {ar ? "وافقت على البريفيو" : "You approved the preview"}
          </span>
          <span className="text-xs text-muted-foreground">
            {new Date(p.previewApprovedAt).toLocaleString(ar ? "ar-EG" : undefined)}
          </span>
        </div>
      )}

      {p.previewApprovedAt && !p.finalPaid && !isReleased && (
        <div className="rounded-xl bg-gradient-to-br from-amber-500/15 to-orange-500/10 border-2 border-amber-500/40 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-amber-500/20 shrink-0">
              <Wallet className="h-5 w-5 text-amber-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-base">
                {ar ? "🎉 شكراً لموافقتك!" : "🎉 Thanks for your approval!"}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {ar
                  ? "الخطوة الأخيرة قبل تسليم النسخة النهائية: يرجى تسديد الدفعة النهائية ورفع إثبات الدفع."
                  : "Last step before we release the production version: please complete the final payment and upload your proof."}
              </p>
              {p.finalAmountCents > 0 && (
                <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-background/60 border border-border px-3 py-2">
                  <span className="text-xs text-muted-foreground">
                    {ar ? "المبلغ المطلوب" : "Amount due"}:
                  </span>
                  <span className="font-extrabold text-lg text-amber-700 dark:text-amber-400">
                    ${(p.finalAmountCents / 100).toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          </div>
          {p.hasPendingFinalProof ? (
            <div className="rounded-lg bg-background/60 border border-border p-3 text-xs flex items-center gap-2">
              <Lock className="h-4 w-4 text-amber-600" />
              <span className="font-semibold">
                {ar
                  ? "تم استلام إثبات الدفع — في انتظار مراجعة الفريق."
                  : "Proof received — awaiting our team's review."}
              </span>
            </div>
          ) : (
            <Button
              size="lg"
              className="w-full bg-amber-600 hover:bg-amber-700 text-white"
              onClick={p.onUploadFinalProof}
            >
              <Upload className="h-5 w-5" />
              {ar ? "رفع إثبات الدفعة النهائية الآن" : "Upload final payment proof now"}
            </Button>
          )}
        </div>
      )}

      {canSubmitFinalReview && (
        <div className="rounded-lg bg-yellow-500/5 border border-yellow-500/20 p-4 space-y-3">
          <div className="text-sm font-semibold">
            {ar ? "كيف كانت تجربتك؟" : "How was your experience?"}
          </div>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onMouseEnter={() => setHoverRating(n)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(n)}
                className="p-1"
              >
                <Star
                  className={`h-7 w-7 transition-all ${
                    (hoverRating || rating) >= n
                      ? "fill-yellow-500 text-yellow-500"
                      : "text-muted-foreground"
                  }`}
                />
              </button>
            ))}
          </div>
          <Textarea
            rows={3}
            placeholder={ar ? "اكتب رأيك (اختياري)" : "Share your thoughts (optional)"}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
          />
          <Button onClick={() => submit("final_review")} disabled={busy || rating === 0}>
            {ar ? "إرسال الريفيو النهائي" : "Submit final review"}
          </Button>
        </div>
      )}

      {p.finalRating && (
        <div className="rounded-lg bg-muted/40 p-3 space-y-1">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`h-4 w-4 ${n <= (p.finalRating ?? 0) ? "fill-yellow-500 text-yellow-500" : "text-muted-foreground"}`}
              />
            ))}
            <Badge variant="outline" className="ms-2 text-[10px]">
              {ar ? "ريفيوك النهائي" : "Your final review"}
            </Badge>
          </div>
          {p.finalReviewText && <p className="text-xs text-muted-foreground">{p.finalReviewText}</p>}
        </div>
      )}

      {isReleased && (
        <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-semibold">
              {ar ? "تم تسليم النسخة النهائية للإنتاج 🎉" : "Production version released 🎉"}
            </span>
          </div>
          {p.productionUrl && (
            <a href={p.productionUrl} target="_blank" rel="noopener noreferrer">
              <Button size="sm" variant="outline">
                <ExternalLink className="h-3.5 w-3.5" />
                {ar ? "فتح النسخة النهائية" : "Open production"}
              </Button>
            </a>
          )}
        </div>
      )}

      {/* Deliverables (received files/links/credentials from team) */}
      {p.finalPaid && deliverables.length > 0 && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-emerald-600" />
            <span className="text-sm font-bold">
              {p.deliveryConfirmedAt
                ? ar ? "🎉 تم تسليم مشروعك بنجاح" : "🎉 Your project has been delivered"
                : ar ? "ملفات وروابط مشروعك" : "Your project assets"}
            </span>
          </div>
          {p.deliveryConfirmedAt && (
            <p className="text-xs text-muted-foreground">
              {ar ? "تاريخ التسليم: " : "Delivered on: "}
              {new Date(p.deliveryConfirmedAt).toLocaleString(ar ? "ar-EG" : undefined)}
            </p>
          )}
          {p.deliveryNotes && (
            <p className="text-sm italic text-muted-foreground border-s-2 border-emerald-500/40 ps-3">
              "{p.deliveryNotes}"
            </p>
          )}
          <div className="space-y-2">
            {deliverables.map((d) => {
              const Icon = KIND_ICON[d.kind];
              const kindLabel = ar
                ? { link: "رابط", file: "ملف", credentials: "بيانات دخول", documentation: "توثيق", training: "تدريب", other: "آخر" }[d.kind]
                : d.kind;
              return (
                <div key={d.id} className="rounded-lg bg-background/60 p-3 flex items-start gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-md bg-emerald-500/10 shrink-0">
                    <Icon className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold">{d.title}</span>
                      <Badge variant="outline" className="text-[10px]">{kindLabel}</Badge>
                    </div>
                    {d.url && (
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1 break-all"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[260px]">{d.url}</span>
                      </a>
                    )}
                    {d.notes && (
                      <p className="text-xs text-muted-foreground mt-1">{d.notes}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Social media share request — after delivery is confirmed */}
      {p.deliveryConfirmedAt && (
        <SocialShareCard
          projectId={p.projectId}
          clientEmail={p.clientEmail}
          projectTitle={p.projectTitle ?? ""}
        />
      )}
    </div>
  );
}
