import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Users, Clock, CheckCircle2, ListChecks, Calendar, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";

interface Project {
  id: string;
  title: string;
  client_name: string | null;
  client_email: string;
  team_id: string | null;
  deadline: string | null;
  deposit_paid: boolean;
  total_amount_cents: number;
}

interface Team {
  id: string;
  name: string;
  team_type: string;
  color: string | null;
}

interface Member {
  id: string;
  team_id: string;
  user_id: string;
  display_name: string | null;
  is_lead: boolean;
}

interface Props {
  projects: Project[];
  onChanged: () => void;
}

export function AssignTaskCard({ projects, onChanged }: Props) {
  const { t, lang } = useI18n();
  const isAr = lang === "ar";
  const [teams, setTeams] = useState<Team[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  // Per-project local form state
  const [forms, setForms] = useState<Record<string, {
    team_id: string;
    member_id: string;
    deadline: string;
    task_title: string;
    task_desc: string;
    saving: boolean;
  }>>({});

  useEffect(() => {
    (async () => {
      const [teamsRes, membersRes] = await Promise.all([
        supabase.from("teams").select("id,name,team_type,color").order("name"),
        supabase.from("team_members").select("id,team_id,user_id,display_name,is_lead").order("is_lead", { ascending: false }),
      ]);
      setTeams((teamsRes.data ?? []) as Team[]);
      setMembers((membersRes.data ?? []) as Member[]);
      setLoadingMeta(false);
    })();
  }, []);

  // Initialize forms when projects change
  useEffect(() => {
    setForms((prev) => {
      const next = { ...prev };
      projects.forEach((p) => {
        if (!next[p.id]) {
          next[p.id] = {
            team_id: p.team_id ?? "",
            member_id: "",
            deadline: p.deadline ?? defaultDeadline(),
            task_title: isAr ? `بدء العمل: ${p.title}` : `Kick-off: ${p.title}`,
            task_desc: "",
            saving: false,
          };
        }
      });
      return next;
    });
  }, [projects, isAr]);

  const membersByTeam = useMemo(() => {
    const map = new Map<string, Member[]>();
    members.forEach((m) => {
      const arr = map.get(m.team_id) ?? [];
      arr.push(m);
      map.set(m.team_id, arr);
    });
    return map;
  }, [members]);

  const updateForm = (pid: string, patch: Partial<typeof forms[string]>) => {
    setForms((prev) => ({ ...prev, [pid]: { ...prev[pid], ...patch } }));
  };

  const handleAssign = async (project: Project) => {
    const f = forms[project.id];
    if (!f) return;
    if (!f.team_id) return toast.error(isAr ? "اختر الفريق أولاً" : "Pick a team first");
    if (!f.member_id) return toast.error(isAr ? "اختر عضو الفريق المسؤول" : "Pick the responsible member");
    if (!f.deadline) return toast.error(isAr ? "حدد الديدلاين" : "Set a deadline");
    if (!f.task_title.trim()) return toast.error(isAr ? "اكتب عنوان المهمة" : "Write a task title");

    updateForm(project.id, { saving: true });

    // 1) Update project: assign team, deadline, move to in_progress
    const { error: projErr } = await supabase
      .from("projects")
      .update({
        team_id: f.team_id,
        deadline: f.deadline,
        status: "in_progress",
      })
      .eq("id", project.id);

    if (projErr) {
      toast.error(projErr.message);
      updateForm(project.id, { saving: false });
      return;
    }

    // 2) Create the kick-off task assigned to the chosen member
    const member = members.find((m) => m.id === f.member_id);
    const { error: taskErr } = await supabase.from("tasks").insert({
      project_id: project.id,
      team_id: f.team_id,
      assigned_to: member?.user_id ?? null,
      title: f.task_title.trim(),
      description: f.task_desc.trim() || null,
      due_date: f.deadline,
      priority: "high",
      status: "todo",
    });

    if (taskErr) {
      toast.error(taskErr.message);
      updateForm(project.id, { saving: false });
      return;
    }

    // 3) Notify (in-app) — best effort
    try {
      await supabase.from("notifications").insert({
        type: "system",
        title: isAr ? "تم إسناد مهمة جديدة" : "New task assigned",
        body: isAr
          ? `${member?.display_name ?? "عضو"} مسؤول عن "${project.title}" — ديدلاين ${f.deadline}`
          : `${member?.display_name ?? "Member"} is responsible for "${project.title}" — due ${f.deadline}`,
        link: `/admin/projects/${project.id}`,
      } as never);
    } catch { /* ignore */ }

    toast.success(isAr ? "تم الإسناد وإنشاء المهمة بنجاح" : "Assigned and task created");
    updateForm(project.id, { saving: false });
    onChanged();
  };

  if (projects.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-8 text-center">
        {t("admin.workflow.noProjects")}
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {projects.map((p) => {
        const f = forms[p.id];
        if (!f) return null;
        const teamMembers = f.team_id ? (membersByTeam.get(f.team_id) ?? []) : [];
        const overdue = p.deadline && new Date(p.deadline) < new Date();

        return (
          <div key={p.id} className="rounded-xl border border-border bg-background/40 p-4 space-y-4">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <Link to={`/admin/projects/${p.id}`} className="font-semibold hover:text-primary">
                  {p.title}
                </Link>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {p.client_name ?? p.client_email}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {p.deposit_paid && (
                  <Badge variant="outline" className="border-green-500/40 text-green-600 dark:text-green-400 text-[10px]">
                    <CheckCircle2 className="h-3 w-3 me-1" />
                    {isAr ? "الدفع المقدم تم" : "Deposit paid"}
                  </Badge>
                )}
                {p.total_amount_cents > 0 && (
                  <Badge variant="outline" className="text-[10px]">
                    ${(p.total_amount_cents / 100).toFixed(0)}
                  </Badge>
                )}
                {overdue && (
                  <Badge variant="destructive" className="text-[10px]">
                    <Clock className="h-3 w-3 me-1" /> {p.deadline}
                  </Badge>
                )}
              </div>
            </div>

            {/* Form grid */}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  {isAr ? "الفريق المختص" : "Team"}
                </Label>
                <Select
                  value={f.team_id}
                  onValueChange={(v) => updateForm(p.id, { team_id: v, member_id: "" })}
                  disabled={loadingMeta}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={isAr ? "اختر فريق" : "Pick a team"} />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map((tm) => (
                      <SelectItem key={tm.id} value={tm.id}>
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: tm.color ?? "#999" }}
                          />
                          {tm.name}
                          <span className="text-xs text-muted-foreground">
                            ({(membersByTeam.get(tm.id) ?? []).length})
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1.5">
                  <ListChecks className="h-3.5 w-3.5" />
                  {isAr ? "عضو الفريق المسؤول" : "Responsible member"}
                </Label>
                <Select
                  value={f.member_id}
                  onValueChange={(v) => updateForm(p.id, { member_id: v })}
                  disabled={!f.team_id || teamMembers.length === 0}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        !f.team_id
                          ? (isAr ? "اختر فريق أولاً" : "Pick team first")
                          : teamMembers.length === 0
                          ? (isAr ? "مفيش أعضاء في الفريق" : "No members in team")
                          : (isAr ? "اختر عضو" : "Pick member")
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {teamMembers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.display_name ?? m.user_id.slice(0, 8)}
                        {m.is_lead && (
                          <span className="ms-2 text-[10px] text-primary font-semibold">
                            {isAr ? "(قائد)" : "(Lead)"}
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  {isAr ? "الديدلاين" : "Deadline"}
                </Label>
                <Input
                  type="date"
                  value={f.deadline}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => updateForm(p.id, { deadline: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{isAr ? "عنوان المهمة" : "Task title"}</Label>
                <Input
                  value={f.task_title}
                  onChange={(e) => updateForm(p.id, { task_title: e.target.value })}
                  placeholder={isAr ? "مثال: بدء العمل وإعداد الـ brief" : "e.g. Kick-off & brief"}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">
                {isAr ? "تفاصيل / تعليمات للعضو (اختياري)" : "Notes for the assignee (optional)"}
              </Label>
              <Textarea
                rows={2}
                value={f.task_desc}
                onChange={(e) => updateForm(p.id, { task_desc: e.target.value })}
                placeholder={
                  isAr
                    ? "أي ملاحظات، روابط، أو requirements مهمة للعضو."
                    : "Any notes, links or requirements."
                }
              />
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
              <p className="text-[11px] text-muted-foreground">
                {isAr
                  ? "بعد الإسناد: المشروع يتنقل لـ \"قيد التنفيذ\"، والعضو يتبلّغ بالمهمة وميعاد التسليم."
                  : "After assigning: project moves to In Progress and the member is notified with the deadline."}
              </p>
              <Button
                size="sm"
                onClick={() => handleAssign(p)}
                disabled={f.saving}
              >
                {f.saving ? (
                  <Loader2 className="h-4 w-4 me-2 animate-spin" />
                ) : (
                  <ListChecks className="h-4 w-4 me-2" />
                )}
                {isAr ? "إسناد المهمة" : "Assign task"}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function defaultDeadline() {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().slice(0, 10);
}
