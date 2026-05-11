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
import { Plus, Pencil, Trash2, Loader2, Eye, EyeOff, CreditCard, Star } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

interface PayoneerAccount {
  id: string;
  display_name: string;
  merchant_id: string;
  sandbox_api_key: string | null;
  live_api_key: string | null;
  webhook_secret: string | null;
  environment: "sandbox" | "live";
  currency: string;
  api_base_url: string | null;
  is_active: boolean;
  is_default: boolean;
  notes: string | null;
  created_at: string;
}

const empty = (): Partial<PayoneerAccount> => ({
  display_name: "",
  merchant_id: "",
  sandbox_api_key: "",
  live_api_key: "",
  webhook_secret: "",
  environment: "sandbox",
  currency: "USD",
  api_base_url: "",
  is_active: true,
  is_default: false,
  notes: "",
});

const mask = (v: string | null) => (v ? `${v.slice(0, 4)}••••${v.slice(-4)}` : "—");

const PayoneerAccounts = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [items, setItems] = useState<PayoneerAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Partial<PayoneerAccount>>(empty());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});

  useEffect(() => {
    document.title = isAr ? "حسابات Payoneer | الإدارة" : "Payoneer Accounts | Admin";
    load();
  }, [isAr]);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("payoneer_accounts" as any)
      .select("*")
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    else setItems((data as any) ?? []);
    setLoading(false);
  };

  const openNew = () => {
    setEditingId(null);
    setForm(empty());
    setOpen(true);
  };

  const openEdit = (m: PayoneerAccount) => {
    setEditingId(m.id);
    setForm(m);
    setOpen(true);
  };

  const save = async () => {
    if (!form.display_name || !form.merchant_id) {
      toast.error(isAr ? "اسم العرض و Merchant ID مطلوبين" : "Display name and Merchant ID are required");
      return;
    }
    setSaving(true);
    const payload = {
      display_name: form.display_name,
      merchant_id: form.merchant_id,
      sandbox_api_key: form.sandbox_api_key || null,
      live_api_key: form.live_api_key || null,
      webhook_secret: form.webhook_secret || null,
      environment: form.environment ?? "sandbox",
      currency: (form.currency || "USD").toUpperCase(),
      api_base_url: form.api_base_url || null,
      is_active: form.is_active ?? true,
      is_default: form.is_default ?? false,
      notes: form.notes || null,
    };

    // If marking as default, clear default flag from others first
    if (payload.is_default) {
      await supabase
        .from("payoneer_accounts" as any)
        .update({ is_default: false })
        .neq("id", editingId ?? "00000000-0000-0000-0000-000000000000");
    }

    const q = editingId
      ? supabase.from("payoneer_accounts" as any).update(payload).eq("id", editingId)
      : supabase.from("payoneer_accounts" as any).insert(payload);
    const { error } = await q;
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحفظ" : "Saved");
    setOpen(false);
    load();
  };

  const toggleActive = async (m: PayoneerAccount) => {
    const { error } = await supabase
      .from("payoneer_accounts" as any)
      .update({ is_active: !m.is_active })
      .eq("id", m.id);
    if (error) toast.error(error.message);
    else load();
  };

  const remove = async (id: string) => {
    if (!confirm(isAr ? "متأكد من الحذف؟" : "Delete this account?")) return;
    const { error } = await supabase.from("payoneer_accounts" as any).delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(isAr ? "تم الحذف" : "Deleted");
      load();
    }
  };

  return (
    <AdminLayout title={isAr ? "حسابات Payoneer" : "Payoneer Accounts"}>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-primary" />
            {isAr ? "حسابات Payoneer Checkout" : "Payoneer Checkout Accounts"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            {isAr
              ? "أضف بيانات حسابات Payoneer (Merchant ID + API Keys + Webhook Secret). الـ integration الفعلي مع بوابة الدفع سيتم لاحقاً اعتماداً على الحساب الافتراضي المُعلَّم بالنجمة."
              : "Add Payoneer Checkout credentials (Merchant ID + API Keys + Webhook Secret). The actual payment integration will be wired up later using the account marked as default."}
          </p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4 mr-2" />
          {isAr ? "إضافة حساب" : "Add Account"}
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : items.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground">
          {isAr
            ? "لا توجد حسابات Payoneer بعد. أضف أول حساب لتفعيل الدمج لاحقاً."
            : "No Payoneer accounts yet. Add your first account to enable the integration later."}
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((m) => {
            const reveal = showSecrets[m.id];
            return (
              <Card key={m.id} className="p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-bold text-lg">{m.display_name}</h3>
                      {m.is_default && (
                        <Badge className="gap-1">
                          <Star className="h-3 w-3" />
                          {isAr ? "افتراضي" : "Default"}
                        </Badge>
                      )}
                      <Badge variant={m.environment === "live" ? "default" : "outline"}>
                        {m.environment === "live" ? "LIVE" : "SANDBOX"}
                      </Badge>
                      <Badge variant="secondary">{m.currency}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono" dir="ltr">
                      Merchant: {m.merchant_id}
                    </p>
                  </div>
                  <Switch checked={m.is_active} onCheckedChange={() => toggleActive(m)} />
                </div>

                <div className="space-y-2 text-sm bg-muted rounded-lg p-3 mb-3" dir="ltr">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground text-xs">Sandbox API Key</span>
                    <code className="font-mono text-xs">
                      {reveal ? m.sandbox_api_key || "—" : mask(m.sandbox_api_key)}
                    </code>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground text-xs">Live API Key</span>
                    <code className="font-mono text-xs">
                      {reveal ? m.live_api_key || "—" : mask(m.live_api_key)}
                    </code>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground text-xs">Webhook Secret</span>
                    <code className="font-mono text-xs">
                      {reveal ? m.webhook_secret || "—" : mask(m.webhook_secret)}
                    </code>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="w-full mt-1"
                    onClick={() => setShowSecrets((s) => ({ ...s, [m.id]: !s[m.id] }))}
                  >
                    {reveal ? <EyeOff className="h-3.5 w-3.5 mr-1" /> : <Eye className="h-3.5 w-3.5 mr-1" />}
                    {reveal ? (isAr ? "إخفاء" : "Hide") : isAr ? "إظهار" : "Reveal"}
                  </Button>
                </div>

                {m.notes && (
                  <p className="text-xs text-muted-foreground mb-3 whitespace-pre-line">{m.notes}</p>
                )}

                <div className="flex gap-2 mt-2">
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
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId
                ? isAr
                  ? "تعديل حساب Payoneer"
                  : "Edit Payoneer Account"
                : isAr
                ? "إضافة حساب Payoneer"
                : "Add Payoneer Account"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <Label>{isAr ? "اسم العرض *" : "Display Name *"}</Label>
              <Input
                value={form.display_name ?? ""}
                onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                placeholder={isAr ? "حساب وميض الرئيسي" : "Wameedh Main Account"}
              />
            </div>

            <div>
              <Label>Merchant ID *</Label>
              <Input
                value={form.merchant_id ?? ""}
                onChange={(e) => setForm({ ...form, merchant_id: e.target.value })}
                placeholder="MID_XXXXXXX"
                dir="ltr"
              />
            </div>

            <div>
              <Label>Sandbox API Key</Label>
              <Input
                type="password"
                value={form.sandbox_api_key ?? ""}
                onChange={(e) => setForm({ ...form, sandbox_api_key: e.target.value })}
                placeholder="test_xxxxxxxxxxxxxxxx"
                dir="ltr"
              />
            </div>

            <div>
              <Label>Live API Key</Label>
              <Input
                type="password"
                value={form.live_api_key ?? ""}
                onChange={(e) => setForm({ ...form, live_api_key: e.target.value })}
                placeholder="live_xxxxxxxxxxxxxxxx"
                dir="ltr"
              />
            </div>

            <div>
              <Label>Webhook Secret</Label>
              <Input
                type="password"
                value={form.webhook_secret ?? ""}
                onChange={(e) => setForm({ ...form, webhook_secret: e.target.value })}
                placeholder="whsec_xxxxxxxxxxxxxxxx"
                dir="ltr"
              />
            </div>

            <div>
              <Label>{isAr ? "API Base URL (اختياري)" : "API Base URL (optional)"}</Label>
              <Input
                value={form.api_base_url ?? ""}
                onChange={(e) => setForm({ ...form, api_base_url: e.target.value })}
                placeholder="https://api.payoneer.com/v4"
                dir="ltr"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{isAr ? "البيئة النشطة" : "Active Environment"}</Label>
                <Select
                  value={form.environment ?? "sandbox"}
                  onValueChange={(v) => setForm({ ...form, environment: v as "sandbox" | "live" })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sandbox">Sandbox (Test)</SelectItem>
                    <SelectItem value="live">Live (Production)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{isAr ? "العملة" : "Currency"}</Label>
                <Select
                  value={form.currency ?? "USD"}
                  onValueChange={(v) => setForm({ ...form, currency: v })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="GBP">GBP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>{isAr ? "ملاحظات" : "Notes"}</Label>
              <Textarea
                rows={3}
                value={form.notes ?? ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder={isAr ? "ملاحظات داخلية عن هذا الحساب..." : "Internal notes about this account..."}
              />
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.is_active ?? true}
                  onCheckedChange={(v) => setForm({ ...form, is_active: v })}
                />
                <Label>{isAr ? "مُفعَّل" : "Active"}</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.is_default ?? false}
                  onCheckedChange={(v) => setForm({ ...form, is_default: v })}
                />
                <Label>{isAr ? "افتراضي" : "Default"}</Label>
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

export default PayoneerAccounts;
