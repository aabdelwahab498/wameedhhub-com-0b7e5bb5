import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { TrendingUp, TrendingDown, DollarSign, Calculator, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface Summary {
  period_month: string;
  revenue_cents: number;
  expenses_cents: number;
  contributions_cents: number;
  net_profit_cents: number;
}

interface Payout {
  id: string;
  user_id: string;
  tasks_completed: number;
  share_percentage: number;
  amount_cents: number;
  currency: string;
  status: "pending" | "paid";
  paid_at: string | null;
}

interface Member { user_id: string; email: string; full_name: string | null }

const monthStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);

export function ProfitsTab() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [period, setPeriod] = useState(monthStart());
  const [summary, setSummary] = useState<Summary | null>(null);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const [{ data: s }, { data: p }, { data: ms }] = await Promise.all([
      supabase.rpc("admin_monthly_finance_summary", { _period_month: period }),
      supabase.from("monthly_profit_distributions").select("*").eq("period_month", period).order("amount_cents", { ascending: false }),
      supabase.rpc("admin_list_team_members"),
    ]);
    setSummary(s as unknown as Summary);
    setPayouts((p ?? []) as Payout[]);
    setMembers(((ms ?? []) as { user_id: string; email: string; full_name: string | null }[]).map((m) => ({
      user_id: m.user_id, email: m.email, full_name: m.full_name,
    })));
  };

  useEffect(() => { load(); }, [period]);

  const memberName = (id: string) => {
    const m = members.find((x) => x.user_id === id);
    return m?.full_name || m?.email || "—";
  };

  const generate = async () => {
    setLoading(true);
    const { error } = await supabase.rpc("admin_generate_monthly_payouts", { _period_month: period });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success(ar ? "تم احتساب الأرباح" : "Payouts computed");
    load();
  };

  const markPaid = async (id: string) => {
    const { error } = await supabase.from("monthly_profit_distributions")
      .update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    load();
  };

  const fmt = (c: number) => `$${(c / 100).toFixed(2)}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold">{ar ? "الأرباح والتوزيعات الشهرية" : "Monthly profits & payouts"}</h3>
          <p className="text-xs text-muted-foreground">
            {ar ? "صافي الربح = الإيرادات − المصروفات. التوزيع حسب المهام المنفذة." :
                  "Net profit = revenue − expenses. Distributed by completed tasks."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input type="month" value={period.slice(0, 7)}
            onChange={(e) => setPeriod(e.target.value + "-01")} className="w-44" />
          <Button onClick={generate} disabled={loading}>
            <Calculator className="h-4 w-4 me-2" />
            {ar ? "احتساب الأرباح" : "Compute payouts"}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={DollarSign} label={ar ? "الإيرادات" : "Revenue"}
          value={fmt(summary?.revenue_cents ?? 0)} tone="success" />
        <Stat icon={TrendingDown} label={ar ? "المصروفات" : "Expenses"}
          value={fmt(summary?.expenses_cents ?? 0)} tone="danger" />
        <Stat icon={DollarSign} label={ar ? "مساهمات الأعضاء" : "Member contributions"}
          value={fmt(summary?.contributions_cents ?? 0)} tone="info" />
        <Stat icon={TrendingUp} label={ar ? "صافي الربح" : "Net profit"}
          value={fmt(summary?.net_profit_cents ?? 0)}
          tone={(summary?.net_profit_cents ?? 0) >= 0 ? "success" : "danger"} />
      </div>

      <div className="rounded-2xl bg-card border border-border overflow-hidden">
        <div className="p-4 border-b border-border">
          <h4 className="font-semibold">{ar ? "حصص الأعضاء" : "Member shares"}</h4>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{ar ? "العضو" : "Member"}</TableHead>
              <TableHead>{ar ? "المهام المنفذة" : "Tasks done"}</TableHead>
              <TableHead>{ar ? "النسبة" : "Share"}</TableHead>
              <TableHead>{ar ? "المبلغ" : "Amount"}</TableHead>
              <TableHead>{ar ? "الحالة" : "Status"}</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payouts.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                {ar ? "اضغط \"احتساب الأرباح\" لتوليد التوزيعات" : "Click \"Compute payouts\" to generate distributions"}
              </TableCell></TableRow>
            ) : payouts.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{memberName(p.user_id)}</TableCell>
                <TableCell className="font-mono">{p.tasks_completed}</TableCell>
                <TableCell className="font-mono">{Number(p.share_percentage).toFixed(2)}%</TableCell>
                <TableCell className="font-mono font-semibold">{fmt(p.amount_cents)}</TableCell>
                <TableCell>
                  <Badge variant={p.status === "paid" ? "default" : "secondary"}>
                    {p.status === "paid" ? (ar ? "مدفوع" : "Paid") : (ar ? "معلق" : "Pending")}
                  </Badge>
                </TableCell>
                <TableCell>
                  {p.status === "pending" && (
                    <Button size="sm" variant="outline" onClick={() => markPaid(p.id)}>
                      <CheckCircle2 className="h-4 w-4 me-1" />{ar ? "تأكيد الدفع" : "Mark paid"}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon, label, value, tone,
}: { icon: React.ComponentType<{ className?: string }>; label: string; value: string;
     tone: "success" | "danger" | "info" }) {
  const toneCls = {
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    danger: "bg-red-500/10 text-red-600 dark:text-red-400",
    info: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  }[tone];
  return (
    <div className="rounded-2xl bg-card border border-border p-5 shadow-card">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
        <div className={`grid h-8 w-8 place-items-center rounded-lg ${toneCls}`}><Icon className="h-4 w-4" /></div>
      </div>
      <div className="text-2xl font-bold font-mono">{value}</div>
    </div>
  );
}
