import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Trash2, Receipt } from "lucide-react";
import { toast } from "sonner";

interface Campaign { id: string; name: string }
interface Expense {
  id: string;
  campaign_id: string | null;
  amount_cents: number;
  currency: string;
  expense_date: string;
  category: string;
  description: string | null;
}

export function CampaignExpensesTab() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    campaign_id: "none",
    amount: "",
    currency: "usd",
    expense_date: new Date().toISOString().slice(0, 10),
    category: "ads",
    description: "",
  });

  const load = async () => {
    const [{ data: exp }, { data: camps }] = await Promise.all([
      supabase.from("campaign_expenses").select("*").order("expense_date", { ascending: false }),
      supabase.from("ad_campaigns").select("id,name").order("name"),
    ]);
    setExpenses((exp ?? []) as Expense[]);
    setCampaigns((camps ?? []) as Campaign[]);
  };

  useEffect(() => { load(); }, []);

  const submit = async () => {
    const cents = Math.round(parseFloat(form.amount || "0") * 100);
    if (!cents || cents < 0) {
      toast.error(ar ? "أدخل مبلغاً صحيحاً" : "Enter a valid amount");
      return;
    }
    const { data: sess } = await supabase.auth.getSession();
    const { error } = await supabase.from("campaign_expenses").insert({
      campaign_id: form.campaign_id === "none" ? null : form.campaign_id,
      amount_cents: cents,
      currency: form.currency,
      expense_date: form.expense_date,
      category: form.category,
      description: form.description || null,
      recorded_by: sess.session?.user.id,
    });
    if (error) { toast.error(error.message); return; }
    toast.success(ar ? "تم تسجيل المصروف" : "Expense recorded");
    setOpen(false);
    setForm({ ...form, amount: "", description: "" });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm(ar ? "حذف المصروف؟" : "Delete expense?")) return;
    const { error } = await supabase.from("campaign_expenses").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    load();
  };

  const total = expenses.reduce((s, e) => s + e.amount_cents, 0);
  const campaignName = (id: string | null) =>
    id ? campaigns.find((c) => c.id === id)?.name ?? "—" : (ar ? "عام" : "General");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold">{ar ? "مصروفات الحملات الإعلانية" : "Campaign Expenses"}</h3>
          <p className="text-sm text-muted-foreground">
            {ar ? "إجمالي المصروفات: " : "Total expenses: "}
            <span className="font-mono font-semibold">${(total / 100).toFixed(2)}</span>
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 me-2" />{ar ? "إضافة مصروف" : "Add expense"}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{ar ? "تسجيل مصروف إعلاني" : "Record campaign expense"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>{ar ? "الحملة" : "Campaign"}</Label>
                <Select value={form.campaign_id} onValueChange={(v) => setForm({ ...form, campaign_id: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{ar ? "مصروف عام (بدون حملة)" : "General (no campaign)"}</SelectItem>
                    {campaigns.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{ar ? "المبلغ" : "Amount"}</Label>
                  <Input type="number" step="0.01" value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                </div>
                <div>
                  <Label>{ar ? "العملة" : "Currency"}</Label>
                  <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="usd">USD</SelectItem>
                      <SelectItem value="egp">EGP</SelectItem>
                      <SelectItem value="eur">EUR</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{ar ? "التاريخ" : "Date"}</Label>
                  <Input type="date" value={form.expense_date}
                    onChange={(e) => setForm({ ...form, expense_date: e.target.value })} />
                </div>
                <div>
                  <Label>{ar ? "التصنيف" : "Category"}</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ads">{ar ? "إعلانات" : "Ads"}</SelectItem>
                      <SelectItem value="design">{ar ? "تصميم" : "Design"}</SelectItem>
                      <SelectItem value="tools">{ar ? "أدوات" : "Tools"}</SelectItem>
                      <SelectItem value="other">{ar ? "أخرى" : "Other"}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>{ar ? "الوصف" : "Description"}</Label>
                <Textarea value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <Button onClick={submit} className="w-full">{ar ? "حفظ" : "Save"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-2xl bg-card border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{ar ? "التاريخ" : "Date"}</TableHead>
              <TableHead>{ar ? "الحملة" : "Campaign"}</TableHead>
              <TableHead>{ar ? "التصنيف" : "Category"}</TableHead>
              <TableHead>{ar ? "المبلغ" : "Amount"}</TableHead>
              <TableHead>{ar ? "الوصف" : "Description"}</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                <Receipt className="h-10 w-10 mx-auto mb-2 opacity-60" />
                {ar ? "لا توجد مصروفات بعد" : "No expenses yet"}
              </TableCell></TableRow>
            ) : expenses.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="text-xs">{e.expense_date}</TableCell>
                <TableCell>{campaignName(e.campaign_id)}</TableCell>
                <TableCell><span className="text-xs uppercase">{e.category}</span></TableCell>
                <TableCell className="font-mono">${(e.amount_cents / 100).toFixed(2)} {e.currency.toUpperCase()}</TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-xs truncate">{e.description}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" onClick={() => remove(e.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
