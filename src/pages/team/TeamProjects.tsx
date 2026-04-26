import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AppShell } from "@/components/app/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Database } from "@/integrations/supabase/types";
import { Briefcase } from "lucide-react";

type ProjectStatus = Database["public"]["Enums"]["project_status"];

interface TeamProject {
  id: string;
  title: string;
  client_name: string | null;
  client_email: string;
  status: ProjectStatus;
  deadline: string | null;
  created_at: string;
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

export default function TeamProjects() {
  const { t } = useI18n();
  const [projects, setProjects] = useState<TeamProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("projects")
        .select("id, title, client_name, client_email, status, deadline, created_at")
        .order("created_at", { ascending: false });
      setProjects((data as TeamProject[]) ?? []);
      setLoading(false);
    };
    load();
  }, []);

  return (
    <AppShell variant="team" title={t("team.projects.title")} description={t("team.projects.subtitle")}>
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">{t("common.loading")}</div>
      ) : projects.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border">
          <Briefcase className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">{t("team.projects.empty")}</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Link
              key={p.id}
              to={`/admin/projects/${p.id}`}
              className="group rounded-2xl border border-border bg-card p-5 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-bold text-base line-clamp-2 group-hover:text-primary">{p.title}</h3>
                <Badge variant="outline" className={STATUS_VARIANTS[p.status]}>
                  {t(`admin.projects.status.${p.status}`)}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground truncate">{p.client_name || p.client_email}</p>
              {p.deadline && (
                <p className="text-xs text-muted-foreground mt-2">
                  {t("team.projects.due")}: {p.deadline}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
