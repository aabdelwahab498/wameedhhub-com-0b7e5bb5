import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Receipt, CheckCircle2, XCircle, Eye, ExternalLink,
  Image as ImageIcon, Clock,
} from "lucide-react";
import { Database } from "@/integrations/supabase/types";
import { Link } from "react-router-dom";

export type ProofRow = {
  id: string;
  project_id: string | null;
  client_email: string;
  client_name: string | null;
  proof_type: Database["public"]["Enums"]["proof_type"];
  payment_method: Database["public"]["Enums"]["proof_payment_method"];
  payment_method_other: string | null;
  amount_cents: number;
  currency: string;
  reference_number: string | null;
  paid_at: string | null;
  screenshot_url: string;
  notes: string | null;
  status: Database["public"]["Enums"]["proof_review_status"];
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  projects?: { title: string } | null;
};

const METHOD_LABELS: Record<string, { en: string; ar: string }> = {
  instapay: { en: "InstaPay", ar: "إنستا باي" },
  vodafone_cash: { en: "Vodafone Cash", ar: "فودافون كاش" },
  fawry: { en: "Fawry", ar: "فوري" },
  bank_transfer: { en: "Bank Transfer", ar: "تحويل بنكي" },
  wise: { en: "Wise", ar: "Wise" },
  paypal: { en: "PayPal", ar: "PayPal" },
  payoneer: { en: "Payoneer", ar: "Payoneer" },
  other: { en: "Other", ar: "أخرى" },
};

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  approved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  rejected: "bg-red-500/15 text-red-700 dark:text-red-300",
};

interface Props {
  /** Filter by proof type — usually "deposit" or "final" */
  proofType: "deposit" | "final";
  /** Optional: limit to a list of project ids (the projects shown in the active stage) */
  projectIds?: string[];
}

