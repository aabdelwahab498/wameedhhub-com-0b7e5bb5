import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Eye, EyeOff, Wallet, Star, CreditCard, Building2, Smartphone } from "lucide-react";
import { toast } from "sonner";

export type WalletType =
  | "instapay" | "vodafone_cash" | "etisalat_cash" | "orange_cash" | "we_cash"
  | "bank_account" | "wire_transfer" | "card";

interface WalletRow {
  id: string;
  user_id: string;
  wallet_type: WalletType;
  label: string | null;
  last_four: string | null;
  bank_name: string | null;
  swift_code: string | null;
  holder_name: string | null;
  instapay_link: string | null;
  is_primary: boolean;
  created_at: string;
}

const WALLET_LABELS: Record<WalletType, { ar: string; en: string; icon: React.ElementType }> = {
  instapay:       { ar: "إنستاباي", en: "InstaPay", icon: Smartphone },
  vodafone_cash:  { ar: "فودافون كاش", en: "Vodafone Cash", icon: Smartphone },
  etisalat_cash:  { ar: "اتصالات كاش", en: "Etisalat Cash", icon: Smartphone },
  orange_cash:    { ar: "أورانج كاش", en: "Orange Cash", icon: Smartphone },
  we_cash:        { ar: "WE كاش", en: "WE Cash", icon: Smartphone },
  bank_account:   { ar: "حساب بنكي", en: "Bank Account", icon: Building2 },
  wire_transfer:  { ar: "تحويل دولي", en: "Wire Transfer", icon: Building2 },
  card:           { ar: "بطاقة بنكية", en: "Bank Card", icon: CreditCard },
};

interface Props {
  userId: string;
  isAdmin: boolean;
  lang?: "ar" | "en";
}

