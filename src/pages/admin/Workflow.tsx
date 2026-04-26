import { useEffect, useState, useCallback } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import {
  Megaphone, FileEdit, CreditCard, ListChecks, Hammer, Eye, Wallet, PackageCheck, Star,
  AlertTriangle, AlertCircle, Info, RefreshCw, ExternalLink, CheckCircle2, Clock,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { BarChart, Bar, XAxis, YAxis, Cell, Tooltip as RTooltip, ResponsiveContainer } from "recharts";
import { toast } from "sonner";

type ProjectStatus =
  | "awaiting_deposit" | "pending_assignment" | "in_progress"
  | "in_review" | "awaiting_final_payment" | "delivered" | "cancelled";

interface ProjectRow {
  id: string;
  title: string;
  client_name: string | null;
  client_email: string;
  status: ProjectStatus;
  deadline: string | null;
  team_id: string | null;
  deposit_paid: boolean;
  final_paid: boolean;
  last_status_change_at: string;
  total_amount_cents: number;
}

interface LeadRow {
  id: string;
  name: string;
  email: string;
  status: string;
  source: string | null;
  created_at: string;
}

interface AlertRow {
  id: string;
  project_id: string | null;
  task_id: string | null;
  alert_type: string;
  severity: "info" | "warning" | "critical";
  message: string;
  created_at: string;
}

interface StageDef {
  key: string;
  icon: typeof Megaphone;
  color: string;
  link: string;
  filter: (p: ProjectRow) => boolean;
  showLeads?: boolean;
}

export default function AdminWorkflow() {
  const { t, lang } = useI18n();
  const isAr = lang === "ar";
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState<Date | null>(null);
  const [activeStage, setActiveStage] = useState<string>("execute");

  const loadData = useCallback(async () => {
    const [projRes, leadsRes, alertsRes] = await Promise.all([
      supabase.from("projects").select("*").order("last_status_change_at", { ascending: false }),
      supabase.from("leads").select("id,name,email,status,source,created_at").order("created_at", { ascending: false }),
      supabase.from("workflow_alerts").select("*").eq("resolved", false).order("severity", { ascending: false }).order("created_at", { ascending: false }),
    ]);
    setProjects((projRes.data ?? []) as ProjectRow[]);
    setLeads((leadsRes.data ?? []) as LeadRow[]);
    setAlerts((alertsRes.data ?? []) as AlertRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const runScan = async () => {
    setScanning(true);
    const { error } = await supabase.rpc("scan_workflow_issues");
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(t("admin.workflow.alertsTitle"));
      setLastScan(new Date());
      await loadData();
    }
    setScanning(false);
  };

  const resolveAlert = async (id: string) => {
    const { error } = await supabase
      .from("workflow_alerts")
      .update({ resolved: true, resolved_at: new Date().toISOString() })
      .eq("id", id);
    if (error) toast.error(error.message);
    else {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      toast.success(t("admin.workflow.resolve"));
    }
  };

  const stages: StageDef[] = [
    { key: "ads", icon: Megaphone, color: "from-pink-500/20 to-rose-500/10 text-pink-500", link: "/admin/leads",
      filter: () => false, showLeads: true },
    { key: "form", icon: FileEdit, color: "from-blue-500/20 to-cyan-500/10 text-blue-500", link: "/admin/leads",
      filter: () => false, showLeads: true },
    { key: "deposit", icon: CreditCard, color: "from-amber-500/20 to-yellow-500/10 text-amber-500", link: "/admin/payments",
      filter: (p) => p.status === "awaiting_deposit" },
    { key: "assign", icon: ListChecks, color: "from-violet-500/20 to-purple-500/10 text-violet-500", link: "/admin/projects",
      filter: (p) => p.status === "pending_assignment" },
    { key: "execute", icon: Hammer, color: "from-orange-500/20 to-red-500/10 text-orange-500", link: "/admin/projects",
      filter: (p) => p.status === "in_progress" },
    { key: "review", icon: Eye, color: "from-teal-500/20 to-emerald-500/10 text-teal-500", link: "/admin/projects",
      filter: (p) => p.status === "in_review" },
    { key: "final", icon: Wallet, color: "from-amber-500/20 to-orange-500/10 text-amber-600", link: "/admin/payments",
      filter: (p) => p.status === "awaiting_final_payment" },
    { key: "delivery", icon: PackageCheck, color: "from-green-500/20 to-emerald-500/10 text-green-500", link: "/admin/projects",
      filter: (p) => p.status === "delivered" },
    { key: "reviewStar", icon: Star, color: "from-yellow-500/20 to-amber-500/10 text-yellow-500", link: "/admin/analytics",
      filter: () => false },
  ];

  const stageCount = (s: StageDef) => {
    if (s.key === "ads") return leads.filter((l) =>
      ["tiktok", "instagram", "facebook", "ads", "ad"].some((k) =>
        (l.source ?? "").toLowerCase().includes(k))).length || leads.length;
    if (s.key === "form") return leads.filter((l) => l.status === "new").length;
    if (s.key === "reviewStar") return leads.filter((l) => l.status === "converted").length;
    return projects.filter(s.filter).length;
  };

  // Map alert counts per project
  const alertsByProject = new Map<string, AlertRow[]>();
  alerts.forEach((a) => {
    if (!a.project_id) return;
    const arr = alertsByProject.get(a.project_id) ?? [];
    arr.push(a);
    alertsByProject.set(a.project_id, arr);
  });

  const active = stages.find((s) => s.key === activeStage) ?? stages[4];
  const stageProjects = projects.filter(active.filter);

  const daysSince = (iso: string) =>
    Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

  return (
    <AdminLayout
      title={t("admin.workflow.title")}
      description={t("admin.workflow.subtitle")}
      actions={<SourcesCompareCard leads={leads} t={t} />}
    >
      <div className="space-y-6">
        {/* Header bar with rescan */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <span className="font-semibold">
              {t("admin.workflow.alertsCount").replace("{n}", String(alerts.length))}
            </span>
            {lastScan && (
              <span className="text-xs text-muted-foreground ms-2">
                {t("admin.workflow.lastScan")}: {lastScan.toLocaleTimeString(isAr ? "ar-EG" : "en-US")}
              </span>
            )}
          </div>
          <Button onClick={runScan} disabled={scanning} variant="outline" size="sm">
            <RefreshCw className={`h-4 w-4 me-2 ${scanning ? "animate-spin" : ""}`} />
            {scanning ? t("admin.workflow.scanning") : t("admin.workflow.rescan")}
          </Button>
        </div>

        {/* Pipeline diagram — vertical list 1 → 9 */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1 rounded-2xl border border-border bg-card p-4 sm:p-6">
            <h3 className="mb-4 text-base sm:text-lg font-bold">{t("admin.workflow.pipelineTitle")}</h3>
            <ol className="space-y-2">
              {stages.map((stage, idx) => {
                const count = stageCount(stage);
                const isActive = stage.key === activeStage;
                const stageAlertCount = projects
                  .filter(stage.filter)
                  .reduce((sum, p) => sum + (alertsByProject.get(p.id)?.length ?? 0), 0);
                return (
                  <li key={stage.key}>
                    <button
                      type="button"
                      onClick={() => setActiveStage(stage.key)}
                      className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-start ${
                        isActive ? "bg-primary/5 ring-2 ring-primary" : "hover:bg-muted/50 border border-border"
                      }`}
                    >
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground shrink-0">
                        {idx + 1}
                      </span>
                      <div className={`grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br ${stage.color} shrink-0`}>
                        <stage.icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold truncate">
                          {t(`admin.workflow.stage.${stage.key}.title`)}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {count} {stageAlertCount > 0 && <span className="text-destructive">• {stageAlertCount} ⚠</span>}
                        </div>
                      </div>
                      <div className="text-lg font-extrabold text-primary shrink-0">
                        {loading ? "—" : count}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Stage details + alerts */}
          <div className="lg:col-span-2 space-y-4">
            {/* Projects in active stage */}
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className={`grid h-10 w-10 place-items-center rounded-lg bg-gradient-to-br ${active.color}`}>
                <active.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold">{t(`admin.workflow.stage.${active.key}.title`)}</h3>
                <p className="text-xs text-muted-foreground">{t(`admin.workflow.stage.${active.key}.desc`)}</p>
              </div>
            </div>

            {active.showLeads ? (
              <LeadsList leads={active.key === "form" ? leads.filter((l) => l.status === "new") : leads.slice(0, 10)} t={t} />
            ) : stageProjects.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">{t("admin.workflow.noProjects")}</p>
            ) : (
              <ul className="space-y-2">
                {stageProjects.map((p) => {
                  const projectAlerts = alertsByProject.get(p.id) ?? [];
                  const days = daysSince(p.last_status_change_at);
                  const overdue = p.deadline && new Date(p.deadline) < new Date();
                  return (
                    <li key={p.id} className="rounded-xl border border-border p-3 hover:border-primary/40 transition-colors">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link to={`/admin/projects/${p.id}`} className="font-semibold text-sm hover:text-primary truncate">
                              {p.title}
                            </Link>
                            {projectAlerts.length > 0 && (
                              <Badge variant="destructive" className="h-5 text-[10px]">
                                {projectAlerts.length}
                              </Badge>
                            )}
                            {overdue && (
                              <Badge variant="destructive" className="h-5 text-[10px]">
                                <Clock className="h-3 w-3 me-1" /> {p.deadline}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {p.client_name ?? p.client_email}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>{t("admin.workflow.daysInStage").replace("{n}", String(days))}</span>
                            {p.total_amount_cents > 0 && (
                              <span>• ${(p.total_amount_cents / 100).toFixed(0)}</span>
                            )}
                          </div>
                          {projectAlerts.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {projectAlerts.slice(0, 2).map((a) => (
                                <div key={a.id} className="flex items-center gap-1.5 text-xs">
                                  <SeverityIcon severity={a.severity} />
                                  <span className="text-muted-foreground truncate">{a.message}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <Link to={`/admin/projects/${p.id}`}>
                          <Button variant="ghost" size="sm">
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Live alerts */}
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <h3 className="font-bold mb-1 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              {t("admin.workflow.alertsTitle")}
            </h3>
            <p className="text-xs text-muted-foreground mb-4">{t("admin.workflow.alertsSubtitle")}</p>

            {alerts.length === 0 ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="h-10 w-10 text-green-500 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">{t("admin.workflow.noAlerts")}</p>
              </div>
            ) : (
              <ul className="space-y-2 max-h-[500px] overflow-y-auto">
                {alerts.map((a) => (
                  <li key={a.id} className={`rounded-lg border p-3 ${
                    a.severity === "critical" ? "border-destructive/40 bg-destructive/5" :
                    a.severity === "warning" ? "border-amber-500/40 bg-amber-500/5" :
                    "border-border"
                  }`}>
                    <div className="flex items-start gap-2">
                      <SeverityIcon severity={a.severity} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold">
                          {t(`admin.workflow.alert.${a.alert_type}`)}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{a.message}</p>
                        <div className="flex items-center justify-between mt-2 gap-2">
                          {a.project_id && (
                            <Link
                              to={`/admin/projects/${a.project_id}`}
                              className="text-[11px] text-primary hover:underline"
                            >
                              {t("admin.workflow.openProject")}
                            </Link>
                          )}
                          <button
                            onClick={() => resolveAlert(a.id)}
                            className="text-[11px] text-muted-foreground hover:text-foreground"
                          >
                            {t("admin.workflow.resolve")}
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

function SeverityIcon({ severity }: { severity: "info" | "warning" | "critical" }) {
  if (severity === "critical") return <AlertCircle className="h-4 w-4 text-destructive shrink-0" />;
  if (severity === "warning") return <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />;
  return <Info className="h-4 w-4 text-muted-foreground shrink-0" />;
}

function LeadsList({ leads, t }: { leads: LeadRow[]; t: (k: string) => string }) {
  if (leads.length === 0) {
    return <p className="text-sm text-muted-foreground py-8 text-center">{t("admin.workflow.noProjects")}</p>;
  }
  return (
    <ul className="space-y-2">
      {leads.map((l) => (
        <li key={l.id} className="rounded-xl border border-border p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <Link to={`/admin/leads/${l.id}`} className="font-semibold text-sm hover:text-primary">
                {l.name}
              </Link>
              <p className="text-xs text-muted-foreground truncate">{l.email}</p>
              {l.source && <p className="text-[11px] text-muted-foreground">{l.source}</p>}
            </div>
            <Link to={`/admin/leads/${l.id}`}>
              <Button variant="ghost" size="sm">
                <ExternalLink className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

// Normalize a lead source string to a known platform key
function normalizeSource(raw: string | null): { key: string; label: string } {
  const s = (raw ?? "").toLowerCase().trim();
  if (!s) return { key: "direct", label: "Direct" };
  if (s.includes("tiktok")) return { key: "tiktok", label: "TikTok" };
  if (s.includes("instagram") || s === "ig") return { key: "instagram", label: "Instagram" };
  if (s.includes("facebook") || s === "fb" || s.includes("meta")) return { key: "meta", label: "Meta / Facebook" };
  if (s.includes("google") || s.includes("adwords")) return { key: "google", label: "Google Ads" };
  if (s.includes("youtube") || s.includes("youtu.be")) return { key: "youtube", label: "YouTube" };
  if (s.includes("linkedin")) return { key: "linkedin", label: "LinkedIn" };
  if (s.includes("snapchat") || s === "snap") return { key: "snapchat", label: "Snapchat" };
  if (s.includes("twitter") || s === "x" || s.includes("x.com")) return { key: "twitter", label: "X / Twitter" };
  if (s.includes("landing") || s.includes("organic") || s.includes("direct")) return { key: "direct", label: "Direct / Organic" };
  if (s.includes("referral") || s.includes("referrer")) return { key: "referral", label: "Referral" };
  return { key: "other", label: raw ?? "Other" };
}

const SOURCE_COLORS: Record<string, string> = {
  tiktok: "bg-foreground",
  instagram: "bg-pink-500",
  meta: "bg-blue-500",
  google: "bg-amber-500",
  youtube: "bg-red-500",
  linkedin: "bg-sky-600",
  snapchat: "bg-yellow-500",
  twitter: "bg-foreground",
  direct: "bg-emerald-500",
  referral: "bg-violet-500",
  other: "bg-muted-foreground",
};

// Hex equivalents for the chart fills (recharts can't read Tailwind classes)
const SOURCE_HEX: Record<string, string> = {
  tiktok: "#0f172a",
  instagram: "#ec4899",
  meta: "#3b82f6",
  google: "#f59e0b",
  youtube: "#ef4444",
  linkedin: "#0284c7",
  snapchat: "#eab308",
  twitter: "#0f172a",
  direct: "#10b981",
  referral: "#8b5cf6",
  other: "#94a3b8",
};

function aggregateSources(leads: LeadRow[]) {
  const buckets = new Map<string, { key: string; label: string; count: number }>();
  leads.forEach((l) => {
    const { key, label } = normalizeSource(l.source);
    const cur = buckets.get(key) ?? { key, label, count: 0 };
    cur.count += 1;
    buckets.set(key, cur);
  });
  const total = leads.length;
  const rows = Array.from(buckets.values())
    .map((b) => ({ ...b, pct: total > 0 ? (b.count / total) * 100 : 0 }))
    .sort((a, b) => b.count - a.count);
  return { rows, total };
}

function SourcesCompareCard({ leads, t }: { leads: LeadRow[]; t: (k: string) => string }) {
  const { rows, total } = aggregateSources(leads);

  if (total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
        {t("admin.workflow.sources.empty")}
      </div>
    );
  }

  const top = rows[0];
  const low = rows.length > 1 ? rows[rows.length - 1] : null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="rounded-xl border border-border bg-card hover:border-primary/40 transition-colors px-3 py-2 text-start"
        >
          <div className="flex items-center gap-3">
            {/* Mini stacked bar */}
            <div className="flex h-8 w-20 rounded-md overflow-hidden bg-muted">
              {rows.map((r) => (
                <div
                  key={r.key}
                  className={SOURCE_COLORS[r.key] ?? "bg-muted-foreground"}
                  style={{ width: `${r.pct}%` }}
                />
              ))}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                {t("admin.workflow.sources.compare")}
              </p>
              <p className="text-xs font-bold mt-0.5 truncate">
                <span className="text-emerald-500">{top.label}</span>{" "}
                <span className="text-muted-foreground">{top.pct.toFixed(0)}%</span>
                {low && (
                  <>
                    {" • "}
                    <span className="text-amber-500">{low.label}</span>{" "}
                    <span className="text-muted-foreground">{low.pct.toFixed(0)}%</span>
                  </>
                )}
              </p>
            </div>
          </div>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] sm:w-[26rem] p-4">
        <div className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h4 className="font-bold text-sm">{t("admin.workflow.sources.compare")}</h4>
            <span className="text-[11px] text-muted-foreground">
              {total} {t("admin.workflow.sources.total")}
            </span>
          </div>

          {/* Bar chart per platform */}
          <div className="h-44 -mx-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "currentColor" }}
                  className="text-muted-foreground"
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={48}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "currentColor" }}
                  className="text-muted-foreground"
                  width={28}
                />
                <RTooltip
                  cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(value: number, _name, props) => {
                    const pct = (props?.payload?.pct ?? 0).toFixed(1);
                    return [`${value} (${pct}%)`, t("admin.workflow.sources.total")];
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {rows.map((r) => (
                    <Cell key={r.key} fill={SOURCE_HEX[r.key] ?? "#94a3b8"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Per-platform list */}
          <ul className="space-y-2 max-h-56 overflow-y-auto pt-1">
            {rows.map((r, idx) => {
              const isTop = idx === 0;
              const isLow = idx === rows.length - 1 && rows.length > 1;
              return (
                <li key={r.key}>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${SOURCE_COLORS[r.key] ?? "bg-muted-foreground"}`} />
                      <span className="text-xs font-semibold truncate">{r.label}</span>
                      {isTop && (
                        <Badge className="h-4 text-[9px] bg-emerald-500/10 text-emerald-500 border-emerald-500/20" variant="outline">
                          {t("admin.workflow.sources.highest")}
                        </Badge>
                      )}
                      {isLow && (
                        <Badge className="h-4 text-[9px] bg-amber-500/10 text-amber-500 border-amber-500/20" variant="outline">
                          {t("admin.workflow.sources.lowest")}
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground shrink-0">
                      {r.count} • <span className="font-bold text-foreground">{r.pct.toFixed(1)}%</span>
                    </span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full ${SOURCE_COLORS[r.key] ?? "bg-muted-foreground"}`}
                      style={{ width: `${r.pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </PopoverContent>
    </Popover>
  );
}