export function PaymentProofsReview({ proofType, projectIds }: Props) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [proofs, setProofs] = useState<ProofRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"pending" | "all" | "approved" | "rejected">("pending");
  const [active, setActive] = useState<ProofRow | null>(null);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    let query = supabase
      .from("payment_proofs")
      .select("*, projects(title)")
      .eq("proof_type", proofType)
      .order("created_at", { ascending: false });
    if (projectIds && projectIds.length > 0) {
      query = query.in("project_id", projectIds);
    }
    const { data } = await query;
    setProofs((data as ProofRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proofType, JSON.stringify(projectIds ?? [])]);

  const filtered = useMemo(
    () => filter === "all" ? proofs : proofs.filter((p) => p.status === filter),
    [proofs, filter],
  );

  const stats = useMemo(() => ({
    pending: proofs.filter((p) => p.status === "pending").length,
    approved: proofs.filter((p) => p.status === "approved").length,
    rejected: proofs.filter((p) => p.status === "rejected").length,
  }), [proofs]);

  const getSignedUrl = async (path: string) => {
    if (imageUrls[path]) return imageUrls[path];
    const { data, error } = await supabase.storage
      .from("payment-proofs")
      .createSignedUrl(path, 60 * 60);
    if (error || !data) return null;
    setImageUrls((prev) => ({ ...prev, [path]: data.signedUrl }));
    return data.signedUrl;
  };

  const openProof = async (p: ProofRow) => {
    setActive(p);
    await getSignedUrl(p.screenshot_url);
  };

  const approve = async (id: string) => {
    setActionLoading(true);
    const { error } = await supabase
      .from("payment_proofs")
      .update({
        status: "approved",
        reviewed_at: new Date().toISOString(),
        rejection_reason: null,
      })
      .eq("id", id);
    setActionLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(ar ? "تمت الموافقة على الإثبات" : "Proof approved");
    setActive(null);
    load();
  };

  const reject = async () => {
    if (!active) return;
    if (!rejectReason.trim()) {
      toast.error(ar ? "اكتب سبب الرفض" : "Enter a rejection reason");
      return;
    }
    setActionLoading(true);
    const { error } = await supabase
      .from("payment_proofs")
      .update({
        status: "rejected",
        reviewed_at: new Date().toISOString(),
        rejection_reason: rejectReason.trim(),
      })
      .eq("id", active.id);
    setActionLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(ar ? "تم رفض الإثبات" : "Proof rejected");
    setRejectOpen(false);
    setRejectReason("");
    setActive(null);
    load();
  };

  const title = proofType === "deposit"
    ? (ar ? "إثباتات الدفعة المقدمة" : "Deposit payment proofs")
    : (ar ? "إثباتات الدفعة النهائية" : "Final payment proofs");

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-amber-500/15 text-amber-600 shrink-0">
            <Receipt className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold flex items-center gap-2 flex-wrap">
              <span>{title}</span>
              {stats.pending > 0 && (
                <Badge variant="destructive" className="h-5 text-[10px]">
                  {stats.pending} {ar ? "بانتظار المراجعة" : "pending"}
                </Badge>
              )}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {ar
                ? "راجع السكرين شوت من إيصال التحويل الذي رفعه العميل"
                : "Review the transfer screenshots submitted by clients"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <CheckCircle2 className="h-3 w-3 text-emerald-500" /> {stats.approved}
            <XCircle className="h-3 w-3 text-red-500 ms-2" /> {stats.rejected}
          </span>
          <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
            <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">{ar ? "بانتظار المراجعة" : "Pending"}</SelectItem>
              <SelectItem value="approved">{ar ? "موافق عليه" : "Approved"}</SelectItem>
              <SelectItem value="rejected">{ar ? "مرفوض" : "Rejected"}</SelectItem>
              <SelectItem value="all">{ar ? "الكل" : "All"}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          {ar ? "جارٍ التحميل..." : "Loading..."}
        </p>
      ) : filtered.length === 0 ? (
        <div className="py-8 text-center">
          <Receipt className="h-10 w-10 mx-auto mb-2 text-muted-foreground opacity-60" />
          <p className="text-sm text-muted-foreground">
            {filter === "pending"
              ? (ar ? "لا توجد إثباتات بانتظار المراجعة" : "No proofs awaiting review")
              : (ar ? "لا توجد إثباتات" : "No proofs found")}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {filtered.map((p) => (
            <li
              key={p.id}
              className="rounded-xl border border-border p-3 hover:border-primary/40 transition-colors cursor-pointer"
              onClick={() => openProof(p)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm truncate">
                      {p.client_name || p.client_email}
                    </span>
                    <Badge className={`${STATUS_STYLES[p.status]} h-5 text-[10px]`}>
                      {p.status === "pending" ? (ar ? "بانتظار المراجعة" : "Pending")
                        : p.status === "approved" ? (ar ? "موافق عليه" : "Approved")
                          : (ar ? "مرفوض" : "Rejected")}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-semibold text-foreground/80">
                      {(p.amount_cents / 100).toLocaleString()} {p.currency}
                    </span>
                    <span>•</span>
                    <span>{METHOD_LABELS[p.payment_method]?.[ar ? "ar" : "en"] || p.payment_method}</span>
                    {p.projects && (
                      <>
                        <span>•</span>
                        <Link
                          to={`/admin/projects/${p.project_id}`}
                          className="text-primary hover:underline truncate max-w-[160px]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {p.projects.title}
                        </Link>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1.5 text-[11px] text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{new Date(p.created_at).toLocaleString(ar ? "ar-EG" : undefined)}</span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => { e.stopPropagation(); openProof(p); }}
                >
                  <Eye className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Detail dialog */}
      <Dialog open={!!active} onOpenChange={(v) => !v && setActive(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{ar ? "تفاصيل إثبات الدفع" : "Payment proof details"}</DialogTitle>
            <DialogDescription>
              {active?.client_name || active?.client_email} •{" "}
              {active && (active.amount_cents / 100).toLocaleString()} {active?.currency}
            </DialogDescription>
          </DialogHeader>

          {active && (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {ar ? "السكرين شوت" : "Screenshot"}
                </div>
                <div className="rounded-xl border border-border bg-muted/30 overflow-hidden grid place-items-center min-h-[300px]">
                  {imageUrls[active.screenshot_url] ? (
                    <a href={imageUrls[active.screenshot_url]} target="_blank" rel="noreferrer">
                      <img
                        src={imageUrls[active.screenshot_url]}
                        alt="proof"
                        className="max-h-[500px] w-auto object-contain hover:opacity-90 transition-opacity"
                      />
                    </a>
                  ) : (
                    <ImageIcon className="h-12 w-12 text-muted-foreground" />
                  )}
                </div>
                {imageUrls[active.screenshot_url] && (
                  <a
                    href={imageUrls[active.screenshot_url]}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" /> {ar ? "فتح في تبويب جديد" : "Open in new tab"}
                  </a>
                )}
              </div>

              <div className="space-y-3 text-sm">
                <Detail label={ar ? "العميل" : "Client"} value={active.client_name || active.client_email} />
                <Detail label={ar ? "البريد الإلكتروني" : "Email"} value={active.client_email} />
                <Detail
                  label={ar ? "طريقة الدفع" : "Payment method"}
                  value={
                    (METHOD_LABELS[active.payment_method]?.[ar ? "ar" : "en"] || active.payment_method) +
                    (active.payment_method_other ? ` (${active.payment_method_other})` : "")
                  }
                />
                <Detail
                  label={ar ? "المبلغ" : "Amount"}
                  value={`${(active.amount_cents / 100).toLocaleString()} ${active.currency}`}
                />
                <Detail label={ar ? "رقم العملية" : "Reference"} value={active.reference_number || "—"} />
                <Detail
                  label={ar ? "تاريخ التحويل" : "Date of transfer"}
                  value={active.paid_at ? new Date(active.paid_at).toLocaleDateString(ar ? "ar-EG" : undefined) : "—"}
                />
                {active.projects && active.project_id && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      {ar ? "المشروع" : "Project"}
                    </div>
                    <Link to={`/admin/projects/${active.project_id}`} className="text-primary hover:underline mt-0.5 inline-block">
                      {active.projects.title}
                    </Link>
                  </div>
                )}
                {active.notes && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      {ar ? "ملاحظات" : "Notes"}
                    </div>
                    <p className="text-sm bg-muted/30 rounded-lg p-3">{active.notes}</p>
                  </div>
                )}
                {active.status === "rejected" && active.rejection_reason && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-red-600 mb-1">
                      {ar ? "سبب الرفض" : "Rejection reason"}
                    </div>
                    <p className="text-sm bg-red-500/10 rounded-lg p-3">{active.rejection_reason}</p>
                  </div>
                )}
                <div>
                  <Badge className={STATUS_STYLES[active.status]}>
                    {active.status === "pending" ? (ar ? "بانتظار المراجعة" : "Pending")
                      : active.status === "approved" ? (ar ? "موافق عليه" : "Approved")
                        : (ar ? "مرفوض" : "Rejected")}
                  </Badge>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            {active?.status === "pending" ? (
              <>
                <Button variant="outline" onClick={() => setRejectOpen(true)} disabled={actionLoading}>
                  <XCircle className="h-4 w-4" /> {ar ? "رفض" : "Reject"}
                </Button>
                <Button onClick={() => active && approve(active.id)} disabled={actionLoading}>
                  <CheckCircle2 className="h-4 w-4" /> {ar ? "موافقة" : "Approve"}
                </Button>
              </>
            ) : (
              <Button variant="outline" onClick={() => setActive(null)}>
                {ar ? "إغلاق" : "Close"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject reason dialog */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{ar ? "سبب الرفض" : "Rejection reason"}</DialogTitle>
            <DialogDescription>
              {ar ? "اكتب سبب الرفض ليظهر للعميل" : "Enter the reason — it will be shown to the client"}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={4}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder={ar ? "مثال: المبلغ غير مطابق، الصورة غير واضحة..." : "e.g. Amount mismatch, image unclear..."}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)} disabled={actionLoading}>
              {ar ? "إلغاء" : "Cancel"}
            </Button>
            <Button variant="destructive" onClick={reject} disabled={actionLoading}>
              {ar ? "تأكيد الرفض" : "Confirm rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5">{value}</div>
    </div>
  );
}
