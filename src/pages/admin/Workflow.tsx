import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import {
  Megaphone,
  FileEdit,
  CreditCard,
  ListChecks,
  Hammer,
  Eye,
  Wallet,
  PackageCheck,
  Star,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";

interface StageCounts {
  ads: number;
  newLeads: number;
  contacted: number;
  depositPending: number;
  depositPaid: number;
  inProgress: number;
  inReview: number;
  finalPending: number;
  delivered: number;
  reviews: number;
}

const initialCounts: StageCounts = {
  ads: 0,
  newLeads: 0,
  contacted: 0,
  depositPending: 0,
  depositPaid: 0,
  inProgress: 0,
  inReview: 0,
  finalPending: 0,
  delivered: 0,
  reviews: 0,
};

export default function AdminWorkflow() {
  const { t, lang } = useI18n();
  const [counts, setCounts] = useState<StageCounts>(initialCounts);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [leadsRes, paymentsRes] = await Promise.all([
        supabase.from("leads").select("status, source"),
        supabase.from("payments").select("status, plan_name, amount"),
      ]);

      const leads = leadsRes.data ?? [];
      const payments = paymentsRes.data ?? [];

      const ads = leads.filter((l) =>
        ["tiktok", "instagram", "facebook", "ads", "ad"].some((s) =>
          (l.source ?? "").toLowerCase().includes(s)
        )
      ).length;

      const newLeads = leads.filter((l) => l.status === "new").length;
      const contacted = leads.filter((l) => l.status === "contacted").length;
      const converted = leads.filter((l) => l.status === "converted").length;

      const depositPaid = payments.filter(
        (p) =>
          p.status === "succeeded" &&
          (p.plan_name ?? "").toLowerCase().includes("deposit")
      ).length;
      const depositPending = payments.filter(
        (p) =>
          p.status === "pending" &&
          (p.plan_name ?? "").toLowerCase().includes("deposit")
      ).length;
      const finalPending = payments.filter(
        (p) =>
          p.status === "pending" &&
          (p.plan_name ?? "").toLowerCase().includes("final")
      ).length;
      const delivered = payments.filter(
        (p) =>
          p.status === "succeeded" &&
          (p.plan_name ?? "").toLowerCase().includes("final")
      ).length;

      // Heuristic placeholders until projects/tasks tables exist
      const inProgress = Math.max(depositPaid - delivered - 0, 0);
      const inReview = 0;
      const reviews = converted;

      setCounts({
        ads: ads || leads.length,
        newLeads,
        contacted,
        depositPending,
        depositPaid,
        inProgress,
        inReview,
        finalPending,
        delivered,
        reviews,
      });
      setLoading(false);
    };
    load();
  }, []);

  const stages = [
    {
      key: "ads",
      icon: Megaphone,
      count: counts.ads,
      color: "from-pink-500/20 to-rose-500/10 text-pink-500",
      link: "/admin/leads",
    },
    {
      key: "form",
      icon: FileEdit,
      count: counts.newLeads,
      color: "from-blue-500/20 to-cyan-500/10 text-blue-500",
      link: "/admin/leads",
    },
    {
      key: "deposit",
      icon: CreditCard,
      count: counts.depositPending + counts.depositPaid,
      color: "from-amber-500/20 to-yellow-500/10 text-amber-500",
      link: "/admin/payments",
    },
    {
      key: "assign",
      icon: ListChecks,
      count: counts.depositPaid,
      color: "from-violet-500/20 to-purple-500/10 text-violet-500",
      link: "/admin/users",
    },
    {
      key: "execute",
      icon: Hammer,
      count: counts.inProgress,
      color: "from-orange-500/20 to-red-500/10 text-orange-500",
      link: "/admin/leads",
    },
    {
      key: "review",
      icon: Eye,
      count: counts.inReview,
      color: "from-teal-500/20 to-emerald-500/10 text-teal-500",
      link: "/admin/leads",
    },
    {
      key: "final",
      icon: Wallet,
      count: counts.finalPending,
      color: "from-amber-500/20 to-orange-500/10 text-amber-600",
      link: "/admin/payments",
    },
    {
      key: "delivery",
      icon: PackageCheck,
      count: counts.delivered,
      color: "from-green-500/20 to-emerald-500/10 text-green-500",
      link: "/admin/payments",
    },
    {
      key: "reviewStar",
      icon: Star,
      count: counts.reviews,
      color: "from-yellow-500/20 to-amber-500/10 text-yellow-500",
      link: "/admin/analytics",
    },
  ];

  return (
    <AdminLayout title={t("admin.workflow.title")} description={t("admin.workflow.subtitle")}>
      <div className="space-y-8">
        {/* Pipeline cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
          {stages.map((stage, idx) => (
            <Link
              key={stage.key}
              to={stage.link}
              className="group relative rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
            >
              <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${stage.color}`}>
                <stage.icon className="h-6 w-6" />
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {t(`admin.workflow.step.${idx + 1}`)}
                  </div>
                  <h3 className="mt-1 text-base font-bold text-foreground">
                    {t(`admin.workflow.stage.${stage.key}.title`)}
                  </h3>
                </div>
                <div className="text-3xl font-extrabold text-foreground">
                  {loading ? "—" : stage.count.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}
                </div>
              </div>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                {t(`admin.workflow.stage.${stage.key}.desc`)}
              </p>
              <div className="mt-4 flex items-center text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                {t("admin.workflow.viewDetails")}
                <ArrowRight className="ms-1 h-3 w-3 rtl:rotate-180" />
              </div>
            </Link>
          ))}
        </div>

        {/* Horizontal pipeline visual */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="mb-6 text-lg font-bold">{t("admin.workflow.pipelineTitle")}</h3>
          <div className="overflow-x-auto pb-2">
            <div className="flex items-center gap-2 min-w-max">
              {stages.map((stage, idx) => (
                <div key={stage.key} className="flex items-center">
                  <div className="flex flex-col items-center gap-2 px-3">
                    <div className={`grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br ${stage.color} ring-4 ring-background`}>
                      <stage.icon className="h-6 w-6" />
                    </div>
                    <div className="text-xs font-semibold text-center max-w-[100px]">
                      {t(`admin.workflow.stage.${stage.key}.title`)}
                    </div>
                    <div className="text-lg font-extrabold text-primary">
                      {loading ? "—" : stage.count}
                    </div>
                  </div>
                  {idx < stages.length - 1 && (
                    <div className="h-0.5 w-8 bg-gradient-to-r from-border to-border/30" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Conversion summary */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-sm text-muted-foreground">{t("admin.workflow.kpi.formToDeposit")}</div>
            <div className="mt-2 text-3xl font-extrabold text-foreground">
              {counts.newLeads + counts.contacted > 0
                ? `${Math.round(
                    (counts.depositPaid / (counts.newLeads + counts.contacted + counts.depositPaid)) * 100
                  )}%`
                : "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-sm text-muted-foreground">{t("admin.workflow.kpi.depositToDelivery")}</div>
            <div className="mt-2 text-3xl font-extrabold text-foreground">
              {counts.depositPaid > 0
                ? `${Math.round((counts.delivered / counts.depositPaid) * 100)}%`
                : "—"}
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-sm text-muted-foreground">{t("admin.workflow.kpi.activeProjects")}</div>
            <div className="mt-2 text-3xl font-extrabold text-foreground">
              {counts.inProgress + counts.inReview + counts.finalPending}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
