import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useUserRole } from "@/hooks/use-user-role";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus, ArrowLeft, Calendar, Mail, User, DollarSign, Trash2, PackageCheck } from "lucide-react";
import { Database } from "@/integrations/supabase/types";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

type ProjectStatus = Database["public"]["Enums"]["project_status"];
type TaskStatus = Database["public"]["Enums"]["task_status"];
type TaskPriority = Database["public"]["Enums"]["task_priority"];

interface Project {
  id: string;
  title: string;
  description: string | null;
  client_name: string | null;
  client_email: string;
  status: ProjectStatus;
  team_id: string | null;
  deadline: string | null;
  total_amount_cents: number;
  deposit_paid: boolean;
  final_paid: boolean;
  created_at: string;
  delivered_at: string | null;
}

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  assigned_to: string | null;
  team_id: string | null;
  position: number;
}

interface Team {
  id: string;
  name: string;
  color: string | null;
}

interface StatusLogEntry {
  id: string;
  from_status: ProjectStatus | null;
  to_status: ProjectStatus;
  created_at: string;
}

const TASK_COLUMNS: { status: TaskStatus; color: string }[] = [
  { status: "todo", color: "bg-muted/50" },
  { status: "in_progress", color: "bg-blue-500/10" },
  { status: "in_review", color: "bg-amber-500/10" },
  { status: "done", color: "bg-green-500/10" },
  { status: "blocked", color: "bg-red-500/10" },
];

const PROJECT_STATUSES: ProjectStatus[] = [
  "awaiting_deposit",
  "pending_assignment",
  "in_progress",
  "in_review",
  "awaiting_final_payment",
  "delivered",
  "cancelled",
];

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-blue-500/15 text-blue-600",
  high: "bg-amber-500/15 text-amber-600",
  urgent: "bg-red-500/15 text-red-600",
};

