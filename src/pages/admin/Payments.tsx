import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { CreditCard, DollarSign, CheckCircle2, Clock } from "lucide-react";

interface Payment {
  id: string; customer_email: string; customer_name: string | null;
  plan_name: string; amount: number; currency: string;
  status: "pending" | "succeeded" | "failed" | "refunded"; created_at: string;
}

const statusColors: Record<string, string> = {
  pending: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  succeeded: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  failed: "bg-red-500/15 text-red-700 dark:text-red-300",
  refunded: "bg-muted text-muted-foreground",
};

export default function AdminPayments() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [filter, setFilter] = useState<"all" | Payment["status"]>("all");

  useEffect(() => {
    supabase.from("payments").select("*").order("created_at", { ascending: false })
      .then(({ data }) => setPayments((data ?? []) as Payment[]));
  }, []);

  const stats = useMemo(() => {
    const succeeded = payments.filter((p) => p.status === "succeeded");
    return {
      total: succeeded.reduce((s, p) => s + p.amount, 0),
      count: succeeded.length,
      pending: payments.filter((p) => p.status === "pending").length,
    };
  }, [payments]);

  const filtered = useMemo(
    () => filter === "all" ? payments : payments.filter((p) => p.status === filter),
    [payments, filter],
  );

  return (
    <AdminLayout title="Payments" description="Track transactions and revenue.">
      <div className="grid gap-4 sm:grid-cols-3 mb-6">
        <Stat icon={DollarSign} label="Total revenue" value={`$${(stats.total / 100).toFixed(2)}`} />
        <Stat icon={CheckCircle2} label="Successful payments" value={stats.count} />
        <Stat icon={Clock} label="Pending" value={stats.pending} />
      </div>

      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <div className="p-4 border-b border-border flex justify-between items-center">
          <h3 className="font-bold">Transactions</h3>
          <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="succeeded">Succeeded</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  <CreditCard className="h-10 w-10 mx-auto mb-2 opacity-60" />No transactions.
                </TableCell></TableRow>
              ) : filtered.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="font-medium">{p.customer_name || p.customer_email}</div>
                    {p.customer_name && <div className="text-xs text-muted-foreground">{p.customer_email}</div>}
                  </TableCell>
                  <TableCell>{p.plan_name}</TableCell>
                  <TableCell className="font-mono">${(p.amount / 100).toFixed(2)} {p.currency.toUpperCase()}</TableCell>
                  <TableCell><Badge className={statusColors[p.status]}>{p.status}</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </AdminLayout>
  );
}

function Stat({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-5 shadow-card">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></div>
      </div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  );
}
