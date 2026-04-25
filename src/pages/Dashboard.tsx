import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { LogOut, Users, TrendingUp, DollarSign, UserCheck, ShieldAlert } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type LeadStatus = "new" | "contacted" | "converted" | "lost";

interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string | null;
  status: LeadStatus;
  created_at: string;
}

interface Payment {
  id: string;
  customer_email: string;
  plan_name: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
}

const statusColors: Record<LeadStatus, string> = {
  new: "bg-secondary/20 text-secondary border-secondary/30",
  contacted: "bg-primary/20 text-primary border-primary/30",
  converted: "bg-accent/20 text-accent border-accent/30",
  lost: "bg-muted text-muted-foreground border-border",
};

const Dashboard = () => {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) {
        navigate("/auth", { replace: true });
        return;
      }
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", sess.session.user.id);
      const admin = roles?.some((r) => r.role === "admin") ?? false;
      setIsAdmin(admin);
      setCheckingAuth(false);

      if (admin) {
        await Promise.all([loadLeads(), loadPayments()]);
      }
      setLoading(false);
    };
    init();
  }, [navigate]);

  const loadLeads = async () => {
    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error(error.message);
      return;
    }
    setLeads(data as Lead[]);
  };

  const loadPayments = async () => {
    const { data, error } = await supabase
      .from("payments")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) return;
    setPayments(data as Payment[]);
  };

  const updateStatus = async (id: string, status: LeadStatus) => {
    const { error } = await supabase.from("leads").update({ status }).eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
    toast.success("Status updated");
  };

  const stats = useMemo(() => {
    const total = leads.length;
    const newCount = leads.filter((l) => l.status === "new").length;
    const converted = leads.filter((l) => l.status === "converted").length;
    const revenue = payments
      .filter((p) => p.status === "succeeded")
      .reduce((sum, p) => sum + p.amount, 0);
    return { total, newCount, converted, revenue };
  }, [leads, payments]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/", { replace: true });
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen grid place-items-center text-muted-foreground">Loading…</div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-10">
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <h1 className="text-3xl lg:text-4xl font-bold">{t("dash.title")}</h1>
          <Button variant="ghost" onClick={handleSignOut}>
            <LogOut />
            {t("auth.signOut")}
          </Button>
        </div>

        {!isAdmin ? (
          <div className="rounded-2xl bg-card border border-border p-8 text-center">
            <ShieldAlert className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-lg">{t("dash.notAdmin")}</p>
          </div>
        ) : loading ? (
          <div className="text-muted-foreground">Loading…</div>
        ) : (
          <>
            {/* Stat cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
              <StatCard icon={Users} label={t("dash.totalLeads")} value={stats.total} tone="primary" />
              <StatCard icon={UserCheck} label={t("dash.newLeads")} value={stats.newCount} tone="secondary" />
              <StatCard icon={TrendingUp} label={t("dash.converted")} value={stats.converted} tone="accent" />
              <StatCard icon={DollarSign} label={t("dash.revenue")} value={`$${(stats.revenue / 100).toFixed(2)}`} tone="primary" />
            </div>

            {/* Leads table */}
            <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
              <div className="p-6 border-b border-border">
                <h2 className="text-xl font-bold">{t("dash.leads")}</h2>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leads.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          No leads yet.
                        </TableCell>
                      </TableRow>
                    ) : (
                      leads.map((l) => (
                        <TableRow key={l.id}>
                          <TableCell className="font-medium">{l.name}</TableCell>
                          <TableCell>{l.email}</TableCell>
                          <TableCell>{l.phone || "—"}</TableCell>
                          <TableCell>
                            <Select value={l.status} onValueChange={(v) => updateStatus(l.id, v as LeadStatus)}>
                              <SelectTrigger className={`w-36 border ${statusColors[l.status]}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="new">{t("dash.status.new")}</SelectItem>
                                <SelectItem value="contacted">{t("dash.status.contacted")}</SelectItem>
                                <SelectItem value="converted">{t("dash.status.converted")}</SelectItem>
                                <SelectItem value="lost">{t("dash.status.lost")}</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {new Date(l.created_at).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Payments table */}
            {payments.length > 0 && (
              <div className="mt-10 rounded-2xl bg-card border border-border shadow-card overflow-hidden">
                <div className="p-6 border-b border-border">
                  <h2 className="text-xl font-bold">{t("dash.payments")}</h2>
                </div>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Email</TableHead>
                        <TableHead>Plan</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell>{p.customer_email}</TableCell>
                          <TableCell>{p.plan_name}</TableCell>
                          <TableCell>${(p.amount / 100).toFixed(2)} {p.currency.toUpperCase()}</TableCell>
                          <TableCell>
                            <Badge variant={p.status === "succeeded" ? "default" : "secondary"}>
                              {p.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {new Date(p.created_at).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

const StatCard = ({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  tone: "primary" | "secondary" | "accent";
}) => {
  const toneClasses = {
    primary: "bg-primary/10 text-primary",
    secondary: "bg-secondary/15 text-secondary",
    accent: "bg-accent/15 text-accent",
  };
  return (
    <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className={`grid h-9 w-9 place-items-center rounded-lg ${toneClasses[tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="text-3xl font-bold">{value}</div>
    </div>
  );
};

export default Dashboard;
