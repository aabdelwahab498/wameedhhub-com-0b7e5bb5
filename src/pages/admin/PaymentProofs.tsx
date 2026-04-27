import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Receipt, CheckCircle2, XCircle, Clock, Eye, ExternalLink, Image as ImageIcon } from "lucide-react";
import { Database } from "@/integrations/supabase/types";
import { Link } from "react-router-dom";

type ProofRow = {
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

export default function AdminPaymentProofs() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [proofs, setProofs] = useState<ProofRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [active, setActive] = useState<ProofRow | null>(null);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("payment_proofs")
      .select("*, projects(title)")
      .order("created_at", { ascending: false });
    setProofs((data as ProofRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () => filter === "all" ? proofs : proofs.filter((p) => p.status === filter),
    [proofs, filter],
  );

  const stats = useMemo(() => ({
    pending: proofs.filter((p) => p.status === "pending").length,
    approved: proofs.filter((p) => p.status === "approved").length,
    rejected: proofs.filter((p) => p.status === "rejected").length,
    totalApproved: proofs.filter((p) => p.status === "approved").reduce((s, p) => s + p.amount_cents, 0),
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
    const { error } = await supabase
      .from("payment_proofs")
      .update({
        status: "approved",
        reviewed_at: new Date().toISOString(),
        rejection_reason: null,
      })
      .eq("id", id);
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
    const { error } = await supabase
      .from("payment_proofs")
      .update({
        status: "rejected",
        reviewed_at: new Date().toISOString(),
        rejection_reason: rejectReason.trim(),
      })
      .eq("id", active.id);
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

  return (
    <AdminLayout
      title={ar ? "إثباتات الدفع" : "Payment Proofs"}
      description={ar ? "راجع إثباتات التحويل المرسلة من العملاء" : "Review transfer screenshots submitted by clients"}
    >
      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <Stat icon={Clock} label={ar ? "بانتظار المراجعة" : "Pending"} value={stats.pending} accent="amber" />
        <Stat icon={CheckCircle2} label={ar ? "موافق عليه" : "Approved"} value={stats.approved} accent="green" />
        <Stat icon={XCircle} label={ar ? "مرفوض" : "Rejected"} value={stats.rejected} accent="red" />
        <Stat
          icon={Receipt}
          label={ar ? "إجمالي المعتمد" : "Total approved"}
          value={`${(stats.totalApproved / 100).toLocaleString()}`}
          accent="primary"
        />
      </div>

      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <div className="p-4 border-b border-border flex justify-between items-center flex-wrap gap-3">
          <h3 className="font-bold">{ar ? "كل الإثباتات" : "All proofs"}</h3>
          <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{ar ? "الكل" : "All"}</SelectItem>
              <SelectItem value="pending">{ar ? "بانتظار المراجعة" : "Pending"}</SelectItem>
              <SelectItem value="approved">{ar ? "موافق عليه" : "Approved"}</SelectItem>
              <SelectItem value="rejected">{ar ? "مرفوض" : "Rejected"}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{ar ? "العميل" : "Client"}</TableHead>
                <TableHead>{ar ? "المشروع" : "Project"}</TableHead>
                <TableHead>{ar ? "الطريقة" : "Method"}</TableHead>
                <TableHead>{ar ? "المبلغ" : "Amount"}</TableHead>
                <TableHead>{ar ? "النوع" : "Type"}</TableHead>
                <TableHead>{ar ? "الحالة" : "Status"}</TableHead>
                <TableHead>{ar ? "التاريخ" : "Date"}</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  {ar ? "جارٍ التحميل..." : "Loading..."}
                </TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                  <Receipt className="h-10 w-10 mx-auto mb-2 opacity-60" />
                  {ar ? "لا توجد إثباتات" : "No proofs found"}
                </TableCell></TableRow>
              ) : filtered.map((p) => (
                <TableRow key={p.id} className="cursor-pointer hover:bg-muted/40" onClick={() => openProof(p)}>
                  <TableCell>
                    <div className="font-medium">{p.client_name || p.client_email}</div>
                    {p.client_name && <div className="text-xs text-muted-foreground">{p.client_email}</div>}
                  </TableCell>
                  <TableCell>
                    {p.projects ? (
                      <Link
                        to={`/admin/projects/${p.project_id}`}
                        className="text-primary hover:underline text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {p.projects.title}
                      </Link>
                    ) : <span className="text-xs text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell>
                    <span className="text-sm">
                      {METHOD_LABELS[p.payment_method]?.[ar ? "ar" : "en"] || p.payment_method}
                    </span>
                    {p.payment_method_other && (
                      <div className="text-xs text-muted-foreground">{p.payment_method_other}</div>
                    )}
                  </TableCell>
                  <TableCell className="font-mono">
                    {(p.amount_cents / 100).toLocaleString()} {p.currency}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {p.proof_type === "deposit"
                        ? (ar ? "مقدم" : "Deposit")
                        : p.proof_type === "final"
                          ? (ar ? "نهائي" : "Final")
                          : (ar ? "أخرى" : "Other")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={STATUS_STYLES[p.status]}>
                      {p.status === "pending" ? (ar ? "بانتظار المراجعة" : "Pending")
                        : p.status === "approved" ? (ar ? "موافق عليه" : "Approved")
                          : (ar ? "مرفوض" : "Rejected")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(p.created_at).toLocaleString(ar ? "ar-EG" : undefined)}
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); openProof(p); }}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Detail dialog */}
      <Dialog open={!!active} onOpenChange={(v) => !v && setActive(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{ar ? "تفاصيل إثبات الدفع" : "Payment proof details"}</DialogTitle>
            <DialogDescription>
              {active?.client_name || active?.client_email} • {active && (active.amount_cents / 100).toLocaleString()} {active?.currency}
            </DialogDescription>
          </DialogHeader>

          {active && (
            <div className="grid gap-5 md:grid-cols-2">
              {/* Screenshot */}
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

              {/* Details */}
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
                <Detail
                  label={ar ? "النوع" : "Type"}
                  value={active.proof_type === "deposit" ? (ar ? "دفعة مقدمة" : "Deposit")
                    : active.proof_type === "final" ? (ar ? "دفعة نهائية" : "Final")
                      : (ar ? "أخرى" : "Other")}
                />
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
            {active?.status === "pending" && (
              <>
                <Button variant="outline" onClick={() => setRejectOpen(true)}>
                  <XCircle className="h-4 w-4" /> {ar ? "رفض" : "Reject"}
                </Button>
                <Button onClick={() => active && approve(active.id)}>
                  <CheckCircle2 className="h-4 w-4" /> {ar ? "موافقة" : "Approve"}
                </Button>
              </>
            )}
            {active?.status !== "pending" && (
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
            <Button variant="outline" onClick={() => setRejectOpen(false)}>
              {ar ? "إلغاء" : "Cancel"}
            </Button>
            <Button variant="destructive" onClick={reject}>
              {ar ? "تأكيد الرفض" : "Confirm rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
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

function Stat({
  icon: Icon, label, value, accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  accent: "amber" | "green" | "red" | "primary";
}) {
  const colors = {
    amber: "bg-amber-500/10 text-amber-600",
    green: "bg-emerald-500/10 text-emerald-600",
    red: "bg-red-500/10 text-red-600",
    primary: "bg-primary/10 text-primary",
  };
  return (
    <div className="rounded-2xl bg-card border border-border p-5 shadow-card">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
        <div className={`grid h-8 w-8 place-items-center rounded-lg ${colors[accent]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}
