import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AppShell } from "@/components/app/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Database } from "@/integrations/supabase/types";
import { toast } from "sonner";
import { CheckCircle2, Clock, ListTodo, AlertCircle, UserCog, ArrowRight } from "lucide-react";
import { MyEarningsCard } from "@/components/team/MyEarningsCard";

type TaskStatus = Database["public"]["Enums"]["task_status"];
type TaskPriority = Database["public"]["Enums"]["task_priority"];

interface MyTask {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  project_id: string;
  projects: { title: string; client_name: string | null } | null;
}

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-blue-500/15 text-blue-600",
  high: "bg-amber-500/15 text-amber-600",
  urgent: "bg-red-500/15 text-red-600",
};

const STATUS_ICON: Record<TaskStatus, typeof CheckCircle2> = {
  todo: ListTodo,
  in_progress: Clock,
  in_review: AlertCircle,
  done: CheckCircle2,
  blocked: AlertCircle,
};

export default function TeamDashboard() {
  const { t, lang } = useI18n();
  const [tasks, setTasks] = useState<MyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [profileIncomplete, setProfileIncomplete] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data: sess } = await supabase.auth.getSession();
    const uid = sess.session?.user.id ?? null;
    setUserId(uid);

    // Check profile completeness for team members
    if (uid) {
      const { data: profile } = await supabase
        .from("team_member_profiles")
        .select("full_name, phone, whatsapp")
        .eq("user_id", uid)
        .maybeSingle();
      setProfileIncomplete(!profile?.full_name || !profile?.phone || !profile?.whatsapp);
    }

    // Get tasks: assigned to me OR in my teams
    const { data, error } = await supabase
      .from("tasks")
      .select("id, title, description, status, priority, due_date, project_id, projects(title, client_name)")
      .order("due_date", { ascending: true, nullsFirst: false });
    if (error) {
      toast.error(error.message);
      setLoading(false);
      return;
    }
    setTasks((data as unknown as MyTask[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (taskId: string, status: TaskStatus) => {
    const update: { status: TaskStatus; assigned_to?: string | null; completed_at?: string | null } = { status };
    if (status === "in_progress" && userId) update.assigned_to = userId;
    if (status === "done") update.completed_at = new Date().toISOString();
    const { error } = await supabase.from("tasks").update(update).eq("id", taskId);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("team.task.updated"));
    load();
  };

  const myTasks = tasks.filter((t) => t.status !== "done");
  const completedCount = tasks.filter((t) => t.status === "done").length;
  const urgentCount = tasks.filter((t) => t.priority === "urgent" && t.status !== "done").length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;

  return (
    <AppShell variant="team" title={t("team.dashboard.title")} description={t("team.dashboard.subtitle")}>
      {/* Profile completion banner */}
      {profileIncomplete && (
        <div className="mb-6 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex items-start sm:items-center gap-3 flex-col sm:flex-row">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-600">
            <UserCog className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-sm">
              {lang === "ar" ? "أكمل بياناتك الشخصية" : "Complete your profile"}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {lang === "ar"
                ? "بياناتك ومحافظ الدفع ناقصة — أكملها ليتمكن الأدمن من إسناد المشاريع وإرسال المستحقات."
                : "Your contact info and payment wallets are incomplete — complete them so the admin can assign projects and send payouts."}
            </p>
          </div>
          <Button asChild size="sm" variant="default" className="w-full sm:w-auto shrink-0">
            <Link to="/team/profile">
              {lang === "ar" ? "إكمال البيانات" : "Complete profile"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground mb-1">{t("team.kpi.open")}</div>
          <div className="text-2xl font-extrabold">{myTasks.length}</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground mb-1">{t("team.kpi.inProgress")}</div>
          <div className="text-2xl font-extrabold text-blue-500">{inProgressCount}</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground mb-1">{t("team.kpi.urgent")}</div>
          <div className="text-2xl font-extrabold text-red-500">{urgentCount}</div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground mb-1">{t("team.kpi.done")}</div>
          <div className="text-2xl font-extrabold text-green-500">{completedCount}</div>
        </div>
      </div>

      <MyEarningsCard />

      <h2 className="text-lg font-bold mb-3">{t("team.myTasks")}</h2>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">{t("common.loading")}</div>
      ) : myTasks.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border">
          <CheckCircle2 className="h-12 w-12 mx-auto text-green-500 mb-3" />
          <p className="text-muted-foreground">{t("team.allCaughtUp")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {myTasks.map((tk) => {
            const Icon = STATUS_ICON[tk.status];
            const overdue = tk.due_date && new Date(tk.due_date) < new Date() && tk.status !== "done";
            return (
              <div
                key={tk.id}
                className="rounded-xl border border-border bg-card p-4 flex items-start gap-3 hover:shadow-sm transition-shadow"
              >
                <Icon className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm">{tk.title}</h3>
                      {tk.projects && (
                        <Link
                          to={`/admin/projects/${tk.project_id}`}
                          className="text-xs text-muted-foreground hover:text-primary hover:underline"
                        >
                          {tk.projects.title}
                        </Link>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className={`text-[10px] ${PRIORITY_COLORS[tk.priority]}`}>
                        {t(`admin.tasks.priority.${tk.priority}`)}
                      </Badge>
                      {tk.due_date && (
                        <span className={`text-xs ${overdue ? "text-red-500 font-bold" : "text-muted-foreground"}`}>
                          {tk.due_date}
                        </span>
                      )}
                    </div>
                  </div>
                  {tk.description && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{tk.description}</p>
                  )}
                </div>
                <Select value={tk.status} onValueChange={(v) => updateStatus(tk.id, v as TaskStatus)}>
                  <SelectTrigger className="w-32 h-8 text-xs shrink-0">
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
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
