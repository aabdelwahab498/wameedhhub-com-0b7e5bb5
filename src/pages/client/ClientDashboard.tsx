import { useEffect, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Database } from "@/integrations/supabase/types";
import { PaymentProofDialog } from "@/components/payments/PaymentProofDialog";
import { PreviewReviewCard } from "@/components/client/PreviewReviewCard";
import { ClientNotifications } from "@/components/client/ClientNotifications";
import {
  CheckCircle2,
  Circle,
  FileEdit,
  CreditCard,
  Hammer,
  Eye,
  Wallet,
  PackageCheck,
  Briefcase,
  Receipt,
  Clock,
  XCircle,
  Upload,
  Sparkles,
  ShoppingBag,
  FileText,
} from "lucide-react";
import { Link } from "react-router-dom";

type ProjectStatus = Database["public"]["Enums"]["project_status"];

interface ClientProject {
  id: string;
  title: string;
  status: ProjectStatus;
  deadline: string | null;
  total_amount_cents: number;
  deposit_paid: boolean;
  final_paid: boolean;
  created_at: string;
  delivered_at: string | null;
  preview_url: string | null;
  preview_approved_at: string | null;
  final_rating: number | null;
  final_review_text: string | null;
  production_released_at: string | null;
  production_url: string | null;
  delivery_confirmed_at: string | null;
  delivery_notes: string | null;
}

const JOURNEY: { status: ProjectStatus; icon: typeof Circle }[] = [
  { status: "awaiting_deposit", icon: CreditCard },
  { status: "pending_assignment", icon: FileEdit },
  { status: "in_progress", icon: Hammer },
  { status: "in_review", icon: Eye },
  { status: "awaiting_final_payment", icon: Wallet },
  { status: "delivered", icon: PackageCheck },
];

const STATUS_VARIANTS: Record<ProjectStatus, string> = {
  awaiting_deposit: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  pending_assignment: "bg-blue-500/15 text-blue-600 border-blue-500/30",
  in_progress: "bg-violet-500/15 text-violet-600 border-violet-500/30",
  in_review: "bg-teal-500/15 text-teal-600 border-teal-500/30",
  awaiting_final_payment: "bg-orange-500/15 text-orange-600 border-orange-500/30",
  delivered: "bg-green-500/15 text-green-600 border-green-500/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

type ProofRow = {
  id: string;
  project_id: string | null;
  proof_type: Database["public"]["Enums"]["proof_type"];
  payment_method: Database["public"]["Enums"]["proof_payment_method"];
  amount_cents: number;
  currency: string;
  status: Database["public"]["Enums"]["proof_review_status"];
  rejection_reason: string | null;
  created_at: string;
};

const PROOF_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  approved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  rejected: "bg-red-500/15 text-red-700 dark:text-red-300",
};

const PROOF_STATUS_ICONS: Record<string, typeof Clock> = {
  pending: Clock,
  approved: CheckCircle2,
  rejected: XCircle,
};

interface SubOrderRow {
  id: string;
  status: Database["public"]["Enums"]["subscription_order_status"];
  billing: string;
  total_amount_cents: number;
  currency: string;
  created_at: string;
  activated_at: string | null;
  current_period_end: string | null;
  next_renewal_at: string | null;
  auto_renew: boolean | null;
  coupon_code: string | null;
  plan: { name_en: string; name_ar: string } | null;
  market: { name_en: string; name_ar: string } | null;
}

interface ClientInvoice {
  id: string;
  invoice_number: string;
  total_cents: number;
  currency: string;
  status: string;
  issued_at: string;
  pdf_url: string | null;
  plan_name: string | null;
}

const SUB_STATUS_STYLES: Record<string, string> = {
  pending_payment: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  awaiting_review: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  cancelled: "bg-red-500/15 text-red-700 dark:text-red-300",
  expired: "bg-muted text-muted-foreground",
};

