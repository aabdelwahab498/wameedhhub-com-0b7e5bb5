import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from "recharts";
import { DollarSign, TrendingUp, Users, ShoppingCart, Loader2, Crown } from "lucide-react";

interface Analytics {
  mrr_cents: number;
  arr_cents: number;
  total_revenue_cents: number;
  active_subscriptions: number;
  pending_orders: number;
  total_orders: number;
  conversion_rate: number;
  monthly_revenue: { month: string; revenue_cents: number; invoice_count: number }[];
  top_customers: { client_email: string; client_name: string | null; total_spent_cents: number; invoice_count: number }[];
  top_plans: { plan_name: string; subs_count: number; mrr_cents: number }[];
  markets_distribution: { market_name: string; market_code: string; subs_count: number; mrr_cents: number }[];
}

const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(var(--accent))", "#10b981", "#f59e0b", "#ef4444"];

export default function AdminAnalytics() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const locale = ar ? "ar-EG" : undefined;
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data, error } = await supabase.rpc("admin_revenue_analytics");
      if (!error && data) setData(data as unknown as Analytics);
      setLoading(false);
    })();
  }, []);

  const fmt = (cents: number) => `$${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

  if (loading) {
    return (
      <AdminLayout title={ar ? "التحليلات" : "Analytics"} description={ar ? "أرقام الإيرادات والاشتراكات" : "Revenue & subscription insights"}>
        <div className="p-12 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" /></div>
      </AdminLayout>
    );
  }

  if (!data) {
    return (
      <AdminLayout title={ar ? "التحليلات" : "Analytics"} description="">
        <Card className="p-12 text-center text-muted-foreground">{ar ? "لا توجد بيانات بعد" : "No data yet"}</Card>
      </AdminLayout>
    );
  }

  const monthlyChart = (data.monthly_revenue ?? []).map((m) => ({
    month: m.month,
    revenue: m.revenue_cents / 100,
    invoices: m.invoice_count,
  }));

  const marketsPie = (data.markets_distribution ?? []).map((m) => ({ name: m.market_name, value: m.subs_count }));

  return (
    <AdminLayout
      title={ar ? "Revenue Analytics" : "Revenue Analytics"}
      description={ar ? "نظرة شاملة على الإيرادات والعملاء" : "Complete view of revenue and customers"}
    >
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground font-medium">MRR</span>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
            <div className="text-3xl font-extrabold text-primary">{fmt(data.mrr_cents)}</div>
            <div className="text-xs text-muted-foreground mt-1">{ar ? "إيراد شهري متكرر" : "Monthly recurring"}</div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground font-medium">ARR</span>
              <DollarSign className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="text-3xl font-extrabold">{fmt(data.arr_cents)}</div>
            <div className="text-xs text-muted-foreground mt-1">{ar ? "إيراد سنوي متوقع" : "Annual recurring"}</div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground font-medium">{ar ? "إجمالي الإيرادات" : "Total revenue"}</span>
              <DollarSign className="h-4 w-4 text-amber-600" />
            </div>
            <div className="text-3xl font-extrabold">{fmt(data.total_revenue_cents)}</div>
            <div className="text-xs text-muted-foreground mt-1">{ar ? "كل الفواتير" : "All invoices"}</div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground font-medium">{ar ? "اشتراكات نشطة" : "Active subs"}</span>
              <Users className="h-4 w-4 text-blue-600" />
            </div>
            <div className="text-3xl font-extrabold">{data.active_subscriptions}</div>
            <div className="text-xs text-muted-foreground mt-1">
              {ar ? "Conversion: " : "Conversion: "}{data.conversion_rate}%
            </div>
          </Card>
        </div>

        <Tabs defaultValue="revenue" className="space-y-4">
          <TabsList>
            <TabsTrigger value="revenue">{ar ? "الإيرادات" : "Revenue"}</TabsTrigger>
            <TabsTrigger value="customers">{ar ? "العملاء" : "Customers"}</TabsTrigger>
            <TabsTrigger value="plans">{ar ? "الباقات والأسواق" : "Plans & Markets"}</TabsTrigger>
          </TabsList>

          <TabsContent value="revenue" className="space-y-4">
            <Card className="p-6">
              <h3 className="font-bold mb-4">{ar ? "الإيرادات الشهرية (آخر 6 شهور)" : "Monthly revenue (last 6 months)"}</h3>
              {monthlyChart.length === 0 ? (
                <p className="text-sm text-muted-foreground py-12 text-center">{ar ? "لا توجد فواتير بعد" : "No invoices yet"}</p>
              ) : (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyChart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px" }} formatter={(v: number) => `$${v.toLocaleString()}`} />
                      <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <div className="grid sm:grid-cols-3 gap-4">
              <Card className="p-5">
                <div className="text-xs text-muted-foreground">{ar ? "إجمالي الطلبات" : "Total orders"}</div>
                <div className="text-2xl font-bold mt-1">{data.total_orders}</div>
              </Card>
              <Card className="p-5">
                <div className="text-xs text-muted-foreground">{ar ? "بانتظار الدفع/المراجعة" : "Pending"}</div>
                <div className="text-2xl font-bold mt-1 text-amber-600">{data.pending_orders}</div>
              </Card>
              <Card className="p-5">
                <div className="text-xs text-muted-foreground">{ar ? "معدل التحويل" : "Conversion rate"}</div>
                <div className="text-2xl font-bold mt-1 text-emerald-600">{data.conversion_rate}%</div>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="customers">
            <Card className="p-6">
              <h3 className="font-bold mb-4 flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-500" />
                {ar ? "أكثر العملاء إنفاقاً" : "Top spending customers"}
              </h3>
              {(data.top_customers ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">{ar ? "لا يوجد بيانات بعد" : "No data yet"}</p>
              ) : (
                <div className="space-y-2">
                  {data.top_customers.map((c, i) => (
                    <div key={c.client_email} className="flex items-center gap-3 p-3 rounded-lg border border-border">
                      <div className="grid h-9 w-9 place-items-center rounded-full bg-primary/10 text-primary font-bold">{i + 1}</div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate">{c.client_name || c.client_email}</div>
                        <div className="text-xs text-muted-foreground truncate">{c.client_email}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-primary">{fmt(c.total_spent_cents)}</div>
                        <div className="text-xs text-muted-foreground">{c.invoice_count} {ar ? "فاتورة" : "invoices"}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="plans" className="space-y-4">
            <div className="grid lg:grid-cols-2 gap-4">
              <Card className="p-6">
                <h3 className="font-bold mb-4">{ar ? "أفضل الباقات" : "Top plans"}</h3>
                {(data.top_plans ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">{ar ? "لا يوجد اشتراكات نشطة" : "No active subscriptions"}</p>
                ) : (
                  <div className="space-y-3">
                    {data.top_plans.map((p) => (
                      <div key={p.plan_name} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                        <div>
                          <div className="font-semibold">{p.plan_name}</div>
                          <div className="text-xs text-muted-foreground">{p.subs_count} {ar ? "مشترك" : "subscribers"}</div>
                        </div>
                        <Badge variant="secondary" className="font-bold">{fmt(p.mrr_cents)}/mo</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-6">
                <h3 className="font-bold mb-4">{ar ? "توزيع الأسواق" : "Markets distribution"}</h3>
                {marketsPie.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">{ar ? "لا يوجد بيانات" : "No data"}</p>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={marketsPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                          {marketsPie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Legend />
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </Card>
            </div>

            <Card className="p-6">
              <h3 className="font-bold mb-4">{ar ? "تفاصيل الأسواق" : "Markets breakdown"}</h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(data.markets_distribution ?? []).map((m) => (
                  <div key={m.market_code} className="p-4 rounded-lg border border-border">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold">{m.market_name}</span>
                      <Badge variant="outline">{m.market_code}</Badge>
                    </div>
                    <div className="text-2xl font-bold">{m.subs_count}</div>
                    <div className="text-xs text-muted-foreground">{fmt(m.mrr_cents)} MRR</div>
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
