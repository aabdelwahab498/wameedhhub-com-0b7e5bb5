import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  XCircle,
  Lock,
  Rocket,
  Star,
  Eye,
  CreditCard,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

interface ProjectRow {
  id: string;
  title: string;
  client_name: string | null;
  client_email: string;
  status: string;
  preview_url?: string | null;
  preview_approved_at?: string | null;
  final_paid: boolean;
  final_rating?: number | null;
  final_review_text?: string | null;
  production_released_at?: string | null;
  production_url?: string | null;
}

interface Review {
  id: string;
  project_id: string;
  kind: "preview_approval" | "preview_revision_request" | "final_review";
  rating: number | null;
  comment: string | null;
  created_at: string;
  client_email: string;
}

interface Props {
  projects: ProjectRow[];
  onChanged: () => void;
  /** "review" stage: focus on preview link + approval status; "delivery" stage: focus on production release. */
  mode: "review" | "delivery";
}

export function ProductionReleaseCard({ projects, onChanged, mode }: Props) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [reviews, setReviews] = useState<Review[]>([]);
  const [previewInputs, setPreviewInputs] = useState<Record<string, string>>({});
  const [productionInputs, setProductionInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (projects.length === 0) return;
    supabase
      .from("client_reviews")
      .select("id, project_id, kind, rating, comment, created_at, client_email")
      .in("project_id", projects.map((p) => p.id))
      .order("created_at", { ascending: false })
      .then(({ data }) => setReviews((data as Review[]) ?? []));
  }, [projects]);

  const reviewsFor = (pid: string) => reviews.filter((r) => r.project_id === pid);

  const savePreviewUrl = async (pid: string) => {
    const url = previewInputs[pid]?.trim();
    if (!url) return;
    setBusyId(pid);
    const { error } = await supabase
      .from("projects")
      .update({ preview_url: url, status: "in_review" })
      .eq("id", pid);
    setBusyId(null);
    if (error) return toast.error(error.message);
    toast.success(ar ? "تم حفظ رابط المعاينة" : "Preview link saved");
    onChanged();
  };

  const releaseToProduction = async (pid: string) => {
    const url = productionInputs[pid]?.trim() || null;
    setBusyId(pid);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("projects")
      .update({
        production_released_at: new Date().toISOString(),
        production_released_by: u.user?.id ?? null,
        production_url: url,
      })
      .eq("id", pid);
    setBusyId(null);
    if (error) return toast.error(error.message);
    toast.success(ar ? "تم تسليم النسخة للإنتاج 🚀" : "Released to production 🚀");
    onChanged();
  };

  if (projects.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <h3 className="font-bold mb-1 flex items-center gap-2">
        {mode === "delivery" ? <Rocket className="h-4 w-4 text-emerald-500" /> : <Eye className="h-4 w-4 text-teal-500" />}
        {mode === "delivery"
          ? ar ? "بوابة التسليم للإنتاج" : "Production release gate"
          : ar ? "مراجعة العميل للبريفيو" : "Client preview review"}
      </h3>
      <p className="text-xs text-muted-foreground mb-4">
        {mode === "delivery"
          ? ar
            ? "لا يتم تسليم النسخة للإنتاج إلا بعد موافقة العميل على البريفيو ودفع الدفعة النهائية."
            : "Production release is locked until the client approves the preview AND the final payment is confirmed."
          : ar
          ? "أرسل رابط المعاينة للعميل وانتظر موافقته أو طلب تعديلات."
          : "Send the preview link to the client and wait for approval or revision requests."}
      </p>

      <ul className="space-y-3">
        {projects.map((p) => {
          const projReviews = reviewsFor(p.id);
          const lastApproval = projReviews.find((r) => r.kind === "preview_approval");
          const revisionRequests = projReviews.filter((r) => r.kind === "preview_revision_request");
          const finalReview = projReviews.find((r) => r.kind === "final_review");
          const previewOk = !!p.preview_approved_at;
          const finalOk = !!p.final_paid;
          const canRelease = previewOk && finalOk && !p.production_released_at;
          const isReleased = !!p.production_released_at;

          return (
            <li key={p.id} className="rounded-xl border border-border p-4 space-y-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="font-semibold text-sm">{p.title}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {p.client_name ?? p.client_email}
                  </div>
                </div>
                {isReleased && (
                  <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    <Rocket className="h-3 w-3 me-1" />
                    {ar ? "تم التسليم" : "Released"}
                  </Badge>
                )}
              </div>

              <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs`}>
                <div className={`rounded-lg p-2.5 flex items-center gap-2 ${previewOk ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted/50 text-muted-foreground"}`}>
                  {previewOk ? <CheckCircle2 className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  <span className="font-semibold">
                    {ar ? "موافقة العميل على البريفيو" : "Client preview approval"}
                  </span>
                </div>
                <div className={`rounded-lg p-2.5 flex items-center gap-2 ${finalOk ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted/50 text-muted-foreground"}`}>
                  {finalOk ? <CheckCircle2 className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
                  <span className="font-semibold">
                    {ar ? "تأكيد الدفعة النهائية" : "Final payment confirmed"}
                  </span>
                </div>
              </div>

              {mode === "review" && !p.preview_approved_at && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold">
                    {ar ? "رابط المعاينة (يراه العميل)" : "Preview link (visible to client)"}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      type="url"
                      placeholder="https://preview.example.com/..."
                      defaultValue={p.preview_url ?? ""}
                      onChange={(e) => setPreviewInputs((s) => ({ ...s, [p.id]: e.target.value }))}
                    />
                    <Button
                      size="sm"
                      onClick={() => savePreviewUrl(p.id)}
                      disabled={busyId === p.id}
                    >
                      {ar ? "حفظ" : "Save"}
                    </Button>
                  </div>
                </div>
              )}

              {p.preview_url && (
                <a
                  href={p.preview_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> {p.preview_url}
                </a>
              )}

              {revisionRequests.length > 0 && (
                <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-3 space-y-2">
                  <div className="text-xs font-bold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                    <XCircle className="h-3.5 w-3.5" />
                    {ar ? "طلبات تعديل من العميل" : "Client revision requests"}
                  </div>
                  {revisionRequests.map((r) => (
                    <div key={r.id} className="text-xs">
                      <p>{r.comment}</p>
                      <p className="text-muted-foreground mt-0.5">
                        {new Date(r.created_at).toLocaleString(ar ? "ar-EG" : undefined)}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {lastApproval && (
                <div className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {ar ? "وافق العميل في" : "Client approved on"}{" "}
                  {new Date(lastApproval.created_at).toLocaleString(ar ? "ar-EG" : undefined)}
                </div>
              )}

              {finalReview && (
                <div className="rounded-lg bg-yellow-500/5 border border-yellow-500/20 p-3">
                  <div className="flex items-center gap-1 mb-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${n <= (finalReview.rating ?? 0) ? "fill-yellow-500 text-yellow-500" : "text-muted-foreground"}`}
                      />
                    ))}
                    <span className="ms-1 text-xs font-semibold">{finalReview.rating}/5</span>
                  </div>
                  {finalReview.comment && (
                    <p className="text-xs text-muted-foreground">{finalReview.comment}</p>
                  )}
                </div>
              )}

              {mode === "delivery" && !isReleased && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <Input
                    type="url"
                    placeholder={ar ? "رابط النسخة النهائية للإنتاج (اختياري)" : "Production URL (optional)"}
                    onChange={(e) => setProductionInputs((s) => ({ ...s, [p.id]: e.target.value }))}
                  />
                  <Button
                    onClick={() => releaseToProduction(p.id)}
                    disabled={!canRelease || busyId === p.id}
                    className="w-full"
                  >
                    <Rocket className="h-4 w-4" />
                    {canRelease
                      ? ar ? "تسليم النسخة للإنتاج" : "Release to production"
                      : ar ? "البوابة مغلقة" : "Gate locked"}
                  </Button>
                  {!canRelease && (
                    <p className="text-[11px] text-muted-foreground text-center">
                      {!previewOk && (ar ? "ينقص: موافقة العميل على البريفيو. " : "Missing: client preview approval. ")}
                      {!finalOk && (ar ? "ينقص: تأكيد الدفعة النهائية." : "Missing: final payment confirmation.")}
                    </p>
                  )}
                </div>
              )}

              {isReleased && p.production_url && (
                <a
                  href={p.production_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-emerald-600 hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> {p.production_url}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
