import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useI18n } from "@/lib/i18n";
import {
  ArrowLeft,
  Activity,
  CheckCircle2,
  Circle,
  ExternalLink,
  Eye,
  KeyRound,
  Link2,
  Download,
  ListTodo,
  LifeBuoy,
  ShieldCheck,
  Settings2,
  Clock,
} from "lucide-react";

interface AuditRow {
  id: string;
  action: string;
  performed_email: string | null;
  performed_by: string | null;
  target_label: string | null;
  metadata: any;
  created_at: string;
}

interface SupportRow {
  id: string;
  kind: "support" | "problem" | "training";
  status: string;
  subject: string;
  message: string;
  client_email: string;
  created_at: string;
}

interface StepRow {
  id: string;
  position: number;
  title: string;
  description: string | null;
}

const ACTION_ICON: Record<string, any> = {
  view_handover: Eye,
  open_link: Link2,
  download_file: Download,
  reveal_credential: KeyRound,
  complete_step: CheckCircle2,
  uncomplete_step: Circle,
  support_request: LifeBuoy,
};

const ACTION_COLOR: Record<string, string> = {
  view_handover: "text-blue-500",
  open_link: "text-violet-500",
  download_file: "text-teal-500",
  reveal_credential: "text-amber-500",
  complete_step: "text-emerald-500",
  uncomplete_step: "text-muted-foreground",
  support_request: "text-orange-500",
};

