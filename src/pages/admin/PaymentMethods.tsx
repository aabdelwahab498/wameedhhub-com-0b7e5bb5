import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, Wallet, Loader2, Copy } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

type MethodType =
  | "instapay"
  | "vodafone_cash"
  | "bank_transfer"
  | "wise"
  | "paypal"
  | "payoneer"
  | "fawry"
  | "other";

interface PaymentMethod {
  id: string;
  method_type: MethodType;
  display_name_ar: string;
  display_name_en: string;
  account_identifier: string;
  account_holder_name: string | null;
  bank_name: string | null;
  instructions_ar: string | null;
  instructions_en: string | null;
  currency: string;
  is_active: boolean;
  position: number;
  created_at: string;
}

const METHOD_LABELS: Record<MethodType, { ar: string; en: string }> = {
  instapay: { ar: "إنستا باي", en: "InstaPay" },
  vodafone_cash: { ar: "فودافون كاش", en: "Vodafone Cash" },
  bank_transfer: { ar: "تحويل بنكي", en: "Bank Transfer" },
  wise: { ar: "Wise", en: "Wise" },
  paypal: { ar: "PayPal", en: "PayPal" },
  payoneer: { ar: "Payoneer", en: "Payoneer" },
  fawry: { ar: "فوري", en: "Fawry" },
  other: { ar: "أخرى", en: "Other" },
};

const CURRENCIES = ["EGP", "USD", "EUR", "SAR", "AED", "GBP"];

const empty = (): Partial<PaymentMethod> => ({
  method_type: "instapay",
  display_name_ar: "",
  display_name_en: "",
  account_identifier: "",
  account_holder_name: "",
  bank_name: "",
  instructions_ar: "",
  instructions_en: "",
  currency: "EGP",
  is_active: true,
  position: 0,
});

