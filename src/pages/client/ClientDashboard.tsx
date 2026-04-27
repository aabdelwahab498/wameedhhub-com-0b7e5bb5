import { useEffect, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Database } from "@/integrations/supabase/types";
import { PaymentProofDialog } from "@/components/payments/PaymentProofDialog";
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
} from "lucide-react";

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

export default function ClientDashboard() {
  const { t } = useI18n();
  const [projects, setProjects] = useState<ClientProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("projects")
        .select("id, title, status, deadline, total_amount_cents, deposit_paid, final_paid, created_at, delivered_at")
        .order("created_at", { ascending: false });
      setProjects((data as ClientProject[]) ?? []);
      setLoading(false);
    };
    load();
  }, []);

  return (
    <AppShell variant="client" title={t("client.dashboard.title")} description={t("client.dashboard.subtitle")}>
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">{t("common.loading")}</div>
      ) : projects.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border">
          <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground mb-4">{t("client.empty")}</p>
          <a href="/#contact">
            <Button>{t("client.startProject")}</Button>
          </a>
        </div>
      ) : (
        <div className="space-y-6">
          {projects.map((p) => {
            const currentIdx = JOURNEY.findIndex((j) => j.status === p.status);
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

                {/* CTA */}
                {p.status === "awaiting_deposit" && (
                  <Button className="mt-4 w-full sm:w-auto">{t("client.payDeposit")}</Button>
                )}
                {p.status === "awaiting_final_payment" && (
                  <Button className="mt-4 w-full sm:w-auto">{t("client.payFinal")}</Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
