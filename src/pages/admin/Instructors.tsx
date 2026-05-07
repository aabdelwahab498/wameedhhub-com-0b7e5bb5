import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Plus, Save, Pencil, Wallet, Users } from "lucide-react";

type Instructor = {
  id: string; user_id: string | null; full_name: string; email: string;
  phone: string | null; avatar_url: string | null;
  bio_en: string | null; bio_ar: string | null;
  default_platform_share_percent: number;
  default_platform_flat_fee_cents: number;
  active: boolean; notes_admin: string | null;
  payout_method: string | null;
  payout_account_number: string | null;
  payout_account_holder: string | null;
  payout_bank_name: string | null;
  payout_notes: string | null;
};

type WalletRow = {
  instructor_id: string; balance_cents: number; pending_cents: number;
  total_earned_cents: number; total_paid_out_cents: number; currency: string;
};

const empty: Partial<Instructor> = {
  full_name: "", email: "", phone: "", avatar_url: "",
  bio_en: "", bio_ar: "",
  default_platform_share_percent: 50, default_platform_flat_fee_cents: 0,
  active: true, notes_admin: "",
  payout_method: "vodafone_cash", payout_account_number: "", payout_account_holder: "",
  payout_bank_name: "", payout_notes: "",
};

export default function AdminInstructors() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [list, setList] = useState<Instructor[]>([]);
  const [wallets, setWallets] = useState<Record<string, WalletRow>>({});
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Instructor>>(empty);

  const load = async () => {
    setLoading(true);
    const [{ data: ins }, { data: ws }] = await Promise.all([
      supabase.from("instructors" as any).select("*").order("created_at", { ascending: false }),
      supabase.from("instructor_wallets" as any).select("*"),
    ]);
    setList((ins as any) ?? []);
    const map: Record<string, WalletRow> = {};
    ((ws as any) ?? []).forEach((w: WalletRow) => { map[w.instructor_id] = w; });
    setWallets(map);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!draft.full_name?.trim() || !draft.email?.trim()) {
      toast.error(ar ? "الاسم والإيميل مطلوبين" : "Name and email required");
      return;
    }
    const payload = {
      full_name: draft.full_name.trim(),
      email: draft.email.trim().toLowerCase(),
      phone: draft.phone || null,
      avatar_url: draft.avatar_url || null,
      bio_en: draft.bio_en || null,
      bio_ar: draft.bio_ar || null,
      default_platform_share_percent: Number(draft.default_platform_share_percent ?? 50),
      default_platform_flat_fee_cents: Number(draft.default_platform_flat_fee_cents ?? 0),
      active: draft.active ?? true,
      notes_admin: draft.notes_admin || null,
      payout_method: draft.payout_method || null,
      payout_account_number: draft.payout_account_number || null,
      payout_account_holder: draft.payout_account_holder || null,
      payout_bank_name: draft.payout_bank_name || null,
      payout_notes: draft.payout_notes || null,
    };
    const { error } = draft.id
      ? await supabase.from("instructors" as any).update(payload).eq("id", draft.id)
      : await supabase.from("instructors" as any).insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success(ar ? "تم الحفظ" : "Saved");
    setOpen(false); setDraft(empty); load();
  };

  const linkUser = async (i: Instructor) => {
    const email = window.prompt(ar ? "أدخل user_id (UUID) للمستخدم المراد ربطه" : "Enter user_id (UUID) to link", i.user_id ?? "");
    if (email === null) return;
    const value = email.trim() || null;
    const { error } = await supabase.from("instructors" as any).update({ user_id: value }).eq("id", i.id);
    if (error) { toast.error(error.message); return; }
    if (value) {
      // Add instructor role
      const { error: rErr } = await supabase.from("user_roles" as any)
        .upsert({ user_id: value, role: "instructor" }, { onConflict: "user_id,role" });
      if (rErr) toast.error(rErr.message);
    }
    toast.success(ar ? "تم الربط" : "Linked");
    load();
  };

  const fmt = (c: number, cur: string) => `${(c / 100).toLocaleString()} ${cur}`;

  return (
    <AdminLayout title={ar ? "المدربون والشراكات" : "Instructors & Partnerships"}>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">
          {ar ? "إدارة المدربين الشركاء، نسبة المنصة الافتراضية، وعرض المحافظ." : "Manage partner instructors, default platform share, and view wallets."}
        </p>
        <Button onClick={() => { setDraft(empty); setOpen(true); }}>
          <Plus className="h-4 w-4" /> {ar ? "إضافة مدرب" : "Add instructor"}
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> {ar ? "المدربون" : "Instructors"}</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">{ar ? "جارٍ التحميل..." : "Loading..."}</p>
          ) : list.length === 0 ? (
            <p className="text-sm text-muted-foreground">{ar ? "لا يوجد مدربون بعد" : "No instructors yet"}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{ar ? "الاسم" : "Name"}</TableHead>
                    <TableHead>{ar ? "البريد" : "Email"}</TableHead>
                    <TableHead>{ar ? "نسبة المنصة" : "Platform %"}</TableHead>
                    <TableHead>{ar ? "رسم ثابت" : "Flat fee"}</TableHead>
                    <TableHead>{ar ? "الرصيد المتاح" : "Wallet balance"}</TableHead>
                    <TableHead>{ar ? "إجمالي الأرباح" : "Total earned"}</TableHead>
                    <TableHead>{ar ? "الحالة" : "Status"}</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.map((i) => {
                    const w = wallets[i.id];
                    return (
                      <TableRow key={i.id}>
                        <TableCell className="font-medium">{i.full_name}</TableCell>
                        <TableCell className="text-xs">{i.email}</TableCell>
                        <TableCell>{i.default_platform_share_percent}%</TableCell>
                        <TableCell className="text-xs">{(i.default_platform_flat_fee_cents / 100).toLocaleString()}</TableCell>
                        <TableCell className="font-mono text-xs">{w ? fmt(w.balance_cents, w.currency) : "—"}</TableCell>
                        <TableCell className="font-mono text-xs">{w ? fmt(w.total_earned_cents, w.currency) : "—"}</TableCell>
                        <TableCell>
                          {i.active ? <Badge>{ar ? "نشط" : "Active"}</Badge> : <Badge variant="secondary">{ar ? "موقوف" : "Inactive"}</Badge>}
                          {i.user_id ? <Badge variant="outline" className="ms-1">{ar ? "مربوط" : "Linked"}</Badge> : null}
                        </TableCell>
                        <TableCell className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => { setDraft(i); setOpen(true); }}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => linkUser(i)}>
                            <Wallet className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{draft.id ? (ar ? "تعديل مدرب" : "Edit instructor") : (ar ? "مدرب جديد" : "New instructor")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>{ar ? "الاسم" : "Full name"} *</Label>
                <Input value={draft.full_name ?? ""} onChange={(e) => setDraft({ ...draft, full_name: e.target.value })} />
              </div>
              <div><Label>{ar ? "البريد" : "Email"} *</Label>
                <Input type="email" value={draft.email ?? ""} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>{ar ? "الهاتف" : "Phone"}</Label>
                <Input value={draft.phone ?? ""} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
              </div>
              <div><Label>{ar ? "صورة (URL)" : "Avatar URL"}</Label>
                <Input value={draft.avatar_url ?? ""} onChange={(e) => setDraft({ ...draft, avatar_url: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>{ar ? "نسبة المنصة الافتراضية %" : "Default platform share %"}</Label>
                <Input type="number" min={0} max={100} step="0.01"
                  value={draft.default_platform_share_percent ?? 50}
                  onChange={(e) => setDraft({ ...draft, default_platform_share_percent: Number(e.target.value) })} />
              </div>
              <div><Label>{ar ? "رسم ثابت افتراضي (سنت)" : "Default flat fee (cents)"}</Label>
                <Input type="number" min={0}
                  value={draft.default_platform_flat_fee_cents ?? 0}
                  onChange={(e) => setDraft({ ...draft, default_platform_flat_fee_cents: Number(e.target.value) })} />
              </div>
            </div>
            <div><Label>{ar ? "نبذة (عربي)" : "Bio (AR)"}</Label>
              <Textarea rows={2} value={draft.bio_ar ?? ""} onChange={(e) => setDraft({ ...draft, bio_ar: e.target.value })} />
            </div>
            <div><Label>{ar ? "نبذة (إنجليزي)" : "Bio (EN)"}</Label>
              <Textarea rows={2} value={draft.bio_en ?? ""} onChange={(e) => setDraft({ ...draft, bio_en: e.target.value })} />
            </div>
            <div><Label>{ar ? "ملاحظات (للمدير فقط)" : "Admin notes"}</Label>
              <Textarea rows={2} value={draft.notes_admin ?? ""} onChange={(e) => setDraft({ ...draft, notes_admin: e.target.value })} />
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-3">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-primary" />
                <h4 className="font-semibold text-sm">{ar ? "حساب التحويل (الدفع للمدرب)" : "Payout account"}</h4>
              </div>
              <p className="text-xs text-muted-foreground">
                {ar ? "الحساب اللي هتتحول عليه أرباح المدرب لما يتم الـ Payout." : "The account where the instructor will receive their earnings."}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{ar ? "وسيلة التحويل" : "Method"}</Label>
                  <select
                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                    value={draft.payout_method ?? ""}
                    onChange={(e) => setDraft({ ...draft, payout_method: e.target.value })}
                  >
                    <option value="">{ar ? "اختر..." : "Select..."}</option>
                    <option value="vodafone_cash">Vodafone Cash</option>
                    <option value="instapay">InstaPay</option>
                    <option value="bank_transfer">{ar ? "تحويل بنكي" : "Bank transfer"}</option>
                    <option value="paypal">PayPal</option>
                    <option value="wise">Wise</option>
                    <option value="usdt">USDT (Crypto)</option>
                    <option value="other">{ar ? "أخرى" : "Other"}</option>
                  </select>
                </div>
                <div>
                  <Label>{ar ? "اسم صاحب الحساب" : "Account holder"}</Label>
                  <Input value={draft.payout_account_holder ?? ""} onChange={(e) => setDraft({ ...draft, payout_account_holder: e.target.value })} />
                </div>
              </div>
              <div>
                <Label>{ar ? "رقم الحساب / المحفظة / IBAN" : "Account / wallet number / IBAN"}</Label>
                <Input dir="ltr" value={draft.payout_account_number ?? ""} onChange={(e) => setDraft({ ...draft, payout_account_number: e.target.value })} placeholder="010xxxxxxxx / EGxx xxxx ..." />
              </div>
              <div>
                <Label>{ar ? "اسم البنك (لو تحويل بنكي)" : "Bank name (if bank transfer)"}</Label>
                <Input value={draft.payout_bank_name ?? ""} onChange={(e) => setDraft({ ...draft, payout_bank_name: e.target.value })} />
              </div>
              <div>
                <Label>{ar ? "ملاحظات الدفع" : "Payout notes"}</Label>
                <Textarea rows={2} value={draft.payout_notes ?? ""} onChange={(e) => setDraft({ ...draft, payout_notes: e.target.value })} />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={draft.active ?? true} onCheckedChange={(v) => setDraft({ ...draft, active: v })} />
              <Label>{ar ? "نشط" : "Active"}</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{ar ? "إلغاء" : "Cancel"}</Button>
            <Button onClick={save}><Save className="h-4 w-4" /> {ar ? "حفظ" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
