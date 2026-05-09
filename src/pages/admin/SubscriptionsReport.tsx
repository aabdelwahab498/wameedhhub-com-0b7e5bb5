import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { Download, RefreshCw, TrendingUp, Users, AlertCircle, Calendar } from "lucide-react";

interface OrderRow {
  id: string;
  client_email: string;
  client_name: string | null;
  status: string;
  monthly_amount_cents: number;
  total_amount_cents: number;
  currency: string;
  created_at: string;
  next_renewal_at: string | null;
  cancelled_at: string | null;
  activated_at: string | null;
}

const fmtMoney = (cents: number, cur: string) =>
  `${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${cur}`;

export default function AdminSubscriptionsReport() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("subscription_orders")
      .select("id, client_email, client_name, status, monthly_amount_cents, total_amount_cents, currency, created_at, next_renewal_at, cancelled_at, activated_at")
      .order("created_at", { ascending: false })
      .limit(2000);
    setRows((data ?? []) as OrderRow[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => {
    const now = Date.now();
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    const prevMonthStart = new Date(monthStart); prevMonthStart.setMonth(prevMonthStart.getMonth() - 1);
    const next30 = now + 30 * 86400000;

    const active = rows.filter((r) => r.status === "active");
    const byCurrency: Record<string, number> = {};
    active.forEach((r) => { byCurrency[r.currency] = (byCurrency[r.currency] ?? 0) + r.monthly_amount_cents; });

    const newThisMonth = rows.filter((r) => new Date(r.created_at).getTime() >= monthStart.getTime()).length;
    const cancelledThisMonth = rows.filter((r) => r.cancelled_at && new Date(r.cancelled_at).getTime() >= monthStart.getTime()).length;
    const activeStartOfMonth = rows.filter((r) =>
      r.activated_at && new Date(r.activated_at).getTime() < monthStart.getTime() &&
      (!r.cancelled_at || new Date(r.cancelled_at).getTime() >= monthStart.getTime())
    ).length;
    const churn = activeStartOfMonth > 0 ? (cancelledThisMonth / activeStartOfMonth) * 100 : 0;

    const upcomingRenewals = rows.filter((r) =>
      r.status === "active" && r.next_renewal_at &&
      new Date(r.next_renewal_at).getTime() <= next30 &&
      new Date(r.next_renewal_at).getTime() >= now
    );
    const revenueThisMonth: Record<string, number> = {};
    rows.filter((r) => r.activated_at && new Date(r.activated_at).getTime() >= monthStart.getTime())
      .forEach((r) => { revenueThisMonth[r.currency] = (revenueThisMonth[r.currency] ?? 0) + r.total_amount_cents; });

    return { active: active.length, mrr: byCurrency, newThisMonth, cancelledThisMonth, churn, upcomingRenewals, revenueThisMonth };
  }, [rows]);

  const exportCsv = () => {
    const head = ["id", "client_email", "client_name", "status", "currency", "monthly_amount", "total_amount", "next_renewal_at", "created_at"];
    const lines = [head.join(",")];
    rows.forEach((r) => {
      lines.push([r.id, r.client_email, r.client_name ?? "", r.status, r.currency, (r.monthly_amount_cents / 100).toFixed(2), (r.total_amount_cents / 100).toFixed(2), r.next_renewal_at ?? "", r.created_at]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
    });
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `subscriptions-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout
      title={ar ? "تقرير الاشتراكات والتجديدات" : "Subscriptions Report"}
      description={ar ? "MRR، التجديدات القادمة، نسبة الـ churn، والإيرادات" : "MRR, upcoming renewals, churn, revenue"}
      actions={
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" /></Button>
          <Button size="sm" variant="outline" onClick={exportCsv}><Download className="h-4 w-4" />{ar ? "تصدير CSV" : "Export CSV"}</Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Users className="h-3.5 w-3.5" />{ar ? "اشتراكات نشطة" : "Active"}</div>
          <div className="text-2xl font-bold mt-1">{stats.active}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><TrendingUp className="h-3.5 w-3.5" />MRR</div>
          <div className="text-sm font-semibold mt-1 space-y-0.5">
            {Object.keys(stats.mrr).length === 0 ? <span className="text-muted-foreground">—</span> :
              Object.entries(stats.mrr).map(([c, v]) => <div key={c}>{fmtMoney(v, c)}</div>)}
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Calendar className="h-3.5 w-3.5" />{ar ? "تجديدات خلال 30 يوم" : "Renewals (30d)"}</div>
          <div className="text-2xl font-bold mt-1">{stats.upcomingRenewals.length}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><AlertCircle className="h-3.5 w-3.5" />{ar ? "نسبة الإلغاء (الشهر)" : "Churn (month)"}</div>
          <div className="text-2xl font-bold mt-1">{stats.churn.toFixed(1)}%</div>
          <div className="text-[10px] text-muted-foreground mt-1">
            {stats.newThisMonth} {ar ? "جديد" : "new"} · {stats.cancelledThisMonth} {ar ? "ملغي" : "cancelled"}
          </div>
        </Card>
      </div>

      <Card className="p-4 mb-6">
        <div className="font-semibold mb-3">{ar ? "إيرادات الشهر الحالي" : "Revenue this month"}</div>
        {Object.keys(stats.revenueThisMonth).length === 0 ? (
          <div className="text-sm text-muted-foreground">{ar ? "لا توجد بيانات" : "No data"}</div>
        ) : (
          <div className="flex gap-3 flex-wrap">
            {Object.entries(stats.revenueThisMonth).map(([c, v]) => (
              <Badge key={c} variant="secondary" className="text-sm">{fmtMoney(v, c)}</Badge>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-4">
        <div className="font-semibold mb-3">{ar ? "أقرب 30 تجديد" : "Next 30 renewals"}</div>
        <div className="space-y-1.5 text-sm">
          {stats.upcomingRenewals.slice(0, 30).map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 border-b border-border/50 py-1.5">
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate">{r.client_name || r.client_email}</div>
                <div className="text-xs text-muted-foreground truncate">{r.client_email}</div>
              </div>
              <div className="text-xs text-muted-foreground">{new Date(r.next_renewal_at!).toLocaleDateString(ar ? "ar-EG" : undefined)}</div>
              <div className="text-sm font-semibold">{fmtMoney(r.monthly_amount_cents, r.currency)}</div>
            </div>
          ))}
          {stats.upcomingRenewals.length === 0 && <div className="text-muted-foreground text-xs">{ar ? "لا توجد تجديدات قريبة" : "No upcoming renewals"}</div>}
        </div>
      </Card>
    </AdminLayout>
  );
}
