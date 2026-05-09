import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { useUserRole } from "@/hooks/use-user-role";
import {
  Users, TrendingUp, DollarSign, Target,
  Megaphone, FileEdit, CreditCard, ListChecks, Hammer, Eye, Wallet, PackageCheck, Star,
  Sparkles, Activity,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface Stats {
  totalLeads: number;
  newLeads: number;
  converted: number;
  revenueCents: number;
  todayRevenueCents: number;
  conversionRate: number;
}

interface Activity {
  id: string;
  type: string;
  title: string;
  body: string | null;
  created_at: string;
}

interface ChartPoint {
  date: string;
  revenue: number;
}

interface PipelineCounts {
  ads: number;
  newLeads: number;
  depositTotal: number;
  depositPaid: number;
  inProgress: number;
  inReview: number;
  finalPending: number;
  delivered: number;
  reviews: number;
}

const initialPipeline: PipelineCounts = {
  ads: 0, newLeads: 0, depositTotal: 0, depositPaid: 0,
  inProgress: 0, inReview: 0, finalPending: 0, delivered: 0, reviews: 0,
};

export default function AdminOverview() {
  const { t, lang } = useI18n();
  const { isAdmin, userId, loading: roleLoading } = useUserRole();
  const locale = lang === "ar" ? "ar-EG" : undefined;
  const [stats, setStats] = useState<Stats>({
    totalLeads: 0, newLeads: 0, converted: 0, revenueCents: 0, todayRevenueCents: 0, conversionRate: 0,
  });
  const [activities, setActivities] = useState<Activity[]>([]);
  const [chart, setChart] = useState<ChartPoint[]>([]);
  const [pipeline, setPipeline] = useState<PipelineCounts>(initialPipeline);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (roleLoading) return;
    (async () => {
      // Team members can't read leads/payments/notifications — query projects only,
      // and (for non-admin) restrict to projects where they have an assigned task
      const [leadsRes, paymentsRes, notifsRes, projectsRes] = await Promise.all([
        isAdmin
          ? supabase.from("leads").select("id,status,source,created_at").then((r) => r)
          : Promise.resolve({ data: [] as Array<{ id: string; status: string; source: string | null; created_at: string }> }),
        isAdmin
          ? supabase.from("payments").select("amount,status,created_at").then((r) => r)
          : Promise.resolve({ data: [] as Array<{ amount: number; status: string; created_at: string }> }),
        isAdmin
          ? supabase.from("notifications").select("id,type,title,body,created_at").order("created_at", { ascending: false }).limit(8).then((r) => r)
          : Promise.resolve({ data: [] as Activity[] }),
        supabase.from("projects").select("id, status, deposit_paid, final_paid").then((r) => r),
      ]);
      const leads = leadsRes.data as Array<{ id: string; status: string; source: string | null; created_at: string }> | null;
      const payments = paymentsRes.data as Array<{ amount: number; status: string; created_at: string }> | null;
      const notifs = notifsRes.data as Activity[] | null;
      let projects = (projectsRes.data ?? []) as Array<{ id: string; status: string; deposit_paid: boolean; final_paid: boolean }>;

      if (!isAdmin && userId) {
        const { data: myTasks } = await supabase
          .from("tasks")
          .select("project_id")
          .eq("assigned_to", userId);
        const allowed = new Set((myTasks ?? []).map((t) => t.project_id));
        projects = projects.filter((p) => allowed.has(p.id));
      }

      const totalLeads = leads?.length ?? 0;
      const newLeads = leads?.filter((l) => l.status === "new").length ?? 0;
      const converted = leads?.filter((l) => l.status === "converted").length ?? 0;
      const successPayments = payments?.filter((p) => p.status === "succeeded") ?? [];
      const revenueCents = successPayments.reduce((s, p) => s + p.amount, 0);
      const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
      const todayRevenueCents = successPayments
        .filter((p) => new Date(p.created_at) >= todayStart)
        .reduce((s, p) => s + p.amount, 0);

      const days: ChartPoint[] = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
        const next = new Date(d); next.setDate(d.getDate() + 1);
        const cents = successPayments
          .filter((p) => { const t = new Date(p.created_at); return t >= d && t < next; })
          .reduce((s, p) => s + p.amount, 0);
        days.push({
          date: d.toLocaleDateString(locale, { month: "short", day: "numeric" }),
          revenue: cents / 100,
        });
      }

      // Pipeline / workflow counts
      const leadsList = leads ?? [];
      const projectsList = projects ?? [];
      const ads = leadsList.filter((l) =>
        ["tiktok", "instagram", "facebook", "ads", "ad"].some((s) =>
          (l.source ?? "").toLowerCase().includes(s)
        )
      ).length;
      const depositPending = projectsList.filter((p) => p.status === "awaiting_deposit").length;
      const pendingAssignment = projectsList.filter((p) => p.status === "pending_assignment").length;
      const inProgress = projectsList.filter((p) => p.status === "in_progress").length;
      const inReview = projectsList.filter((p) => p.status === "in_review").length;
      const finalPending = projectsList.filter((p) => p.status === "awaiting_final_payment").length;
      const delivered = projectsList.filter((p) => p.status === "delivered").length;

      setStats({
        totalLeads, newLeads, converted,
        revenueCents, todayRevenueCents,
        conversionRate: totalLeads > 0 ? (converted / totalLeads) * 100 : 0,
      });
      setPipeline({
        ads: ads || totalLeads,
        newLeads,
        depositTotal: depositPending + pendingAssignment + inProgress + inReview + finalPending + delivered,
        depositPaid: pendingAssignment + inProgress + inReview + finalPending + delivered,
        inProgress,
        inReview,
        finalPending,
        delivered,
        reviews: converted,
      });
      setChart(days);
      setActivities((notifs ?? []) as Activity[]);
      setLoading(false);
    })();
  }, [locale, isAdmin, userId, roleLoading]);

  const isFreshStart = isAdmin && !loading
    && stats.totalLeads === 0
    && stats.revenueCents === 0
    && pipeline.depositTotal === 0;

  return (
    <AdminLayout title={t("admin.overview.title")} description={t("admin.overview.desc")}>
      {isFreshStart && (
        <div className="rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-accent/5 to-background p-6 mb-6 shadow-card">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/15 text-primary shrink-0">
              <Sparkles className="h-6 w-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold mb-1">
                {lang === "ar" ? "🚀 الموقع جاهز ومستنّي أول عميل" : "🚀 Your site is live — waiting for the first customer"}
              </h3>
              <p className="text-sm text-muted-foreground mb-3">
                {lang === "ar"
                  ? "كل الأنظمة شغالة (إيميلات، webhooks، تذكيرات تلقائية، إنشاء مشاريع تلقائي). أول lead أو دفعة هتظهر هنا فوراً والإحصائيات هتتعبى تلقائياً."
                  : "All workflows are active (emails, webhooks, auto-reminders, project auto-create). The first lead or payment will appear here and stats will populate automatically."}
              </p>
              <div className="flex flex-wrap gap-2">
                <Link to="/admin/diagnostics"><Button size="sm" variant="outline"><Activity className="h-4 w-4" />{lang === "ar" ? "افتح التشخيص المباشر" : "Open Live Diagnostics"}</Button></Link>
                <Link to="/admin/settings"><Button size="sm" variant="ghost">{lang === "ar" ? "راجع الإعدادات" : "Review settings"}</Button></Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {isAdmin && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
          <StatCard icon={Users} label={t("admin.overview.totalLeads")} value={stats.totalLeads} hint={t("admin.overview.newCount").replace("{n}", String(stats.newLeads))} />
          <StatCard icon={Target} label={t("admin.overview.conversion")} value={`${stats.conversionRate.toFixed(1)}%`} hint={t("admin.overview.convertedCount").replace("{n}", String(stats.converted))} />
          <StatCard icon={DollarSign} label={t("admin.overview.revenueToday")} value={`$${(stats.todayRevenueCents / 100).toFixed(2)}`} />
          <StatCard icon={TrendingUp} label={t("admin.overview.totalRevenue")} value={`$${(stats.revenueCents / 100).toFixed(2)}`} />
        </div>
      )}

      {/* Team workflow pipeline */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-card mb-6">
        <h3 className="mb-6 text-lg font-bold">{t("admin.workflow.pipelineTitle")}</h3>
        <div className="overflow-x-auto pb-2">
          <div className="flex items-center gap-2 min-w-max">
            {[
              { key: "ads", icon: Megaphone, count: pipeline.ads, color: "from-pink-500/20 to-rose-500/10 text-pink-500", link: isAdmin ? "/admin/leads" : "/admin/workflow" },
              { key: "form", icon: FileEdit, count: pipeline.newLeads, color: "from-blue-500/20 to-cyan-500/10 text-blue-500", link: isAdmin ? "/admin/leads" : "/admin/workflow" },
              { key: "deposit", icon: CreditCard, count: pipeline.depositTotal, color: "from-amber-500/20 to-yellow-500/10 text-amber-500", link: isAdmin ? "/admin/payments" : "/admin/workflow" },
              { key: "assign", icon: ListChecks, count: pipeline.depositPaid, color: "from-violet-500/20 to-purple-500/10 text-violet-500", link: "/admin/projects" },
              { key: "execute", icon: Hammer, count: pipeline.inProgress, color: "from-orange-500/20 to-red-500/10 text-orange-500", link: "/admin/projects" },
              { key: "review", icon: Eye, count: pipeline.inReview, color: "from-teal-500/20 to-emerald-500/10 text-teal-500", link: "/admin/projects" },
              { key: "final", icon: Wallet, count: pipeline.finalPending, color: "from-amber-500/20 to-orange-500/10 text-amber-600", link: isAdmin ? "/admin/payments" : "/admin/workflow" },
              { key: "delivery", icon: PackageCheck, count: pipeline.delivered, color: "from-green-500/20 to-emerald-500/10 text-green-500", link: "/admin/projects" },
              { key: "reviewStar", icon: Star, count: pipeline.reviews, color: "from-yellow-500/20 to-amber-500/10 text-yellow-500", link: isAdmin ? "/admin/analytics" : "/admin/workflow" },
            ].map((stage, idx, arr) => (
              <div key={stage.key} className="flex items-center">
                <Link to={stage.link} className="flex flex-col items-center gap-2 px-3 group">
                  <div className={`grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br ${stage.color} ring-4 ring-background transition-transform group-hover:scale-105`}>
                    <stage.icon className="h-6 w-6" />
                  </div>
                  <div className="text-xs font-semibold text-center max-w-[100px]">
                    {t(`admin.workflow.stage.${stage.key}.title`)}
                  </div>
                  <div className="text-lg font-extrabold text-primary">
                    {loading ? "—" : stage.count}
                  </div>
                </Link>
                {idx < arr.length - 1 && (
                  <div className="h-0.5 w-8 bg-gradient-to-r from-border to-border/30" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {isAdmin && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-2xl bg-card border border-border p-6 shadow-card">
            <h3 className="font-bold mb-4">{t("admin.overview.revenueChart")}</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px" }} />
                  <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
            <h3 className="font-bold mb-4">{t("admin.overview.recent")}</h3>
            {loading ? (
              <p className="text-sm text-muted-foreground">{t("admin.loading")}</p>
            ) : activities.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("admin.overview.noActivity")}</p>
            ) : (
              <ul className="space-y-3">
                {activities.map((a) => (
                  <li key={a.id} className="flex gap-3 items-start">
                    <div className={`mt-1 h-2 w-2 rounded-full ${a.type === "new_payment" ? "bg-primary" : "bg-secondary"}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{a.title}</p>
                      {a.body && <p className="text-xs text-muted-foreground truncate">{a.body}</p>}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(a.created_at).toLocaleString(locale)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

function StatCard({
  icon: Icon, label, value, hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl bg-card border border-border p-5 shadow-card">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="text-2xl lg:text-3xl font-bold">{value}</div>
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}