export default function AdminProjectDetail() {
  const { id } = useParams();
  const { t } = useI18n();
  const { isAdmin } = useUserRole();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [history, setHistory] = useState<StatusLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    priority: "medium" as TaskPriority,
    due_date: "",
  });

  const load = async () => {
    if (!id) return;
    setLoading(true);
    const [projRes, taskRes, teamRes, logRes] = await Promise.all([
      supabase.from("projects").select("*").eq("id", id).maybeSingle(),
      supabase.from("tasks").select("*").eq("project_id", id).order("position", { ascending: true }),
      supabase.from("teams").select("id, name, color").order("name"),
      supabase
        .from("project_status_log")
        .select("id, from_status, to_status, created_at")
        .eq("project_id", id)
        .order("created_at", { ascending: false }),
    ]);
    setProject(projRes.data as Project);
    setTasks((taskRes.data as Task[]) ?? []);
    setTeams(teamRes.data ?? []);
    setHistory((logRes.data as StatusLogEntry[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [id]);

  const updateProjectStatus = async (status: ProjectStatus) => {
    if (!id) return;
    const { error } = await supabase.from("projects").update({ status }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("admin.projects.statusUpdated"));
    load();
  };

  const assignTeam = async (team_id: string) => {
    if (!id) return;
    const update: { team_id: string; status?: ProjectStatus } = { team_id };
    if (project?.status === "pending_assignment") update.status = "in_progress";
    const { error } = await supabase.from("projects").update(update).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("admin.projects.teamAssigned"));
    load();
  };

  const createTask = async () => {
    if (!id || !taskForm.title) return;
    const { error } = await supabase.from("tasks").insert({
      project_id: id,
      team_id: project?.team_id ?? null,
      title: taskForm.title,
      description: taskForm.description || null,
      priority: taskForm.priority,
      due_date: taskForm.due_date || null,
      position: tasks.length,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("admin.tasks.created"));
    setTaskDialogOpen(false);
    setTaskForm({ title: "", description: "", priority: "medium", due_date: "" });
    load();
  };

  const updateTaskStatus = async (taskId: string, status: TaskStatus) => {
    const update: { status: TaskStatus; completed_at?: string | null } = { status };
    if (status === "done") update.completed_at = new Date().toISOString();
    const { error } = await supabase.from("tasks").update(update).eq("id", taskId);
    if (error) {
      toast.error(error.message);
      return;
    }
    load();
  };

  const deleteTask = async (taskId: string) => {
    const { error } = await supabase.from("tasks").delete().eq("id", taskId);
    if (error) {
      toast.error(error.message);
      return;
    }
    load();
  };

  if (loading || !project) {
    return (
      <AdminLayout title={t("common.loading")}>
        <div className="text-center py-12 text-muted-foreground">{t("common.loading")}</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title={project.title}
      description={t("admin.projects.detailSubtitle")}
      actions={
        <div className="flex flex-wrap gap-2">
          <Link to={`/admin/projects/${project.id}/handover`}>
            <Button variant="default" size="sm">
              <PackageCheck className="h-4 w-4" /> {t("admin.projects.manageHandover") !== "admin.projects.manageHandover" ? t("admin.projects.manageHandover") : "Manage handover"}
            </Button>
          </Link>
          <Link to={`/admin/projects/${project.id}/handover/status`}>
            <Button variant="outline" size="sm">
              {t("admin.projects.handoverStatus") !== "admin.projects.handoverStatus" ? t("admin.projects.handoverStatus") : "Handover status"}
            </Button>
          </Link>
          <Link to="/admin/projects">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t("common.back")}
            </Button>
          </Link>
        </div>
      }
    >
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left: project info & status */}
        <div className="lg:col-span-1 space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">
              {t("admin.projects.info")}
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <User className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <span>{project.client_name || "—"}</span>
              </div>
              <div className="flex items-start gap-2">
                <Mail className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <a href={`mailto:${project.client_email}`} className="text-primary hover:underline truncate">
                  {project.client_email}
                </a>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <span>{project.deadline || t("admin.projects.noDeadline")}</span>
              </div>
              <div className="flex items-start gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <span>${(project.total_amount_cents / 100).toFixed(2)}</span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-border space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <span className={`h-2 w-2 rounded-full ${project.deposit_paid ? "bg-green-500" : "bg-muted-foreground/30"}`} />
                {t("admin.projects.deposit")}: {project.deposit_paid ? t("common.paid") : t("common.unpaid")}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className={`h-2 w-2 rounded-full ${project.final_paid ? "bg-green-500" : "bg-muted-foreground/30"}`} />
                {t("admin.projects.final")}: {project.final_paid ? t("common.paid") : t("common.unpaid")}
              </div>
            </div>
          </div>

          {isAdmin && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                {t("admin.projects.assignTeam")}
              </h3>
              <Select value={project.team_id ?? ""} onValueChange={assignTeam}>
                <SelectTrigger>
                  <SelectValue placeholder={t("admin.projects.selectTeam")} />
                </SelectTrigger>
                <SelectContent>
                  {teams.map((tm) => (
                    <SelectItem key={tm.id} value={tm.id}>
                      {tm.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
              {t("admin.projects.changeStatus")}
            </h3>
            {isAdmin ? (
              <Select value={project.status} onValueChange={(v) => updateProjectStatus(v as ProjectStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROJECT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {t(`admin.projects.status.${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Badge variant="outline" className="text-sm">
                {t(`admin.projects.status.${project.status}`)}
              </Badge>
            )}
          </div>

          {history.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                {t("admin.projects.history")}
              </h3>
              <ol className="space-y-3 text-xs">
                {history.slice(0, 6).map((h) => (
                  <li key={h.id} className="flex gap-2">
                    <span className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0" />
                    <div>
                      <div className="font-semibold">
                        {h.from_status ? `${t(`admin.projects.status.${h.from_status}`)} → ` : ""}
                        {t(`admin.projects.status.${h.to_status}`)}
                      </div>
                      <div className="text-muted-foreground">{new Date(h.created_at).toLocaleString()}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Right: tasks board */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">{t("admin.tasks.title")}</h2>
            <Dialog open={taskDialogOpen} onOpenChange={setTaskDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4" /> {t("admin.tasks.add")}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t("admin.tasks.add")}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="space-y-2">
                    <Label>{t("admin.tasks.field.title")}</Label>
                    <Input value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("admin.tasks.field.description")}</Label>
                    <Textarea
                      value={taskForm.description}
                      onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                      rows={3}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>{t("admin.tasks.field.priority")}</Label>
                      <Select
                        value={taskForm.priority}
                        onValueChange={(v) => setTaskForm({ ...taskForm, priority: v as TaskPriority })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(["low", "medium", "high", "urgent"] as TaskPriority[]).map((p) => (
                            <SelectItem key={p} value={p}>
                              {t(`admin.tasks.priority.${p}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>{t("admin.tasks.field.due")}</Label>
                      <Input
                        type="date"
                        value={taskForm.due_date}
                        onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setTaskDialogOpen(false)}>
                    {t("common.cancel")}
                  </Button>
                  <Button onClick={createTask}>{t("admin.tasks.add")}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-5">
            {TASK_COLUMNS.map((col) => {
              const colTasks = tasks.filter((tk) => tk.status === col.status);
              return (
                <div key={col.status} className={`rounded-xl ${col.color} p-3 min-h-[200px]`}>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider">
                      {t(`admin.tasks.status.${col.status}`)}
                    </h4>
                    <span className="text-xs font-bold text-muted-foreground">{colTasks.length}</span>
                  </div>
                  <div className="space-y-2">
                    {colTasks.map((tk) => (
                      <div key={tk.id} className="rounded-lg bg-card border border-border p-3 shadow-sm group">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h5 className="text-sm font-semibold">{tk.title}</h5>
                          {isAdmin && (
                            <button
                              onClick={() => deleteTask(tk.id)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                              aria-label="delete"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                        {tk.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{tk.description}</p>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="outline" className={`text-[10px] ${PRIORITY_COLORS[tk.priority]}`}>
                            {t(`admin.tasks.priority.${tk.priority}`)}
                          </Badge>
                          {tk.due_date && (
                            <span className="text-[10px] text-muted-foreground">{tk.due_date}</span>
                          )}
                        </div>
                        <Select value={tk.status} onValueChange={(v) => updateTaskStatus(tk.id, v as TaskStatus)}>
                          <SelectTrigger className="mt-2 h-7 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(["todo", "in_progress", "in_review", "done", "blocked"] as TaskStatus[]).map((s) => (
                              <SelectItem key={s} value={s}>
                                {t(`admin.tasks.status.${s}`)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