const PaymentMethods = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Partial<PaymentMethod>>(empty());
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    document.title = isAr ? "وسائل الدفع | الإدارة" : "Payment Methods | Admin";
    load();
  }, [isAr]);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("manual_payment_methods" as any)
      .select("*")
      .order("method_type")
      .order("currency")
      .order("position")
      .order("created_at", { ascending: true });
    if (error) toast.error(error.message);
    else setMethods((data as any) ?? []);
    setLoading(false);
  };

  const openNew = () => {
    setEditingId(null);
    setForm(empty());
    setOpen(true);
  };

  const openEdit = (m: PaymentMethod) => {
    setEditingId(m.id);
    setForm(m);
    setOpen(true);
  };

  const save = async () => {
    if (!form.display_name_ar || !form.display_name_en || !form.account_identifier) {
      toast.error(isAr ? "املأ الحقول المطلوبة" : "Fill required fields");
      return;
    }
    setSaving(true);
    const payload = {
      method_type: form.method_type,
      display_name_ar: form.display_name_ar,
      display_name_en: form.display_name_en,
      account_identifier: form.account_identifier,
      account_holder_name: form.account_holder_name || null,
      bank_name: form.bank_name || null,
      instructions_ar: form.instructions_ar || null,
      instructions_en: form.instructions_en || null,
      currency: (form.currency || "EGP").toUpperCase(),
      is_active: form.is_active ?? true,
      position: form.position ?? 0,
    };
    const q = editingId
      ? supabase.from("manual_payment_methods" as any).update(payload).eq("id", editingId)
      : supabase.from("manual_payment_methods" as any).insert(payload);
    const { error } = await q;
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحفظ" : "Saved");
    setOpen(false);
    load();
  };

  const toggleActive = async (m: PaymentMethod) => {
    const { error } = await supabase
      .from("manual_payment_methods" as any)
      .update({ is_active: !m.is_active })
      .eq("id", m.id);
    if (error) toast.error(error.message);
    else load();
  };

  const remove = async (id: string) => {
    if (!confirm(isAr ? "متأكد من الحذف؟" : "Delete this method?")) return;
    const { error } = await supabase.from("manual_payment_methods" as any).delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(isAr ? "تم الحذف" : "Deleted");
      load();
    }
  };

  return (
    <AdminLayout title={isAr ? "وسائل الدفع" : "Payment Methods"}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wallet className="h-6 w-6 text-primary" />
            {isAr ? "وسائل الدفع اليدوي" : "Manual Payment Methods"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAr
              ? "أدر بيانات الحسابات البنكية والمحافظ (إنستا باي، فودافون كاش، إلخ) التي يستخدمها العملاء للدفع."
              : "Manage bank accounts and wallet details (InstaPay, Vodafone Cash, etc.) used for manual payments."}
          </p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4 mr-2" />
          {isAr ? "إضافة طريقة" : "Add Method"}
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : methods.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground">
          {isAr
            ? "لا توجد وسائل دفع بعد. أضف أول طريقة دفع."
            : "No payment methods yet. Add your first one."}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {methods.map((m) => (
            <Card key={m.id} className="p-5">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-lg">
                      {isAr ? m.display_name_ar : m.display_name_en}
                    </h3>
                    <Badge variant="outline">
                      {isAr ? METHOD_LABELS[m.method_type].ar : METHOD_LABELS[m.method_type].en}
                    </Badge>
                    <Badge variant="secondary">{m.currency}</Badge>
                  </div>
                  {m.bank_name && (
                    <p className="text-xs text-muted-foreground">{m.bank_name}</p>
                  )}
                </div>
                <Switch checked={m.is_active} onCheckedChange={() => toggleActive(m)} />
              </div>

              <div className="bg-muted rounded-lg p-3 mb-3 flex items-center justify-between">
                <code className="text-sm font-mono break-all">{m.account_identifier}</code>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    navigator.clipboard.writeText(m.account_identifier);
                    toast.success(isAr ? "تم النسخ" : "Copied");
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>

              {m.account_holder_name && (
                <p className="text-sm mb-1">
                  <span className="text-muted-foreground">
                    {isAr ? "الاسم: " : "Holder: "}
                  </span>
                  {m.account_holder_name}
                </p>
              )}

              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="outline" onClick={() => openEdit(m)}>
                  <Pencil className="h-3.5 w-3.5 mr-1" />
                  {isAr ? "تعديل" : "Edit"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive"
                  onClick={() => remove(m.id)}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  {isAr ? "حذف" : "Delete"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId
                ? isAr
                  ? "تعديل طريقة الدفع"
                  : "Edit Payment Method"
                : isAr
                ? "إضافة طريقة دفع"
                : "Add Payment Method"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <Label>{isAr ? "نوع الطريقة *" : "Method Type *"}</Label>
              <Select
                value={form.method_type}
                onValueChange={(v) => setForm({ ...form, method_type: v as MethodType })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(METHOD_LABELS) as MethodType[]).map((k) => (
                    <SelectItem key={k} value={k}>
                      {isAr ? METHOD_LABELS[k].ar : METHOD_LABELS[k].en}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{isAr ? "الاسم (عربي) *" : "Name (Arabic) *"}</Label>
                <Input
                  value={form.display_name_ar ?? ""}
                  onChange={(e) => setForm({ ...form, display_name_ar: e.target.value })}
                  placeholder="إنستا باي - البنك الأهلي"
                />
              </div>
              <div>
                <Label>{isAr ? "الاسم (إنجليزي) *" : "Name (English) *"}</Label>
                <Input
                  value={form.display_name_en ?? ""}
                  onChange={(e) => setForm({ ...form, display_name_en: e.target.value })}
                  placeholder="InstaPay - NBE"
                />
              </div>
            </div>

            <div>
              <Label>{isAr ? "الرقم / المعرّف *" : "Account Number / Identifier *"}</Label>
              <Input
                value={form.account_identifier ?? ""}
                onChange={(e) => setForm({ ...form, account_identifier: e.target.value })}
                placeholder={isAr ? "01012345678 أو wameedh@instapay" : "01012345678 or wameedh@instapay"}
                dir="ltr"
              />
            </div>

            <div>
              <Label>{isAr ? "اسم صاحب الحساب" : "Account Holder Name"}</Label>
              <Input
                value={form.account_holder_name ?? ""}
                onChange={(e) => setForm({ ...form, account_holder_name: e.target.value })}
                placeholder={isAr ? "ومضة وكالة" : "Wammedh Agency"}
              />
            </div>

            <div>
              <Label>{isAr ? "اسم البنك (اختياري)" : "Bank Name (optional)"}</Label>
              <Input
                value={form.bank_name ?? ""}
                onChange={(e) => setForm({ ...form, bank_name: e.target.value })}
                placeholder={isAr ? "البنك الأهلي المصري" : "National Bank of Egypt"}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{isAr ? "تعليمات (عربي)" : "Instructions (Arabic)"}</Label>
                <Textarea
                  rows={3}
                  value={form.instructions_ar ?? ""}
                  onChange={(e) => setForm({ ...form, instructions_ar: e.target.value })}
                  placeholder={isAr ? "حوّل المبلغ ثم ارفع صورة الإيصال" : ""}
                />
              </div>
              <div>
                <Label>{isAr ? "تعليمات (إنجليزي)" : "Instructions (English)"}</Label>
                <Textarea
                  rows={3}
                  value={form.instructions_en ?? ""}
                  onChange={(e) => setForm({ ...form, instructions_en: e.target.value })}
                  placeholder="Transfer the amount then upload the receipt"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>{isAr ? "العملة" : "Currency"}</Label>
                <Select
                  value={form.currency ?? "EGP"}
                  onValueChange={(v) => setForm({ ...form, currency: v })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{isAr ? "ترتيب العرض" : "Display Order"}</Label>
                <Input
                  type="number"
                  value={form.position ?? 0}
                  onChange={(e) => setForm({ ...form, position: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="flex items-end gap-2">
                <Switch
                  checked={form.is_active ?? true}
                  onCheckedChange={(v) => setForm({ ...form, is_active: v })}
                />
                <Label>{isAr ? "مُفعَّلة" : "Active"}</Label>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {isAr ? "إلغاء" : "Cancel"}
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {isAr ? "حفظ" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default PaymentMethods;
