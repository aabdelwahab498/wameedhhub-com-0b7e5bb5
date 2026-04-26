import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

interface Lead { status: string; source: string | null; created_at: string; }
interface Payment { amount: number; status: string; created_at: string; }

const FUNNEL_ORDER = ["new", "contacted", "converted", "lost"];
const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(var(--accent))", "hsl(var(--muted-foreground))"];

export default function AdminAnalytics() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  useEffect(() => {
    Promise.all([
      supabase.from("leads").select("status,source,created_at"),
      supabase.from("payments").select("amount,status,created_at"),
    ]).then(([l, p]) => {
      setLeads((l.data ?? []) as Lead[]);
      setPayments((p.data ?? []) as Payment[]);
    });
  }, []);

  const funnelData = FUNNEL_ORDER.map((s) => ({
    stage: s.charAt(0).toUpperCase() + s.slice(1),
    count: leads.filter((l) => l.status === s).length,
  }));

  const sourceMap = new Map<string, number>();
  for (const l of leads) {
    const k = l.source || "unknown";
    sourceMap.set(k, (sourceMap.get(k) ?? 0) + 1);
  }
  const sourceData = Array.from(sourceMap.entries()).map(([name, value]) => ({ name, value }));

  // Monthly revenue (last 6 months)
  const monthly: { month: string; revenue: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); d.setHours(0, 0, 0, 0);
    const next = new Date(d); next.setMonth(d.getMonth() + 1);
    const cents = payments
      .filter((p) => p.status === "succeeded")
      .filter((p) => { const t = new Date(p.created_at); return t >= d && t < next; })
      .reduce((s, p) => s + p.amount, 0);
    monthly.push({ month: d.toLocaleDateString(undefined, { month: "short" }), revenue: cents / 100 });
  }

  return (
    <AdminLayout title="Analytics" description="Conversion funnel, revenue trends, and lead sources.">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
          <h3 className="font-bold mb-4">Conversion funnel</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis dataKey="stage" type="category" stroke="hsl(var(--muted-foreground))" fontSize={12} width={90} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px" }} />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
          <h3 className="font-bold mb-4">Monthly revenue</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px" }} />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-border p-6 shadow-card lg:col-span-2">
          <h3 className="font-bold mb-4">Leads by source</h3>
          {sourceData.length === 0 ? (
            <p className="text-sm text-muted-foreground">No leads yet.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sourceData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                    {sourceData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Legend />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
