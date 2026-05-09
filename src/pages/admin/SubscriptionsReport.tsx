import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { Download, RefreshCw, TrendingUp, Users, AlertCircle, Calendar, FileText } from "lucide-react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, Legend,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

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

  // MRR trend (last 6 months) — sum of monthly_amount of subs active at end of each month
  const mrrTrend = useMemo(() => {
    const months: { label: string; date: Date }[] = [];
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i + 1, 0); // last day of month
      months.push({
        label: d.toLocaleDateString(ar ? "ar-EG" : "en-US", { month: "short", year: "2-digit" }),
        date: d,
      });
    }
    return months.map(({ label, date }) => {
      const ts = date.getTime();
      const active = rows.filter((r) =>
        r.activated_at && new Date(r.activated_at).getTime() <= ts &&
        (!r.cancelled_at || new Date(r.cancelled_at).getTime() > ts)
      );
      const total = active.reduce((s, r) => s + (r.monthly_amount_cents ?? 0), 0) / 100;
      return { month: label, mrr: Math.round(total) };
    });
  }, [rows, ar]);

  // Renewals per day for next 30 days
  const renewalsPerDay = useMemo(() => {
    const buckets: Record<string, number> = {};
    const now = new Date(); now.setHours(0, 0, 0, 0);
    for (let i = 0; i < 30; i++) {
      const d = new Date(now.getTime() + i * 86400000);
      buckets[d.toISOString().slice(0, 10)] = 0;
    }
    rows.forEach((r) => {
      if (r.status !== "active" || !r.next_renewal_at) return;
      const k = r.next_renewal_at.slice(0, 10);
      if (k in buckets) buckets[k]++;
    });
    return Object.entries(buckets).map(([day, count]) => ({
      day: day.slice(5), // MM-DD
      count,
    }));
  }, [rows]);

  const exportCsv = () => {
    const head = ["id", "client_email", "client_name", "status", "currency", "monthly_amount", "total_amount", "next_renewal_at", "created_at"];
    const lines = [head.join(",")];
    rows.forEach((r) => {
      lines.push([r.id, r.client_email, r.client_name ?? "", r.status, r.currency, (r.monthly_amount_cents / 100).toFixed(2), (r.total_amount_cents / 100).toFixed(2), r.next_renewal_at ?? "", r.created_at]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
    });
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `subscriptions-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    const today = new Date().toLocaleDateString("en-GB");
    doc.setFontSize(16);
    doc.text("Subscriptions Report", 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${today}`, 14, 24);

    // KPIs
    doc.setTextColor(0);
    doc.setFontSize(11);
    let y = 34;
    doc.text(`Active subscriptions: ${stats.active}`, 14, y); y += 6;
    doc.text(`New this month: ${stats.newThisMonth}`, 14, y); y += 6;
    doc.text(`Cancelled this month: ${stats.cancelledThisMonth}`, 14, y); y += 6;
    doc.text(`Churn rate: ${stats.churn.toFixed(1)}%`, 14, y); y += 6;
    doc.text(`Upcoming renewals (30d): ${stats.upcomingRenewals.length}`, 14, y); y += 8;

    const mrrLines = Object.entries(stats.mrr).map(([c, v]) => `${(v / 100).toLocaleString()} ${c}`);
    doc.text(`MRR: ${mrrLines.join(" / ") || "—"}`, 14, y); y += 8;

    // MRR trend table
    autoTable(doc, {
      startY: y,
      head: [["Month", "MRR"]],
      body: mrrTrend.map((m) => [m.month, m.mrr.toLocaleString()]),
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 9 },
    });

    // Renewals table
    autoTable(doc, {
      head: [["Client", "Email", "Renewal date", "Amount"]],
      body: stats.upcomingRenewals.slice(0, 50).map((r) => [
        r.client_name ?? "—",
        r.client_email,
        r.next_renewal_at ? new Date(r.next_renewal_at).toLocaleDateString("en-GB") : "—",
        `${(r.monthly_amount_cents / 100).toFixed(2)} ${r.currency}`,
      ]),
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 9 },
    });

    doc.save(`subscriptions-report-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <AdminLayout
      title={ar ? "تقرير الاشتراكات والتجديدات" : "Subscriptions Report"}
      description={ar ? "MRR، التجديدات القادمة، نسبة الـ churn، والإيرادات" : "MRR, upcoming renewals, churn, revenue"}
      actions={
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" /></Button>
          <Button size="sm" variant="outline" onClick={exportCsv}><Download className="h-4 w-4" />CSV</Button>
          <Button size="sm" variant="outline" onClick={exportPdf}><FileText className="h-4 w-4" />PDF</Button>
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

      {/* MRR Trend */}
      <Card className="p-4 mb-6">
        <div className="font-semibold mb-3">{ar ? "اتجاه MRR — آخر 6 شهور" : "MRR Trend — last 6 months"}</div>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={mrrTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
            <Legend />
            <Line type="monotone" dataKey="mrr" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Renewals per day */}
      <Card className="p-4 mb-6">
        <div className="font-semibold mb-3">{ar ? "تجديدات يومية — 30 يوم القادمة" : "Renewals per day — next 30 days"}</div>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={renewalsPerDay} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} interval={2} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
            <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
            <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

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