export function TeamMemberWallets({ userId, isAdmin, lang = "ar" }: Props) {
  const [wallets, setWallets] = useState<WalletRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    wallet_type: "instapay" as WalletType,
    label: "",
    account_number: "",
    bank_name: "",
    swift_code: "",
    holder_name: "",
    instapay_link: "",
    is_primary: false,
  });

  const t = (ar: string, en: string) => (lang === "ar" ? ar : en);

  useEffect(() => { load(); }, [userId]);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("team_member_wallets")
      .select("*")
      .eq("user_id", userId)
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setWallets((data ?? []) as WalletRow[]);
    setLoading(false);
  };

  const resetForm = () => {
    setForm({
      wallet_type: "instapay", label: "", account_number: "",
      bank_name: "", swift_code: "", holder_name: "", instapay_link: "", is_primary: false,
    });
    setEditingId(null);
  };

  const openNew = () => { resetForm(); setOpen(true); };

  const openEdit = async (w: WalletRow) => {
    setEditingId(w.id);
    setForm({
      wallet_type: w.wallet_type,
      label: w.label ?? "",
      account_number: "",
      bank_name: w.bank_name ?? "",
      swift_code: w.swift_code ?? "",
      holder_name: w.holder_name ?? "",
      instapay_link: w.instapay_link ?? "",
      is_primary: w.is_primary,
    });
    setOpen(true);
  };

  const handleReveal = async (id: string) => {
    if (revealed[id]) {
      setRevealed((r) => { const n = { ...r }; delete n[id]; return n; });
      return;
    }
    const { data, error } = await supabase.rpc("get_wallet_account_number", { _wallet_id: id });
    if (error) return toast.error(error.message);
    setRevealed((r) => ({ ...r, [id]: data as string }));
  };

  const save = async () => {
    if (!form.account_number || form.account_number.trim().length < 3) {
      return toast.error(t("رقم الحساب مطلوب", "Account number is required"));
    }
    const { error } = await supabase.rpc("upsert_team_wallet", {
      _wallet_id: editingId,
      _user_id: userId,
      _wallet_type: form.wallet_type,
      _account_number: form.account_number.trim(),
      _label: form.label || null,
      _bank_name: form.bank_name || null,
      _swift_code: form.swift_code || null,
      _holder_name: form.holder_name || null,
      _is_primary: form.is_primary,
      _instapay_link: form.instapay_link?.trim() || null,
    });
    if (error) return toast.error(error.message);
    toast.success(t("تم الحفظ بنجاح", "Saved successfully"));
    setOpen(false);
    resetForm();
    load();
  };

  const remove = async (id: string) => {
    if (!confirm(t("هل تريد حذف هذه المحفظة؟", "Delete this wallet?"))) return;
    const { error } = await supabase.from("team_member_wallets").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(t("تم الحذف", "Deleted"));
    load();
  };

  const needsBankFields = form.wallet_type === "bank_account" || form.wallet_type === "wire_transfer";

  return (
    <div className="rounded-2xl bg-card border border-border shadow-card p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold flex items-center gap-2">
          <Wallet className="h-4 w-4" />
          {t("المحافظ والحسابات المالية", "Payment Wallets")}
          <Badge variant="outline" className="ms-1 text-[10px]">
            {t("مشفّرة", "Encrypted")}
          </Badge>
        </h3>
        <Button size="sm" onClick={openNew}>
          <Plus className="h-4 w-4" /> {t("إضافة", "Add")}
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">{t("جاري التحميل...", "Loading...")}</p>
      ) : wallets.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">
          {t("لا توجد محافظ مضافة بعد", "No wallets added yet")}
        </p>
      ) : (
        <div className="space-y-2">
          {wallets.map((w) => {
            const meta = WALLET_LABELS[w.wallet_type];
            const Icon = meta.icon;
            return (
              <div key={w.id} className="flex items-center gap-3 rounded-xl border border-border p-3 bg-background/50">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">{meta[lang]}</span>
                    {w.is_primary && (
                      <Badge variant="default" className="h-5 text-[10px]">
                        <Star className="h-2.5 w-2.5 me-0.5" /> {t("أساسي", "Primary")}
                      </Badge>
                    )}
                    {w.label && <span className="text-xs text-muted-foreground">• {w.label}</span>}
                  </div>
                  <div className="text-xs text-muted-foreground font-mono mt-0.5">
                    {revealed[w.id] ? revealed[w.id] : `•••• •••• ${w.last_four ?? "••••"}`}
                  </div>
                  {(w.bank_name || w.holder_name) && (
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {[w.holder_name, w.bank_name, w.swift_code].filter(Boolean).join(" • ")}
                    </div>
                  )}
                  {w.instapay_link && (
                    <a
                      href={w.instapay_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-primary hover:underline mt-0.5 block truncate"
                      dir="ltr"
                    >
                      🔗 {w.instapay_link}
                    </a>
                  )}
                </div>
                <Button size="icon" variant="ghost" onClick={() => handleReveal(w.id)} title={t("عرض/إخفاء", "Show/Hide")}>
                  {revealed[w.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
                <Button size="sm" variant="outline" onClick={() => openEdit(w)}>
                  {t("تعديل", "Edit")}
                </Button>
                <Button size="icon" variant="ghost" onClick={() => remove(w.id)} className="text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingId ? t("تعديل محفظة", "Edit Wallet") : t("إضافة محفظة جديدة", "Add New Wallet")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("نوع المحفظة", "Wallet Type")}</Label>
              <Select value={form.wallet_type} onValueChange={(v) => setForm((f) => ({ ...f, wallet_type: v as WalletType }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(WALLET_LABELS) as WalletType[]).map((k) => (
                    <SelectItem key={k} value={k}>{WALLET_LABELS[k][lang]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>
                {t("رقم الحساب / IBAN / رقم البطاقة", "Account / IBAN / Card Number")}
                <span className="text-destructive ms-1">*</span>
              </Label>
              <Input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={form.account_number}
                onChange={(e) => setForm((f) => ({ ...f, account_number: e.target.value }))}
                placeholder={editingId ? t("أعد إدخال الرقم لحفظ التعديلات", "Re-enter to save changes") : ""}
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                🔒 {t("سيتم تشفير الرقم قبل الحفظ", "The number will be encrypted before saving")}
              </p>
            </div>
            <div>
              <Label>{t("اسم صاحب الحساب", "Account Holder Name")}</Label>
              <Input value={form.holder_name} onChange={(e) => setForm((f) => ({ ...f, holder_name: e.target.value }))} />
            </div>
            {form.wallet_type === "instapay" && (
              <div>
                <Label>{t("لينك إنستاباي (اختياري)", "InstaPay Link (optional)")}</Label>
                <Input
                  type="url"
                  dir="ltr"
                  placeholder="https://ipn.eg/S/yourname/instapay/..."
                  value={form.instapay_link}
                  onChange={(e) => setForm((f) => ({ ...f, instapay_link: e.target.value }))}
                />
                <p className="text-[11px] text-muted-foreground mt-1">
                  {t("لتسهيل التحويل بضغطة واحدة", "Makes one-tap transfers easier")}
                </p>
              </div>
            )}
            {needsBankFields && (
              <>
                <div>
                  <Label>{t("اسم البنك", "Bank Name")}</Label>
                  <Input value={form.bank_name} onChange={(e) => setForm((f) => ({ ...f, bank_name: e.target.value }))} />
                </div>
                {form.wallet_type === "wire_transfer" && (
                  <div>
                    <Label>SWIFT / BIC</Label>
                    <Input value={form.swift_code} onChange={(e) => setForm((f) => ({ ...f, swift_code: e.target.value }))} />
                  </div>
                )}
              </>
            )}
            <div>
              <Label>{t("ملاحظة (اختياري)", "Label (optional)")}</Label>
              <Input value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <Label htmlFor="primary-switch" className="cursor-pointer">
                {t("جعلها المحفظة الأساسية", "Make this the primary wallet")}
              </Label>
              <Switch
                id="primary-switch"
                checked={form.is_primary}
                onCheckedChange={(v) => setForm((f) => ({ ...f, is_primary: v }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("إلغاء", "Cancel")}</Button>
            <Button onClick={save}>{t("حفظ", "Save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
