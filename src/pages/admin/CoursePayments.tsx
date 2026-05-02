import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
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
  Image as ImageIcon, Clock, GraduationCap, Mail, Phone, BookOpen,
} from "lucide-react";
import { Database } from "@/integrations/supabase/types";

type ProofRow = {
  id: string;
  course_enrollment_id: string | null;
  client_email: string;
  client_name: string | null;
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
  course_enrollments: {
    id: string;
    student_name: string;
    student_email: string;
    student_phone: string | null;
    status: Database["public"]["Enums"]["enrollment_status"];
    courses: {
      id: string;
      title_en: string;
      title_ar: string;
      cover_image_url: string | null;
      price_cents: number;
      currency: string;
    } | null;
  } | null;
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

export default function AdminCoursePayments() {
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
    const { data, error } = await supabase
      .from("payment_proofs")
      .select(`
        id, course_enrollment_id, client_email, client_name,
        payment_method, payment_method_other, amount_cents, currency,
        reference_number, paid_at, screenshot_url, notes, status,
        rejection_reason, reviewed_at, created_at,
        course_enrollments:course_enrollment_id (
          id, student_name, student_email, student_phone, status,
          courses:course_id (
            id, title_en, title_ar, cover_image_url, price_cents, currency
          )
        )
      `)
      .eq("proof_type", "course_enrollment")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(error.message);
    }
    setProofs((data as unknown as ProofRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // Realtime updates so admin sees new proofs instantly
    const channel = supabase
      .channel("course-payment-proofs")
      .on("postgres_changes", { event: "*", schema: "public", table: "payment_proofs" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const filtered = useMemo(
    () => filter === "all" ? proofs : proofs.filter((p) => p.status === filter),
    [proofs, filter],
  );

  const stats = useMemo(() => ({
    pending: proofs.filter((p) => p.status === "pending").length,
    approved: proofs.filter((p) => p.status === "approved").length,
    rejected: proofs.filter((p) => p.status === "rejected").length,
    revenue: proofs
      .filter((p) => p.status === "approved")
      .reduce((sum, p) => sum + p.amount_cents, 0),
  }), [proofs]);

  const getSignedUrl = async (path: string) => {
    if (imageUrls[path]) return imageUrls[path];
    const { data } = await supabase.storage
      .from("payment-proofs")
      .createSignedUrl(path, 60 * 60);
    if (!data) return null;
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
    if (error) { toast.error(error.message); return; }
    toast.success(ar ? "تمت الموافقة وتفعيل الكورس للطالب" : "Approved — student enrolled");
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
    if (error) { toast.error(error.message); return; }
    toast.success(ar ? "تم رفض الإيصال" : "Proof rejected");
    setRejectOpen(false);
    setRejectReason("");
    setActive(null);
    load();
  };

  return (
    <AdminLayout
      title={ar ? "دفعات الكورسات" : "Course Payments"}
      description={ar
        ? "راجع إيصالات اشتراكات الطلاب في الكورسات. الموافقة تفعّل الاشتراك تلقائيًا."
        : "Review course enrollment payment receipts. Approving auto-activates the student's enrollment."}
    >
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard
          label={ar ? "بانتظار المراجعة" : "Pending"}
          value={stats.pending}
          icon={<Clock className="h-5 w-5" />}
          tone="bg-amber-500/15 text-amber-600"
        />
        <StatCard
          label={ar ? "موافق عليه" : "Approved"}
          value={stats.approved}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="bg-emerald-500/15 text-emerald-600"
        />
        <StatCard
          label={ar ? "مرفوض" : "Rejected"}
          value={stats.rejected}
          icon={<XCircle className="h-5 w-5" />}
          tone="bg-red-500/15 text-red-600"
        />
        <StatCard
          label={ar ? "إجمالي الإيرادات" : "Revenue"}
          value={`${(stats.revenue / 100).toLocaleString()}`}
          icon={<Receipt className="h-5 w-5" />}
          tone="bg-primary/15 text-primary"
        />
      </div>

      {/* Header + filter */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-primary shrink-0">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold flex items-center gap-2 flex-wrap">
                <span>{ar ? "إيصالات اشتراكات الكورسات" : "Course enrollment receipts"}</span>
                {stats.pending > 0 && (
                  <Badge variant="destructive" className="h-5 text-[10px]">
                    {stats.pending} {ar ? "بانتظار المراجعة" : "pending"}
                  </Badge>
                )}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {ar
                  ? "كل إيصال هنا يخص اشتراك طالب في كورس — منفصل عن دفعات الخدمات."
                  : "Each receipt here is a student enrolling in a course — separate from service deposits."}
              </p>
            </div>
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
            <SelectTrigger className="h-9 w-40 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">{ar ? "بانتظار المراجعة" : "Pending"}</SelectItem>
              <SelectItem value="approved">{ar ? "موافق عليه" : "Approved"}</SelectItem>
              <SelectItem value="rejected">{ar ? "مرفوض" : "Rejected"}</SelectItem>
              <SelectItem value="all">{ar ? "الكل" : "All"}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground py-12 text-center">
            {ar ? "جارٍ التحميل..." : "Loading..."}
          </p>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <Receipt className="h-12 w-12 mx-auto mb-2 text-muted-foreground opacity-60" />
            <p className="text-sm text-muted-foreground">
              {filter === "pending"
                ? (ar ? "لا توجد إيصالات بانتظار المراجعة" : "No receipts awaiting review")
                : (ar ? "لا توجد إيصالات" : "No receipts found")}
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {filtered.map((p) => {
              const course = p.course_enrollments?.courses;
              return (
                <li
                  key={p.id}
                  className="rounded-xl border border-border p-3 hover:border-primary/40 transition-colors cursor-pointer"
                  onClick={() => openProof(p)}
                >
                  <div className="flex items-start gap-3">
                    {course?.cover_image_url ? (
                      <img src={course.cover_image_url} alt="" className="h-14 w-14 rounded-lg object-cover shrink-0" />
                    ) : (
                      <div className="h-14 w-14 rounded-lg bg-muted grid place-items-center shrink-0">
                        <BookOpen className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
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
                      <div className="text-xs text-muted-foreground mt-0.5 truncate">
                        {course ? (ar ? course.title_ar : course.title_en) : (ar ? "كورس محذوف" : "Deleted course")}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-foreground/80">
                          {(p.amount_cents / 100).toLocaleString()} {p.currency}
                        </span>
                        <span>•</span>
                        <span>{METHOD_LABELS[p.payment_method]?.[ar ? "ar" : "en"] || p.payment_method}</span>
                        <span>•</span>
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
              );
            })}
          </ul>
        )}
      </div>

      {/* Detail dialog */}
      <Dialog open={!!active} onOpenChange={(v) => !v && setActive(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{ar ? "تفاصيل إيصال الاشتراك" : "Enrollment receipt details"}</DialogTitle>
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
                {active.course_enrollments?.courses && (
                  <div className="rounded-xl bg-muted/30 p-3 flex items-center gap-3">
                    {active.course_enrollments.courses.cover_image_url ? (
                      <img src={active.course_enrollments.courses.cover_image_url} alt="" className="h-12 w-12 rounded-lg object-cover" />
                    ) : (
                      <div className="h-12 w-12 rounded-lg bg-secondary grid place-items-center">
                        <BookOpen className="h-5 w-5 text-primary" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs text-muted-foreground">{ar ? "الكورس" : "Course"}</div>
                      <div className="font-bold truncate">
                        {ar ? active.course_enrollments.courses.title_ar : active.course_enrollments.courses.title_en}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {ar ? "السعر:" : "Price:"} {(active.course_enrollments.courses.price_cents / 100).toLocaleString()} {active.course_enrollments.courses.currency}
                      </div>
                    </div>
                  </div>
                )}

                <Detail label={ar ? "الطالب" : "Student"} value={active.client_name || active.client_email} icon={<GraduationCap className="h-3 w-3" />} />
                <Detail label={ar ? "الإيميل" : "Email"} value={active.client_email} icon={<Mail className="h-3 w-3" />} />
                {active.course_enrollments?.student_phone && (
                  <Detail label={ar ? "تليفون" : "Phone"} value={active.course_enrollments.student_phone} icon={<Phone className="h-3 w-3" />} />
                )}
                <Detail
                  label={ar ? "طريقة الدفع" : "Payment method"}
                  value={
                    (METHOD_LABELS[active.payment_method]?.[ar ? "ar" : "en"] || active.payment_method) +
                    (active.payment_method_other ? ` (${active.payment_method_other})` : "")
                  }
                />
                <Detail
                  label={ar ? "المبلغ المدفوع" : "Amount paid"}
                  value={`${(active.amount_cents / 100).toLocaleString()} ${active.currency}`}
                />
                <Detail label={ar ? "رقم العملية" : "Reference"} value={active.reference_number || "—"} />
                <Detail
                  label={ar ? "تاريخ التحويل" : "Date of transfer"}
                  value={active.paid_at ? new Date(active.paid_at).toLocaleDateString(ar ? "ar-EG" : undefined) : "—"}
                />
                {active.notes && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      {ar ? "ملاحظات الطالب" : "Student notes"}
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
                  <CheckCircle2 className="h-4 w-4" /> {ar ? "موافقة وتفعيل الكورس" : "Approve & enroll"}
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
              {ar ? "اكتب سبب الرفض ليظهر للطالب" : "Enter the reason — it will be shown to the student"}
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
              <XCircle className="h-4 w-4" /> {ar ? "تأكيد الرفض" : "Confirm rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

function StatCard({ label, value, icon, tone }: { label: string; value: number | string; icon: React.ReactNode; tone: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3">
      <div className={`grid h-10 w-10 place-items-center rounded-lg ${tone}`}>{icon}</div>
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-xl font-bold truncate">{value}</div>
      </div>
    </div>
  );
}

function Detail({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
        {icon}{label}
      </div>
      <div className="text-sm mt-0.5">{value}</div>
    </div>
  );
}
