import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Wallet, Users } from "lucide-react";
import { toast } from "sonner";

interface Member { user_id: string; email: string; full_name: string | null }
interface Subscription { id: string; user_id: string; monthly_amount_cents: number; currency: string; active: boolean }
interface Contribution {
  id: string; user_id: string; contribution_type: "subscription" | "voluntary";
  period_month: string; amount_cents: number; currency: string;
  status: "pending" | "paid" | "waived"; paid_at: string | null;
}

const monthStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);

export function ContributionsTab() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [members, setMembers] = useState<Member[]>([]);
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [contribs, setContribs] = useState<Contribution[]>([]);
  const [period, setPeriod] = useState(monthStart());
  const [subOpen, setSubOpen] = useState(false);
  const [subForm, setSubForm] = useState({ user_id: "", amount: "", currency: "usd" });
  const [contribOpen, setContribOpen] = useState(false);
  const [contribForm, setContribForm] = useState({
    user_id: "", type: "subscription", amount: "", currency: "usd",
    status: "paid" as "paid" | "pending",
  });

  const load = async () => {
    const [{ data: ms }, { data: ss }, { data: cs }] = await Promise.all([
      supabase.rpc("admin_list_team_members"),
      supabase.from("member_monthly_subscriptions").select("*"),
      supabase.from("member_contributions").select("*").eq("period_month", period).order("created_at", { ascending: false }),
    ]);
    setMembers(((ms ?? []) as { user_id: string; email: string; full_name: string | null }[]).map((m) => ({
      user_id: m.user_id, email: m.email, full_name: m.full_name,
    })));
    setSubs((ss ?? []) as Subscription[]);
    setContribs((cs ?? []) as Contribution[]);
  };

  useEffect(() => { load(); }, [period]);

  const memberName = (id: string) => {
    const m = members.find((x) => x.user_id === id);
    return m?.full_name || m?.email || "—";
  };

  const saveSubscription = async () => {
    const cents = Math.round(parseFloat(subForm.amount || "0") * 100);
    if (!subForm.user_id || cents < 0) { toast.error(ar ? "أكمل البيانات" : "Complete the form"); return; }
    const { error } = await supabase.from("member_monthly_subscriptions").upsert({
      user_id: subForm.user_id, monthly_amount_cents: cents, currency: subForm.currency, active: true,
    }, { onConflict: "user_id" });
    if (error) { toast.error(error.message); return; }
    toast.success(ar ? "تم تحديد الاشتراك" : "Subscription saved");
    setSubOpen(false);
    setSubForm({ user_id: "", amount: "", currency: "usd" });
    load();
  };

  const saveContribution = async () => {
    const cents = Math.round(parseFloat(contribForm.amount || "0") * 100);
    if (!contribForm.user_id || cents <= 0) { toast.error(ar ? "أكمل البيانات" : "Complete the form"); return; }
    const { data: sess } = await supabase.auth.getSession();
    const { error } = await supabase.from("member_contributions").insert({
      user_id: contribForm.user_id,
      contribution_type: contribForm.type as "subscription" | "voluntary",
      period_month: period,
      amount_cents: cents,
      currency: contribForm.currency,
      status: contribForm.status,
      paid_at: contribForm.status === "paid" ? new Date().toISOString() : null,
      recorded_by: sess.session?.user.id,
    });
    if (error) { toast.error(error.message); return; }
    toast.success(ar ? "تم التسجيل" : "Recorded");
    setContribOpen(false);
    setContribForm({ user_id: "", type: "subscription", amount: "", currency: "usd", status: "paid" });
    load();
  };

  const markPaid = async (id: string) => {
    const { error } = await supabase.from("member_contributions")
      .update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    load();
  };

  const generateMonthlyDues = async () => {
    const activeSubs = subs.filter((s) => s.active && s.monthly_amount_cents > 0);
    if (activeSubs.length === 0) { toast.error(ar ? "لا توجد اشتراكات نشطة" : "No active subscriptions"); return; }
    const { data: sess } = await supabase.auth.getSession();
    const rows = activeSubs.map((s) => ({
      user_id: s.user_id,
      contribution_type: "subscription" as const,
      period_month: period,
      amount_cents: s.monthly_amount_cents,
      currency: s.currency,
      status: "pending" as const,
      recorded_by: sess.session?.user.id,
    }));
    // skip ones already created for this month
    const existing = new Set(contribs.filter((c) => c.contribution_type === "subscription").map((c) => c.user_id));
    const toInsert = rows.filter((r) => !existing.has(r.user_id));
    if (toInsert.length === 0) { toast.info(ar ? "تم إنشاؤها بالفعل" : "Already generated"); return; }
    const { error } = await supabase.from("member_contributions").insert(toInsert);
    if (error) { toast.error(error.message); return; }
    toast.success(ar ? `تم إنشاء ${toInsert.length} مساهمة` : `Generated ${toInsert.length} entries`);
    load();
  };

  const totalPaid = contribs.filter((c) => c.status === "paid").reduce((s, c) => s + c.amount_cents, 0);
  const totalPending = contribs.filter((c) => c.status === "pending").reduce((s, c) => s + c.amount_cents, 0);

  return (
    <div className="space-y-6">
      {/* Subscriptions section */}
      <div className="rounded-2xl bg-card border border-border p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold flex items-center gap-2"><Users className="h-4 w-4" />
              {ar ? "الاشتراكات الشهرية الثابتة" : "Fixed monthly subscriptions"}</h3>
            <p className="text-xs text-muted-foreground">
              {ar ? "حدّد مبلغاً شهرياً ثابتاً لكل عضو" : "Set a fixed monthly amount per member"}
            </p>
          </div>
          <Dialog open={subOpen} onOpenChange={setSubOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline"><Plus className="h-4 w-4 me-2" />
                {ar ? "ضبط اشتراك" : "Set subscription"}</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{ar ? "اشتراك شهري لعضو" : "Member subscription"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>{ar ? "العضو" : "Member"}</Label>
                  <Select value={subForm.user_id} onValueChange={(v) => setSubForm({ ...subForm, user_id: v })}>
                    <SelectTrigger><SelectValue placeholder={ar ? "اختر عضواً" : "Select member"} /></SelectTrigger>
                    <SelectContent>
                      {members.map((m) => <SelectItem key={m.user_id} value={m.user_id}>{m.full_name || m.email}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>{ar ? "المبلغ الشهري" : "Monthly amount"}</Label>
                    <Input type="number" step="0.01" value={subForm.amount}
                      onChange={(e) => setSubForm({ ...subForm, amount: e.target.value })} />
                  </div>
                  <div>
                    <Label>{ar ? "العملة" : "Currency"}</Label>
                    <Select value={subForm.currency} onValueChange={(v) => setSubForm({ ...subForm, currency: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="usd">USD</SelectItem>
                        <SelectItem value="egp">EGP</SelectItem>
                        <SelectItem value="eur">EUR</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button onClick={saveSubscription} className="w-full">{ar ? "حفظ" : "Save"}</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {subs.length === 0 ? (
            <p className="text-sm text-muted-foreground col-span-full">{ar ? "لم يتم ضبط اشتراكات بعد" : "No subscriptions yet"}</p>
          ) : subs.map((s) => (
            <div key={s.id} className="rounded-lg border border-border p-3">
              <div className="text-sm font-medium">{memberName(s.user_id)}</div>
              <div className="font-mono text-lg">${(s.monthly_amount_cents / 100).toFixed(2)} {s.currency.toUpperCase()}</div>
              <Badge variant={s.active ? "default" : "secondary"}>{s.active ? (ar ? "نشط" : "Active") : (ar ? "متوقف" : "Inactive")}</Badge>
            </div>
          ))}
        </div>
      </div>

      {/* Monthly contributions ledger */}
      <div className="rounded-2xl bg-card border border-border overflow-hidden">
        <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold flex items-center gap-2"><Wallet className="h-4 w-4" />
              {ar ? "سجل المساهمات الشهرية" : "Monthly contributions ledger"}</h3>
            <div className="text-xs text-muted-foreground mt-1">
              {ar ? "مدفوع: " : "Paid: "}<span className="font-mono">${(totalPaid / 100).toFixed(2)}</span>
              {" • "}
              {ar ? "قيد الانتظار: " : "Pending: "}<span className="font-mono">${(totalPending / 100).toFixed(2)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Input type="month" value={period.slice(0, 7)}
              onChange={(e) => setPeriod(e.target.value + "-01")} className="w-44" />
            <Button variant="outline" size="sm" onClick={generateMonthlyDues}>
              {ar ? "إنشاء فواتير الشهر" : "Generate monthly dues"}
            </Button>
            <Dialog open={contribOpen} onOpenChange={setContribOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="h-4 w-4 me-2" />{ar ? "تسجيل دفعة" : "Record payment"}</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{ar ? "تسجيل مساهمة" : "Record contribution"}</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                  <div>
                    <Label>{ar ? "العضو" : "Member"}</Label>
                    <Select value={contribForm.user_id} onValueChange={(v) => setContribForm({ ...contribForm, user_id: v })}>
                      <SelectTrigger><SelectValue placeholder={ar ? "اختر عضواً" : "Select member"} /></SelectTrigger>
                      <SelectContent>
                        {members.map((m) => <SelectItem key={m.user_id} value={m.user_id}>{m.full_name || m.email}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>{ar ? "النوع" : "Type"}</Label>
                      <Select value={contribForm.type} onValueChange={(v) => setContribForm({ ...contribForm, type: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="subscription">{ar ? "اشتراك" : "Subscription"}</SelectItem>
                          <SelectItem value="voluntary">{ar ? "طوعي" : "Voluntary"}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>{ar ? "الحالة" : "Status"}</Label>
                      <Select value={contribForm.status} onValueChange={(v) => setContribForm({ ...contribForm, status: v as "paid" | "pending" })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="paid">{ar ? "مدفوع" : "Paid"}</SelectItem>
                          <SelectItem value="pending">{ar ? "معلق" : "Pending"}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>{ar ? "المبلغ" : "Amount"}</Label>
                      <Input type="number" step="0.01" value={contribForm.amount}
                        onChange={(e) => setContribForm({ ...contribForm, amount: e.target.value })} />
                    </div>
                    <div>
                      <Label>{ar ? "العملة" : "Currency"}</Label>
                      <Select value={contribForm.currency} onValueChange={(v) => setContribForm({ ...contribForm, currency: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="usd">USD</SelectItem>
                          <SelectItem value="egp">EGP</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button onClick={saveContribution} className="w-full">{ar ? "حفظ" : "Save"}</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{ar ? "العضو" : "Member"}</TableHead>
              <TableHead>{ar ? "النوع" : "Type"}</TableHead>
              <TableHead>{ar ? "المبلغ" : "Amount"}</TableHead>
              <TableHead>{ar ? "الحالة" : "Status"}</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contribs.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                {ar ? "لا توجد مساهمات لهذا الشهر" : "No contributions for this month"}
              </TableCell></TableRow>
            ) : contribs.map((c) => (
              <TableRow key={c.id}>
                <TableCell>{memberName(c.user_id)}</TableCell>
                <TableCell><span className="text-xs uppercase">{c.contribution_type}</span></TableCell>
                <TableCell className="font-mono">${(c.amount_cents / 100).toFixed(2)} {c.currency.toUpperCase()}</TableCell>
                <TableCell>
                  <Badge variant={c.status === "paid" ? "default" : "secondary"}>
                    {c.status === "paid" ? (ar ? "مدفوع" : "Paid") :
                     c.status === "pending" ? (ar ? "معلق" : "Pending") : (ar ? "ملغى" : "Waived")}
                  </Badge>
                </TableCell>
                <TableCell>
                  {c.status === "pending" && (
                    <Button size="sm" variant="outline" onClick={() => markPaid(c.id)}>
                      {ar ? "تأكيد الدفع" : "Mark paid"}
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