export default function ProjectHandoverStatus() {
  const { id: projectId } = useParams<{ id: string }>();
  const { lang } = useI18n();
  const ar = lang === "ar";

  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<{ id: string; title: string; client_email: string; client_name: string | null; status: string; delivered_at: string | null } | null>(null);
  const [handover, setHandover] = useState<any | null>(null);
  const [steps, setSteps] = useState<StepRow[]>([]);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [support, setSupport] = useState<SupportRow[]>([]);
  const [counts, setCounts] = useState({ links: 0, files: 0, creds: 0 });

  const load = async () => {
    if (!projectId) return;
    setLoading(true);
    const { data: proj } = await supabase
      .from("projects")
      .select("id, title, client_email, client_name, status, delivered_at")
      .eq("id", projectId)
      .maybeSingle();
    if (!proj) { setLoading(false); return; }
    setProject(proj as any);

    const { data: hov } = await supabase
      .from("project_handovers")
      .select("*")
      .eq("project_id", projectId)
      .maybeSingle();
    setHandover(hov);
    if (!hov) { setLoading(false); return; }

    const [stepsRes, auditRes, supportRes, linksRes, filesRes, credsRes, completionsRes] = await Promise.all([
      supabase.from("handover_steps").select("id, position, title, description").eq("handover_id", hov.id).order("position"),
      supabase.from("handover_audit_log").select("*").eq("handover_id", hov.id).order("created_at", { ascending: false }).limit(150),
      supabase.from("handover_support_requests").select("id, kind, status, subject, message, client_email, created_at").eq("handover_id", hov.id).order("created_at", { ascending: false }),
      supabase.from("handover_links").select("id", { count: "exact", head: true }).eq("handover_id", hov.id),
      supabase.from("handover_files").select("id", { count: "exact", head: true }).eq("handover_id", hov.id),
      supabase.from("handover_credentials").select("id", { count: "exact", head: true }).eq("handover_id", hov.id),
      supabase.from("handover_step_completions").select("step_id").in("step_id", []),
    ]);
    const stepRows = (stepsRes.data ?? []) as StepRow[];
    setSteps(stepRows);
    setAudit((auditRes.data ?? []) as AuditRow[]);
    setSupport((supportRes.data ?? []) as SupportRow[]);
    setCounts({ links: linksRes.count ?? 0, files: filesRes.count ?? 0, creds: credsRes.count ?? 0 });

    if (stepRows.length > 0) {
      const ids = stepRows.map((s) => s.id);
      const { data: comp } = await supabase
        .from("handover_step_completions")
        .select("step_id")
        .in("step_id", ids);
      setCompleted(new Set((comp ?? []).map((c: any) => c.step_id)));
    } else {
      setCompleted(new Set());
    }

    setLoading(false);
  };

  useEffect(() => { void load(); /* eslint-disable-next-line */ }, [projectId]);

  if (loading) {
    return (
      <AdminLayout title={ar ? "حالة التسليم" : "Handover status"}>
        <div className="text-center py-12 text-muted-foreground">{ar ? "جاري التحميل..." : "Loading..."}</div>
      </AdminLayout>
    );
  }

  if (!project) {
    return (
      <AdminLayout title={ar ? "حالة التسليم" : "Handover status"}>
        <div className="text-center py-12 text-muted-foreground">Project not found</div>
      </AdminLayout>
    );
  }

  const totalSteps = steps.length;
  const doneSteps = steps.filter((s) => completed.has(s.id)).length;
  const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;
  const currentStep = steps.find((s) => !completed.has(s.id)) ?? steps[steps.length - 1];

  const lastView = audit.find((a) => a.action === "view_handover");
  const lastReveal = audit.find((a) => a.action === "reveal_credential");
  const openSupport = support.filter((s) => s.status !== "resolved" && s.status !== "closed").length;

  return (
    <AdminLayout
      title={`${ar ? "حالة التسليم" : "Handover status"} · ${project.title}`}
      description={ar ? "متابعة تقدم العميل، الموافقات، وكل التفاعلات" : "Track client progress, approvals and every interaction"}
      actions={
        <div className="flex flex-wrap gap-2">
          <Link to={`/admin/projects/${project.id}/handover`}>
            <Button size="sm" variant="outline"><Settings2 className="h-4 w-4" />{ar ? "إدارة المحتوى" : "Manage content"}</Button>
          </Link>
          <Link to={`/client/handover/${project.id}`} target="_blank">
            <Button size="sm" variant="outline"><ExternalLink className="h-4 w-4" />{ar ? "معاينة" : "Preview"}</Button>
          </Link>
          <Link to={`/admin/projects/${project.id}`}>
            <Button size="sm" variant="ghost"><ArrowLeft className="h-4 w-4 rtl:rotate-180" />{ar ? "للمشروع" : "Project"}</Button>
          </Link>
        </div>
      }
    >
      {!handover ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border">
          <ShieldCheck className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
          <h3 className="font-bold mb-2">{ar ? "لم تُنشأ حزمة تسليم بعد" : "No handover package yet"}</h3>
          <p className="text-sm text-muted-foreground mb-4">{ar ? "ستُنشأ تلقائياً عند تحويل حالة المشروع إلى «تم التسليم»." : "It will be created automatically when the project becomes delivered."}</p>
          <Link to={`/admin/projects/${project.id}/handover`}><Button size="sm">{ar ? "إنشاء يدوياً" : "Create manually"}</Button></Link>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi
              label={ar ? "تقدم العميل" : "Client progress"}
              value={`${pct}%`}
              hint={`${doneSteps}/${totalSteps} ${ar ? "خطوة" : "steps"}`}
              tone="primary"
            />
            <Kpi
              label={ar ? "حالة النشر" : "Published"}
              value={handover.is_published ? (ar ? "منشور" : "Live") : (ar ? "مسودة" : "Draft")}
              hint={handover.version ? `v${String(handover.version).replace(/^v/i, "")}` : "—"}
              tone={handover.is_published ? "success" : "muted"}
            />
            <Kpi
              label={ar ? "أحدث دخول للعميل" : "Last client view"}
              value={lastView ? new Date(lastView.created_at).toLocaleDateString(ar ? "ar-EG" : undefined) : "—"}
              hint={lastView ? new Date(lastView.created_at).toLocaleTimeString(ar ? "ar-EG" : undefined, { hour: "2-digit", minute: "2-digit" }) : (ar ? "لم يفتح بعد" : "Not opened yet")}
              tone={lastView ? "success" : "muted"}
            />
            <Kpi
              label={ar ? "طلبات دعم مفتوحة" : "Open support"}
              value={String(openSupport)}
              hint={`${support.length} ${ar ? "إجمالي" : "total"}`}
              tone={openSupport > 0 ? "warning" : "muted"}
            />
          </div>

          {/* Approvals & Current step */}
          <div className="grid lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5">
              <h3 className="font-bold mb-4 flex items-center gap-2"><ListTodo className="h-5 w-5 text-primary" />{ar ? "الخطوة الحالية والتقدم" : "Current step & progress"}</h3>
              <div className="mb-4">
                <div className="flex justify-between text-xs mb-1.5"><span className="text-muted-foreground">{ar ? "التقدم الكلي" : "Overall progress"}</span><span className="font-bold">{pct}%</span></div>
                <Progress value={pct} className="h-2" />
              </div>
              {totalSteps === 0 ? (
                <p className="text-sm text-muted-foreground">{ar ? "لم تتم إضافة خطوات مخصّصة. سيرى العميل خطوات افتراضية حسب نوع المشروع." : "No custom steps. Client sees defaults based on project kind."}</p>
              ) : (
                <div className="space-y-2">
                  {steps.map((s, idx) => {
                    const done = completed.has(s.id);
                    const isCurrent = currentStep && s.id === currentStep.id && !done;
                    return (
                      <div key={s.id} className={`flex items-start gap-3 rounded-xl border p-3 ${done ? "border-emerald-500/30 bg-emerald-500/5" : isCurrent ? "border-primary/40 bg-primary/5" : "border-border bg-background"}`}>
                        {done ? <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" /> : <Circle className={`h-5 w-5 shrink-0 mt-0.5 ${isCurrent ? "text-primary" : "text-muted-foreground"}`} />}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-bold text-muted-foreground">{String(idx + 1).padStart(2, "0")}</span>
                            <span className={`font-semibold ${done ? "line-through text-muted-foreground" : ""}`}>{s.title}</span>
                            {isCurrent && <Badge className="bg-primary text-primary-foreground text-[10px]">{ar ? "الحالية" : "Current"}</Badge>}
                          </div>
                          {s.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{s.description}</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Approvals snapshot */}
            <div className="rounded-2xl border border-border bg-card p-5">
              <h3 className="font-bold mb-4 flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />{ar ? "الموافقات والملخص" : "Approvals & snapshot"}</h3>
              <div className="space-y-3 text-sm">
                <Row label={ar ? "العميل" : "Client"} value={project.client_name || project.client_email} />
                <Row label={ar ? "حالة المشروع" : "Project status"} value={<Badge variant="outline" className="capitalize">{project.status.replace(/_/g, " ")}</Badge>} />
                <Row label={ar ? "تاريخ التسليم" : "Delivered at"} value={project.delivered_at ? new Date(project.delivered_at).toLocaleDateString(ar ? "ar-EG" : undefined) : "—"} />
                <Row label={ar ? "موافقة المعاينة" : "Preview approval"} value={lastView ? <span className="text-emerald-600">{ar ? "اطّلع العميل ✓" : "Client viewed ✓"}</span> : <span className="text-muted-foreground">{ar ? "بانتظار العميل" : "Awaiting client"}</span>} />
                <Row label={ar ? "كشف اعتمادات" : "Credential reveals"} value={`${audit.filter(a => a.action === "reveal_credential").length} ${ar ? "مرة" : "times"}`} />
                <Row label={ar ? "آخر كشف" : "Last reveal"} value={lastReveal ? new Date(lastReveal.created_at).toLocaleString(ar ? "ar-EG" : undefined) : "—"} />
                <div className="pt-2 mt-2 border-t border-border grid grid-cols-3 gap-2 text-xs">
                  <MiniStat icon={Link2} label={ar ? "روابط" : "Links"} value={counts.links} />
                  <MiniStat icon={Download} label={ar ? "ملفات" : "Files"} value={counts.files} />
                  <MiniStat icon={KeyRound} label={ar ? "اعتمادات" : "Creds"} value={counts.creds} />
                </div>
              </div>
            </div>
          </div>

          {/* Support requests */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-bold mb-4 flex items-center gap-2"><LifeBuoy className="h-5 w-5 text-primary" />{ar ? "طلبات الدعم من العميل" : "Client support requests"} <Badge variant="outline">{support.length}</Badge></h3>
            {support.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">{ar ? "لا توجد طلبات بعد." : "No requests yet."}</p>
            ) : (
              <div className="space-y-2">
                {support.map((s) => (
                  <div key={s.id} className="rounded-xl border border-border bg-background p-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">{s.kind}</Badge>
                        <span className="font-semibold text-sm">{s.subject}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <Badge className={s.status === "open" ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" : s.status === "resolved" || s.status === "closed" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-blue-500/15 text-blue-700 dark:text-blue-300"}>{s.status}</Badge>
                        <span className="text-muted-foreground">{new Date(s.created_at).toLocaleString(ar ? "ar-EG" : undefined)}</span>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{s.message}</p>
                    <div className="text-[11px] text-muted-foreground mt-2">{s.client_email}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit timeline */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="font-bold mb-4 flex items-center gap-2"><Activity className="h-5 w-5 text-primary" />{ar ? "سجل النشاط (Audit timeline)" : "Audit timeline"} <Badge variant="outline">{audit.length}</Badge></h3>
            {audit.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">{ar ? "لا يوجد نشاط بعد." : "No activity yet."}</p>
            ) : (
              <ol className="relative border-l-2 border-border pl-5 space-y-4">
                {audit.map((a) => {
                  const Icon = ACTION_ICON[a.action] ?? Clock;
                  const color = ACTION_COLOR[a.action] ?? "text-muted-foreground";
                  return (
                    <li key={a.id} className="relative">
                      <span className={`absolute -left-[28px] grid h-6 w-6 place-items-center rounded-full bg-card border border-border ${color}`}>
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <Badge variant="outline" className="capitalize text-[10px]">{a.action.replace(/_/g, " ")}</Badge>
                        {a.target_label && <span className="font-medium">{a.target_label}</span>}
                        <span className="text-muted-foreground text-xs ml-auto">{new Date(a.created_at).toLocaleString(ar ? "ar-EG" : undefined)}</span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5 font-mono">{a.performed_email ?? a.performed_by ?? "—"}</div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

function Kpi({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone: "primary" | "success" | "warning" | "muted" }) {
  const tones: Record<string, string> = {
    primary: "bg-primary/10 text-primary border-primary/20",
    success: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    warning: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    muted: "bg-muted text-foreground border-border",
  };
  return (
    <div className={`rounded-2xl border p-4 ${tones[tone]}`}>
      <div className="text-xs uppercase tracking-wider opacity-80">{label}</div>
      <div className="text-2xl font-extrabold mt-1">{value}</div>
      {hint && <div className="text-[11px] mt-0.5 opacity-70">{hint}</div>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className="font-medium text-sm text-right truncate max-w-[60%]">{value}</span>
    </div>
  );
}

function MiniStat({ icon: Icon, label, value }: { icon: any; label: string; value: number }) {
  return (
    <div className="rounded-lg bg-muted/40 p-2 flex flex-col items-center">
      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      <div className="font-bold mt-0.5">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
