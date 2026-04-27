import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useUserRole } from "@/hooks/use-user-role";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Briefcase } from "lucide-react";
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
import { Label } from "@/components/ui/label";

type ProjectStatus = Database["public"]["Enums"]["project_status"];

interface ProjectRow {
  id: string;
  title: string;
  client_name: string | null;
  client_email: string;
  status: ProjectStatus;
  team_id: string | null;
  deadline: string | null;
  total_amount_cents: number;
  deposit_paid: boolean;
  final_paid: boolean;
  created_at: string;
  teams?: { name: string; color: string | null } | null;
}

interface Team {
  id: string;
  name: string;
  color: string | null;
}

const STATUS_VARIANTS: Record<ProjectStatus, string> = {
  awaiting_deposit: "bg-amber-500/15 text-amber-600 border-amber-500/30",
  pending_assignment: "bg-blue-500/15 text-blue-600 border-blue-500/30",
  in_progress: "bg-violet-500/15 text-violet-600 border-violet-500/30",
  in_review: "bg-teal-500/15 text-teal-600 border-teal-500/30",
  awaiting_final_payment: "bg-orange-500/15 text-orange-600 border-orange-500/30",
  delivered: "bg-green-500/15 text-green-600 border-green-500/30",
  cancelled: "bg-muted text-muted-foreground border-border",
};

export default function AdminProjects() {
  const { t } = useI18n();
  const { isAdmin, userId, loading: roleLoading } = useUserRole();
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [teamFilter, setTeamFilter] = useState<string>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    client_name: "",
    client_email: "",
    team_id: "",
    deadline: "",
    total_amount_cents: 0,
  });

  const load = async () => {
    setLoading(true);
    const [projRes, teamRes] = await Promise.all([
      supabase
        .from("projects")
        .select("*, teams(name, color)")
        .order("created_at", { ascending: false }),
      supabase.from("teams").select("id, name, color").order("name"),
    ]);
    let projectRows = (projRes.data as ProjectRow[]) ?? [];

    // For non-admin team members: only show projects where the user is assigned to a task
    if (!isAdmin && userId) {
      const { data: myTasks } = await supabase
        .from("tasks")
        .select("project_id")
        .eq("assigned_to", userId);
      const assignedIds = new Set((myTasks ?? []).map((t) => t.project_id));
      projectRows = projectRows.filter((p) => assignedIds.has(p.id));
    }

    setProjects(projectRows);
    setTeams(teamRes.data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    if (roleLoading) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleLoading, isAdmin, userId]);

  const filtered = projects.filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (teamFilter !== "all" && p.team_id !== teamFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      if (
        !p.title.toLowerCase().includes(s) &&
        !p.client_email.toLowerCase().includes(s) &&
        !(p.client_name ?? "").toLowerCase().includes(s)
      )
        return false;
    }
    return true;
  });

  const createProject = async () => {
    if (!form.title || !form.client_email) {
      toast.error(t("admin.projects.validationError"));
      return;
    }
    const { error } = await supabase.from("projects").insert({
      title: form.title,
      client_name: form.client_name || null,
      client_email: form.client_email,
      team_id: form.team_id || null,
      deadline: form.deadline || null,
      total_amount_cents: form.total_amount_cents,
      status: form.team_id ? "in_progress" : "pending_assignment",
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("admin.projects.created"));
    setCreateOpen(false);
    setForm({ title: "", client_name: "", client_email: "", team_id: "", deadline: "", total_amount_cents: 0 });
    load();
  };

  return (
    <AdminLayout
      title={t("admin.projects.title")}
      description={t("admin.projects.subtitle")}
      actions={isAdmin ? (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4" /> {t("admin.projects.create")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("admin.projects.create")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label>{t("admin.projects.field.title")}</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>{t("admin.projects.field.clientName")}</Label>
                  <Input value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>{t("admin.projects.field.clientEmail")}</Label>
                  <Input
                    type="email"
                    value={form.client_email}
                    onChange={(e) => setForm({ ...form, client_email: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>{t("admin.projects.field.team")}</Label>
                  <Select value={form.team_id} onValueChange={(v) => setForm({ ...form, team_id: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("admin.projects.field.teamPlaceholder")} />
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
                <div className="space-y-2">
                  <Label>{t("admin.projects.field.deadline")}</Label>
                  <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t("admin.projects.field.amount")}</Label>
                <Input
                  type="number"
                  value={form.total_amount_cents / 100}
                  onChange={(e) => setForm({ ...form, total_amount_cents: Math.round(Number(e.target.value) * 100) })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button onClick={createProject}>{t("admin.projects.create")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    >
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("admin.projects.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.projects.status.all")}</SelectItem>
            {(Object.keys(STATUS_VARIANTS) as ProjectStatus[]).map((s) => (
              <SelectItem key={s} value={s}>
                {t(`admin.projects.status.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={teamFilter} onValueChange={setTeamFilter}>
          <SelectTrigger className="w-full sm:w-52">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("admin.projects.team.all")}</SelectItem>
            {teams.map((tm) => (
              <SelectItem key={tm.id} value={tm.id}>
                {tm.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* List */}
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">{t("common.loading")}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border">
          <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">{t("admin.projects.empty")}</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <Link
              key={p.id}
              to={`/admin/projects/${p.id}`}
              className="group rounded-2xl border border-border bg-card p-5 hover:shadow-md hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <h3 className="font-bold text-base line-clamp-2 group-hover:text-primary transition-colors">{p.title}</h3>
                <Badge variant="outline" className={STATUS_VARIANTS[p.status]}>
                  {t(`admin.projects.status.${p.status}`)}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-3 truncate">
                {p.client_name || p.client_email}
              </p>
              <div className="flex items-center justify-between text-xs">
                {p.teams ? (
                  <span
                    className="px-2 py-1 rounded-full font-semibold"
                    style={{ backgroundColor: `${p.teams.color}22`, color: p.teams.color ?? undefined }}
                  >
                    {p.teams.name}
                  </span>
                ) : (
                  <span className="text-muted-foreground italic">{t("admin.projects.unassigned")}</span>
                )}
                {p.deadline && <span className="text-muted-foreground">{p.deadline}</span>}
              </div>
              <div className="mt-3 pt-3 border-t border-border flex gap-2 text-[10px] uppercase tracking-wider font-semibold">
                <span className={p.deposit_paid ? "text-green-600" : "text-muted-foreground"}>
                  • {t("admin.projects.deposit")}
                </span>
                <span className={p.final_paid ? "text-green-600" : "text-muted-foreground"}>
                  • {t("admin.projects.final")}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
