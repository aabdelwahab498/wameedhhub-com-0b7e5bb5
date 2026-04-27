import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Wallet, Calendar } from "lucide-react";

interface MyPayout {
  period_month: string;
  tasks_completed: number;
  share_percentage: number;
  amount_cents: number;
  currency: string;
  status: "pending" | "paid";
}
interface MyContribution {
  period_month: string;
  contribution_type: "subscription" | "voluntary";
  amount_cents: number;
  currency: string;
  status: "pending" | "paid" | "waived";
}

export function MyEarningsCard() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [payouts, setPayouts] = useState<MyPayout[]>([]);
  const [contribs, setContribs] = useState<MyContribution[]>([]);

  useEffect(() => {
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      const uid = sess.session?.user.id;
      if (!uid) return;
      const [{ data: ps }, { data: cs }] = await Promise.all([
        supabase.from("monthly_profit_distributions").select("*")
          .eq("user_id", uid).order("period_month", { ascending: false }).limit(6),
        supabase.from("member_contributions").select("*")
          .eq("user_id", uid).order("period_month", { ascending: false }).limit(6),
      ]);
      setPayouts((ps ?? []) as MyPayout[]);
      setContribs((cs ?? []) as MyContribution[]);
    })();
  }, []);

  const totalEarned = payouts.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount_cents, 0);
  const pendingEarned = payouts.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount_cents, 0);
  const totalContrib = contribs.filter((c) => c.status === "paid").reduce((s, c) => s + c.amount_cents, 0);
  const fmt = (c: number) => `$${(c / 100).toFixed(2)}`;
  const monthLabel = (d: string) => new Date(d).toLocaleDateString(ar ? "ar-EG" : undefined, { month: "long", year: "numeric" });

  return (
    <div className="rounded-2xl border border-border bg-card p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold flex items-center gap-2">
          <Wallet className="h-4 w-4" />
          {ar ? "أرباحي ومساهماتي" : "My earnings & contributions"}
        </h3>
      </div>

      <div className="grid sm:grid-cols-3 gap-3 mb-5">
        <div className="rounded-lg bg-emerald-500/5 border border-emerald-500/20 p-3">
          <div className="text-xs text-muted-foreground mb-1">{ar ? "إجمالي ما استلمته" : "Total received"}</div>
          <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">{fmt(totalEarned)}</div>
        </div>
        <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-3">
          <div className="text-xs text-muted-foreground mb-1">{ar ? "قيد الصرف" : "Pending payout"}</div>
          <div className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400">{fmt(pendingEarned)}</div>
        </div>
        <div className="rounded-lg bg-blue-500/5 border border-blue-500/20 p-3">
          <div className="text-xs text-muted-foreground mb-1">{ar ? "إجمالي مساهماتي" : "Total contributed"}</div>
          <div className="text-xl font-bold font-mono text-blue-600 dark:text-blue-400">{fmt(totalContrib)}</div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div>
          <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2 flex items-center gap-2">
            <TrendingUp className="h-3.5 w-3.5" />
            {ar ? "آخر التوزيعات" : "Recent payouts"}
          </h4>
          {payouts.length === 0 ? (
            <p className="text-xs text-muted-foreground">{ar ? "لا توجد توزيعات بعد" : "No payouts yet"}</p>
          ) : (
            <ul className="space-y-2">
              {payouts.map((p, i) => (
                <li key={i} className="flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium flex items-center gap-1.5">
                      <Calendar className="h-3 w-3 text-muted-foreground" />
                      {monthLabel(p.period_month)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {p.tasks_completed} {ar ? "مهمة" : "tasks"} • {Number(p.share_percentage).toFixed(1)}%
                    </div>
                  </div>
                  <div className="text-end">
                    <div className="font-mono font-semibold">{fmt(p.amount_cents)}</div>
                    <Badge variant={p.status === "paid" ? "default" : "secondary"} className="text-[10px]">
                      {p.status === "paid" ? (ar ? "مدفوع" : "Paid") : (ar ? "معلق" : "Pending")}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2 flex items-center gap-2">
            <Wallet className="h-3.5 w-3.5" />
            {ar ? "آخر المساهمات" : "Recent contributions"}
          </h4>
          {contribs.length === 0 ? (
            <p className="text-xs text-muted-foreground">{ar ? "لا توجد مساهمات بعد" : "No contributions yet"}</p>
          ) : (
            <ul className="space-y-2">
              {contribs.map((c, i) => (
                <li key={i} className="flex items-center justify-between text-sm">
                  <div>
                    <div className="font-medium flex items-center gap-1.5">
                      <Calendar className="h-3 w-3 text-muted-foreground" />
                      {monthLabel(c.period_month)}
                    </div>
                    <div className="text-xs text-muted-foreground capitalize">{c.contribution_type}</div>
                  </div>
                  <div className="text-end">
                    <div className="font-mono font-semibold">{fmt(c.amount_cents)}</div>
                    <Badge variant={c.status === "paid" ? "default" : "secondary"} className="text-[10px]">
                      {c.status === "paid" ? (ar ? "مدفوع" : "Paid") :
                       c.status === "pending" ? (ar ? "معلق" : "Pending") : (ar ? "ملغى" : "Waived")}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