export default function ClientDashboard() {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [proofs, setProofs] = useState<ProofRow[]>([]);
  const [subOrders, setSubOrders] = useState<SubOrderRow[]>([]);
  const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [proofDialog, setProofDialog] = useState<{
    open: boolean;
    projectId: string | null;
    proofType: "deposit" | "final";
    amountCents: number;
  }>({ open: false, projectId: null, proofType: "deposit", amountCents: 0 });
  const [me, setMe] = useState<{ email: string; name: string | null } | null>(null);

  const load = async () => {
    const { data: sess } = await supabase.auth.getSession();
    if (sess.session) {
      setMe({
        email: sess.session.user.email ?? "",
        name: (sess.session.user.user_metadata?.full_name as string) ?? null,
      });
    }
    const [projRes, proofRes, subRes, invRes] = await Promise.all([
      supabase
        .from("projects")
        .select("id, title, status, deadline, total_amount_cents, deposit_paid, final_paid, created_at, delivered_at, preview_url, preview_approved_at, final_rating, final_review_text, production_released_at, production_url, delivery_confirmed_at, delivery_notes")
        .order("created_at", { ascending: false }),
      supabase
        .from("payment_proofs")
        .select("id, project_id, proof_type, payment_method, amount_cents, currency, status, rejection_reason, created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("subscription_orders")
        .select("id, status, billing, total_amount_cents, currency, created_at, activated_at, current_period_end, next_renewal_at, auto_renew, coupon_code, plan:pricing_plans(name_en, name_ar), market:pricing_markets(name_en, name_ar)")
        .order("created_at", { ascending: false }),
      supabase
        .from("invoices")
        .select("id, invoice_number, total_cents, currency, status, issued_at, pdf_url, plan_name")
        .order("issued_at", { ascending: false }),
    ]);
    setProjects((projRes.data as ClientProject[]) ?? []);
    setProofs((proofRes.data as ProofRow[]) ?? []);
    setSubOrders((subRes.data as unknown as SubOrderRow[]) ?? []);
    setInvoices((invRes.data as ClientInvoice[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openProofDialog = (projectId: string, proofType: "deposit" | "final", amountCents: number) => {
    setProofDialog({ open: true, projectId, proofType, amountCents });
  };

  const proofsForProject = (pid: string) =>
    proofs.filter((p) => p.project_id === pid).slice(0, 3);

  const renderSubscriptions = () => {
    if (subOrders.length === 0) return null;
    const fmt = (cents: number, currency: string) =>
      currency === "USD"
        ? `$${(cents / 100).toLocaleString()}`
        : `${(cents / 100).toLocaleString()} ${currency}`;
    const labelStatus = (s: string) =>
      ar
        ? ({
            pending_payment: "بانتظار الدفع",
            awaiting_review: "بانتظار المراجعة",
            active: "مفعّل",
            cancelled: "ملغي",
            expired: "منتهي",
          } as Record<string, string>)[s] || s
        : s.replace("_", " ");
    return (
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h3 className="font-bold text-lg">{ar ? "اشتراكاتي" : "My subscriptions"}</h3>
          </div>
          <Link to="/#pricing">
            <Button variant="outline" size="sm">
              <ShoppingBag className="h-4 w-4" />
              {ar ? "تصفح الباقات" : "Browse plans"}
            </Button>
          </Link>
        </div>
        <div className="space-y-2">
          {subOrders.map((o) => (
            <div key={o.id} className="flex items-center justify-between gap-3 flex-wrap rounded-lg bg-muted/30 p-3">
              <div className="min-w-0">
                <div className="font-semibold text-sm">
                  {o.plan ? (ar ? o.plan.name_ar : o.plan.name_en) : "—"}
                  <span className="text-muted-foreground font-normal text-xs">
                    {" "}• {o.market ? (ar ? o.market.name_ar : o.market.name_en) : ""}
                    {" "}• {o.billing === "yearly" ? (ar ? "سنوي" : "Yearly") : (ar ? "شهري" : "Monthly")}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
                  <span>{new Date(o.created_at).toLocaleDateString(ar ? "ar-EG" : undefined)}</span>
                  {o.activated_at && (
                    <span>• {ar ? "مفعّل من" : "Active since"} {new Date(o.activated_at).toLocaleDateString(ar ? "ar-EG" : undefined)}</span>
                  )}
                  {o.current_period_end && (
                    <span className="text-foreground/80">
                      • {ar ? "التجديد التالي" : "Next renewal"}: {new Date(o.current_period_end).toLocaleDateString(ar ? "ar-EG" : undefined)}
                      {o.auto_renew === false && ` (${ar ? "بدون تجديد تلقائي" : "no auto-renew"})`}
                    </span>
                  )}
                  {o.coupon_code && (
                    <Badge variant="outline" className="font-mono text-[10px] h-5 px-1.5">{o.coupon_code}</Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-sm">{fmt(o.total_amount_cents, o.currency)}</span>
                <Badge className={`${SUB_STATUS_STYLES[o.status]} text-xs`}>{labelStatus(o.status)}</Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderInvoices = () => {
    if (invoices.length === 0) return null;
    const fmt = (cents: number, currency: string) =>
      currency === "USD"
        ? `$${(cents / 100).toLocaleString()}`
        : `${(cents / 100).toLocaleString()} ${currency}`;
    return (
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <FileText className="h-5 w-5 text-primary" />
          <h3 className="font-bold text-lg">{ar ? "فواتيري" : "My invoices"}</h3>
        </div>
        <div className="space-y-2">
          {invoices.map((inv) => (
            <div key={inv.id} className="flex items-center justify-between gap-3 flex-wrap rounded-lg bg-muted/30 p-3">
              <div className="min-w-0">
                <div className="font-mono font-bold text-sm">{inv.invoice_number}</div>
                <div className="text-xs text-muted-foreground">
                  {inv.plan_name && <>{inv.plan_name} • </>}
                  {new Date(inv.issued_at).toLocaleDateString(ar ? "ar-EG" : undefined)}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-sm">{fmt(inv.total_cents, inv.currency)}</span>
                <Badge variant={inv.status === "paid" ? "default" : "outline"} className="text-xs">
                  {inv.status}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={async () => {
                    try {
                      const { data, error } = await supabase.functions.invoke("generate-invoice", {
                        body: { invoice_id: inv.id },
                      });
                      if (error) throw error;
                      const url = (data as any)?.download_url;
                      if (url) window.open(url, "_blank");
                    } catch (e) {
                      console.error(e);
                    }
                  }}
                >
                  PDF
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <AppShell variant="client" title={t("client.dashboard.title")} description={t("client.dashboard.subtitle")}>
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">{t("common.loading")}</div>
      ) : projects.length === 0 && subOrders.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border max-w-xl mx-auto px-6">
          <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <h2 className="font-bold text-lg mb-2">
            {ar ? "لا توجد مشاريع مرتبطة بحسابك" : "No projects linked to your account"}
          </h2>
          <p className="text-sm text-muted-foreground mb-2">
            {ar
              ? "الوصول لمنصة العملاء بالدعوة فقط. سيقوم الفريق بربط بريدك الإلكتروني بمشروعك بعد بدء التعاون."
              : "Access to the client area is invite-only. Our team will link your email to your project once we start working together."}
          </p>
          <p className="text-xs text-muted-foreground mb-5 break-all">
            {ar ? "بريدك الحالي: " : "Your current email: "}<span className="font-mono">{me?.email}</span>
          </p>
          <a href="/#contact">
            <Button>{t("client.startProject")}</Button>
          </a>
        </div>
      ) : (
        <div className="space-y-6">
          <ClientNotifications />
          {renderSubscriptions()}
          {renderInvoices()}
          {projects.map((p) => {
            const currentIdx = JOURNEY.findIndex((j) => j.status === p.status);
            const projectProofs = proofsForProject(p.id);
            return (
              <div key={p.id} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3 flex-wrap mb-5">
                  <div>
                    <h3 className="font-bold text-lg">{p.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      {t("client.created")}: {new Date(p.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="outline" className={STATUS_VARIANTS[p.status]}>
                    {t(`admin.projects.status.${p.status}`)}
                  </Badge>
                </div>

                {/* Journey visualization */}
                <div className="overflow-x-auto pb-2 mb-5">
                  <div className="flex items-center gap-1 min-w-max">
                    {JOURNEY.map((step, idx) => {
                      const completed = idx < currentIdx || p.status === "delivered";
                      const active = idx === currentIdx;
                      return (
                        <div key={step.status} className="flex items-center">
                          <div className="flex flex-col items-center gap-1.5 px-2">
                            <div
                              className={`grid h-10 w-10 place-items-center rounded-full ring-2 ring-background ${
                                completed
                                  ? "bg-green-500/20 text-green-600"
                                  : active
                                  ? "bg-primary/20 text-primary animate-pulse"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {completed ? <CheckCircle2 className="h-5 w-5" /> : <step.icon className="h-4 w-4" />}
                            </div>
                            <span className={`text-[10px] font-semibold text-center max-w-[70px] ${active ? "text-primary" : ""}`}>
                              {t(`admin.projects.status.${step.status}`)}
                            </span>
                          </div>
                          {idx < JOURNEY.length - 1 && (
                            <div
                              className={`h-0.5 w-6 ${idx < currentIdx ? "bg-green-500" : "bg-border"}`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Payments + deadline */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
                  <div className="rounded-lg bg-muted/40 p-3">
                    <div className="text-xs text-muted-foreground mb-1">{t("admin.projects.deposit")}</div>
                    <div className={`font-bold ${p.deposit_paid ? "text-green-600" : "text-amber-600"}`}>
                      {p.deposit_paid ? t("common.paid") : t("common.pending")}
                    </div>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-3">
                    <div className="text-xs text-muted-foreground mb-1">{t("admin.projects.final")}</div>
                    <div className={`font-bold ${p.final_paid ? "text-green-600" : "text-amber-600"}`}>
                      {p.final_paid ? t("common.paid") : t("common.pending")}
                    </div>
                  </div>
                  {p.deadline && (
                    <div className="rounded-lg bg-muted/40 p-3">
                      <div className="text-xs text-muted-foreground mb-1">{t("client.deadline")}</div>
                      <div className="font-bold">{p.deadline}</div>
                    </div>
                  )}
                </div>

                {/* Proof history for this project */}
                {projectProofs.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-border">
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-2">
                      <Receipt className="h-3.5 w-3.5" />
                      {ar ? "إثباتات الدفع المرسلة" : "Submitted payment proofs"}
                    </div>
                    <div className="space-y-2">
                      {projectProofs.map((pr) => {
                        const Icon = PROOF_STATUS_ICONS[pr.status];
                        return (
                          <div key={pr.id} className="flex items-start gap-2 text-xs rounded-lg bg-muted/30 p-2.5">
                            <Icon className="h-4 w-4 mt-0.5 shrink-0 text-muted-foreground" />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="font-semibold">
                                  {pr.proof_type === "deposit" ? (ar ? "مقدم" : "Deposit") : (ar ? "نهائي" : "Final")}
                                  {" • "}
                                  {(pr.amount_cents / 100).toLocaleString()} {pr.currency}
                                </span>
                                <Badge className={`${PROOF_STATUS_STYLES[pr.status]} text-[10px]`}>
                                  {pr.status === "pending" ? (ar ? "بانتظار المراجعة" : "Pending")
                                    : pr.status === "approved" ? (ar ? "موافق عليه" : "Approved")
                                      : (ar ? "مرفوض" : "Rejected")}
                                </Badge>
                              </div>
                              <div className="text-muted-foreground mt-0.5">
                                {new Date(pr.created_at).toLocaleString(ar ? "ar-EG" : undefined)}
                              </div>
                              {pr.status === "rejected" && pr.rejection_reason && (
                                <div className="mt-1 text-red-600 dark:text-red-400">
                                  {ar ? "سبب الرفض: " : "Reason: "}{pr.rejection_reason}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* CTAs */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {(p.status === "delivered" || p.delivered_at) && (
                    <Link to={`/client/handover/${p.id}`}>
                      <Button variant="default" className="bg-gradient-to-r from-primary to-primary/80">
                        <PackageCheck className="h-4 w-4" />
                        {ar ? "افتح حزمة التسليم" : "Open handover"}
                      </Button>
                    </Link>
                  )}
                  {!p.deposit_paid && (
                    <Button
                      onClick={() => openProofDialog(p.id, "deposit", Math.round(p.total_amount_cents * 0.5))}
                      variant={p.status === "awaiting_deposit" ? "default" : "outline"}
                    >
                      <Upload className="h-4 w-4" />
                      {ar ? "رفع إثبات الدفعة المقدمة" : "Upload deposit proof"}
                    </Button>
                  )}
                  {p.deposit_paid && !p.final_paid && (
                    <Button
                      onClick={() => openProofDialog(p.id, "final", p.total_amount_cents - Math.round(p.total_amount_cents * 0.5))}
                      variant={p.status === "awaiting_final_payment" ? "default" : "outline"}
                    >
                      <Upload className="h-4 w-4" />
                      {ar ? "رفع إثبات الدفعة النهائية" : "Upload final payment proof"}
                    </Button>
                  )}
                </div>

                {me && (() => {
                  const finalAmountCents = p.total_amount_cents - Math.round(p.total_amount_cents * 0.5);
                  const hasPendingFinalProof = proofs.some(
                    (pr) => pr.project_id === p.id && pr.proof_type === "final" && pr.status === "pending",
                  );
                  return (
                    <PreviewReviewCard
                      projectId={p.id}
                      projectStatus={p.status}
                      previewUrl={p.preview_url}
                      previewApprovedAt={p.preview_approved_at}
                      finalPaid={p.final_paid}
                      finalRating={p.final_rating}
                      finalReviewText={p.final_review_text}
                      productionReleasedAt={p.production_released_at}
                      productionUrl={p.production_url}
                      deliveryConfirmedAt={p.delivery_confirmed_at}
                      deliveryNotes={p.delivery_notes}
                      clientEmail={me.email}
                      projectTitle={p.title}
                      finalAmountCents={finalAmountCents}
                      hasPendingFinalProof={hasPendingFinalProof}
                      onChanged={load}
                      onUploadFinalProof={() => openProofDialog(p.id, "final", finalAmountCents)}
                    />
                  );
                })()}
              </div>
            );
          })}
        </div>
      )}

      {me && (
        <PaymentProofDialog
          open={proofDialog.open}
          onOpenChange={(v) => setProofDialog((s) => ({ ...s, open: v }))}
          projectId={proofDialog.projectId}
          proofType={proofDialog.proofType}
          defaultAmountCents={proofDialog.amountCents}
          clientEmail={me.email}
          clientName={me.name}
          onSuccess={load}
        />
      )}
    </AppShell>
  );
}
