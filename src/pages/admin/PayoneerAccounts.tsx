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
import { Plus, Pencil, Trash2, Loader2, Eye, EyeOff, CreditCard, Star, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

interface PayoneerAccount {
  id: string;
  display_name: string;
  merchant_id: string;
  sandbox_api_key_encrypted: unknown | null;
  live_api_key_encrypted: unknown | null;
  webhook_secret_encrypted: unknown | null;
  environment: "sandbox" | "live";
  currency: string;
  api_base_url: string | null;
  is_active: boolean;
  is_default: boolean;
  notes: string | null;
  created_at: string;
}

type SecretField = "sandbox_api_key" | "live_api_key" | "webhook_secret";

interface FormState {
  display_name: string;
  merchant_id: string;
  sandbox_api_key: string;
  live_api_key: string;
  webhook_secret: string;
  environment: "sandbox" | "live";
  currency: string;
  api_base_url: string;
  is_active: boolean;
  is_default: boolean;
  notes: string;
}

const emptyForm = (): FormState => ({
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

const PayoneerAccounts = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [items, setItems] = useState<PayoneerAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, string>>({}); // key: `${id}:${field}`
  const [revealLoading, setRevealLoading] = useState<string | null>(null);

  useEffect(() => {
    document.title = isAr ? "حسابات Payoneer | الإدارة" : "Payoneer Accounts | Admin";
    load();
  }, [isAr]);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("payoneer_accounts" as any)
      .select("id, display_name, merchant_id, sandbox_api_key_encrypted, live_api_key_encrypted, webhook_secret_encrypted, environment, currency, api_base_url, is_active, is_default, notes, created_at")
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    else setItems((data as any) ?? []);
    setLoading(false);
  };

  const openNew = () => {
    setEditingId(null);
    setForm(emptyForm());
    setOpen(true);
  };

  const openEdit = (m: PayoneerAccount) => {
    setEditingId(m.id);
    setForm({
      display_name: m.display_name ?? "",
      merchant_id: m.merchant_id ?? "",
      sandbox_api_key: "",
      live_api_key: "",
      webhook_secret: "",
      environment: m.environment ?? "sandbox",
      currency: m.currency ?? "USD",
      api_base_url: m.api_base_url ?? "",
      is_active: m.is_active ?? true,
      is_default: m.is_default ?? false,
      notes: m.notes ?? "",
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.display_name.trim() || !form.merchant_id.trim()) {
      toast.error(isAr ? "اسم العرض و Merchant ID مطلوبين" : "Display name and Merchant ID are required");
      return;
    }
    setSaving(true);
    // For edits, send null for unchanged secret fields (RPC keeps existing).
    // For new accounts, empty strings become NULL on the server.
    const isEdit = !!editingId;
    const { data, error } = await (supabase as any).rpc("admin_upsert_payoneer_account", {
      _id: editingId,
      _display_name: form.display_name.trim(),
      _merchant_id: form.merchant_id.trim(),
      _sandbox_api_key: isEdit && !form.sandbox_api_key ? null : form.sandbox_api_key,
      _live_api_key: isEdit && !form.live_api_key ? null : form.live_api_key,
      _webhook_secret: isEdit && !form.webhook_secret ? null : form.webhook_secret,
      _environment: form.environment,
      _currency: (form.currency || "USD").toUpperCase(),
      _api_base_url: form.api_base_url || null,
      _is_active: form.is_active,
      _is_default: form.is_default,
      _notes: form.notes || null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحفظ بأمان (مشفّر)" : "Saved securely (encrypted)");
    setOpen(false);
    // Clear revealed cache for the saved row so stale plaintext isn't shown
    if (data) {
      setRevealed((r) => {
        const copy = { ...r };
        Object.keys(copy).forEach((k) => k.startsWith(`${data}:`) && delete copy[k]);
        return copy;
      });
    }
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

  const revealSecret = async (id: string, field: SecretField) => {
    const key = `${id}:${field}`;
    if (revealed[key] !== undefined) {
      setRevealed((r) => {
        const copy = { ...r };
        delete copy[key];
        return copy;
      });
      return;
    }
    setRevealLoading(key);
    const { data, error } = await (supabase as any).rpc("admin_reveal_payoneer_secret", {
      _account_id: id,
      _field: field,
    });
    setRevealLoading(null);
    if (error) return toast.error(error.message);
    setRevealed((r) => ({ ...r, [key]: data ?? "" }));
  };

  const SecretRow = ({ m, field, label }: { m: PayoneerAccount; field: SecretField; label: string }) => {
    const key = `${m.id}:${field}`;
    const value = revealed[key];
    const stored =
      field === "sandbox_api_key" ? m.sandbox_api_key_encrypted :
      field === "live_api_key"    ? m.live_api_key_encrypted    :
                                    m.webhook_secret_encrypted;
    const hasValue = stored !== null && stored !== undefined;
    const loading = revealLoading === key;
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground text-xs">{label}</span>
        <div className="flex items-center gap-1">
          <code className="font-mono text-xs">
            {!hasValue ? "—" : value !== undefined ? (value || "—") : "••••••••"}
          </code>
          {hasValue && (
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0"
              disabled={loading}
              onClick={() => revealSecret(m.id, field)}
              title={value !== undefined ? (isAr ? "إخفاء" : "Hide") : isAr ? "إظهار" : "Reveal"}
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : value !== undefined ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <AdminLayout title={isAr ? "حسابات Payoneer" : "Payoneer Accounts"}>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-primary" />
            {isAr ? "حسابات Payoneer Checkout" : "Payoneer Checkout Accounts"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
            {isAr
              ? "بيانات الـ API و Webhook Secret مشفّرة في قاعدة البيانات ولا يمكن قراءتها إلا للأدمن عبر طلب صريح."
              : "API keys and webhook secrets are encrypted at rest and only readable by admins on explicit request."}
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
          {items.map((m) => (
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
                <SecretRow m={m} field="sandbox_api_key" label="Sandbox API Key" />
                <SecretRow m={m} field="live_api_key" label="Live API Key" />
                <SecretRow m={m} field="webhook_secret" label="Webhook Secret" />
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
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId
                ? isAr ? "تعديل حساب Payoneer" : "Edit Payoneer Account"
                : isAr ? "إضافة حساب Payoneer" : "Add Payoneer Account"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <Label>{isAr ? "اسم العرض *" : "Display Name *"}</Label>
              <Input
                value={form.display_name}
                onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                placeholder={isAr ? "حساب وميض الرئيسي" : "Wameedh Main Account"}
              />
            </div>

            <div>
              <Label>Merchant ID *</Label>
              <Input
                value={form.merchant_id}
                onChange={(e) => setForm({ ...form, merchant_id: e.target.value })}
                placeholder="MID_XXXXXXX"
                dir="ltr"
              />
            </div>

            {editingId && (
              <p className="text-xs text-muted-foreground bg-muted rounded p-2">
                {isAr
                  ? "اترك حقول الـ API Keys / Webhook Secret فارغة للإبقاء على القيم المحفوظة."
                  : "Leave API key / webhook secret fields empty to keep the stored values."}
              </p>
            )}

            <div>
              <Label>Sandbox API Key</Label>
              <Input
                type="password"
                value={form.sandbox_api_key}
                onChange={(e) => setForm({ ...form, sandbox_api_key: e.target.value })}
                placeholder={editingId ? "••••••" : "test_xxxxxxxxxxxxxxxx"}
                dir="ltr"
                autoComplete="off"
              />
            </div>

            <div>
              <Label>Live API Key</Label>
              <Input
                type="password"
                value={form.live_api_key}
                onChange={(e) => setForm({ ...form, live_api_key: e.target.value })}
                placeholder={editingId ? "••••••" : "live_xxxxxxxxxxxxxxxx"}
                dir="ltr"
                autoComplete="off"
              />
            </div>

            <div>
              <Label>Webhook Secret</Label>
              <Input
                type="password"
                value={form.webhook_secret}
                onChange={(e) => setForm({ ...form, webhook_secret: e.target.value })}
                placeholder={editingId ? "••••••" : "whsec_xxxxxxxxxxxxxxxx"}
                dir="ltr"
                autoComplete="off"
              />
            </div>

            <div>
              <Label>{isAr ? "API Base URL (اختياري)" : "API Base URL (optional)"}</Label>
              <Input
                value={form.api_base_url}
                onChange={(e) => setForm({ ...form, api_base_url: e.target.value })}
                placeholder="https://api.payoneer.com/v4"
                dir="ltr"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{isAr ? "البيئة النشطة" : "Active Environment"}</Label>
                <Select
                  value={form.environment}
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
                <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v })}>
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
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder={isAr ? "ملاحظات داخلية عن هذا الحساب..." : "Internal notes about this account..."}
              />
            </div>

            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.is_active}
                  onCheckedChange={(v) => setForm({ ...form, is_active: v })}
                />
                <Label>{isAr ? "مُفعَّل" : "Active"}</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={form.is_default}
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
