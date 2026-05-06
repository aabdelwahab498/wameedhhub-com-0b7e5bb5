import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Upload, Loader2, ImagePlus, Copy, Wallet } from "lucide-react";
import { Database } from "@/integrations/supabase/types";

type ProofType = Database["public"]["Enums"]["proof_type"];
type PaymentMethod = Database["public"]["Enums"]["proof_payment_method"];

const METHODS: { value: PaymentMethod; labelEn: string; labelAr: string }[] = [
  { value: "instapay", labelEn: "InstaPay", labelAr: "إنستا باي" },
  { value: "vodafone_cash", labelEn: "Vodafone Cash", labelAr: "فودافون كاش" },
  { value: "fawry", labelEn: "Fawry", labelAr: "فوري" },
  { value: "bank_transfer", labelEn: "Bank Transfer (International)", labelAr: "تحويل بنكي دولي" },
  { value: "wise", labelEn: "Wise", labelAr: "Wise" },
  { value: "paypal", labelEn: "PayPal", labelAr: "PayPal" },
  { value: "payoneer", labelEn: "Payoneer", labelAr: "Payoneer" },
  { value: "other", labelEn: "Other", labelAr: "أخرى" },
];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  projectId?: string | null;
  proofType?: ProofType;
  defaultAmountCents?: number;
  defaultCurrency?: string;
  clientEmail: string;
  clientName?: string | null;
  onSuccess?: () => void;
}

export function PaymentProofDialog({
  open,
  onOpenChange,
  projectId,
  proofType = "deposit",
  defaultAmountCents = 0,
  defaultCurrency = "EGP",
  clientEmail,
  clientName,
  onSuccess,
}: Props) {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const [submitting, setSubmitting] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("instapay");
  const [otherMethod, setOtherMethod] = useState("");
  const [amount, setAmount] = useState((defaultAmountCents / 100 || "").toString());
  const [currency, setCurrency] = useState(defaultCurrency);
  const [reference, setReference] = useState("");
  const [paidAt, setPaidAt] = useState("");
  const [notes, setNotes] = useState("");
  const [accounts, setAccounts] = useState<Array<{
    id: string; method_type: PaymentMethod; position: number; currency: string;
    display_name_ar: string; display_name_en: string;
    account_identifier: string; account_holder_name: string | null;
    bank_name: string | null; instructions_ar: string | null; instructions_en: string | null;
  }>>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accountsError, setAccountsError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setAccountsLoading(true);
    setAccountsError(null);
    supabase
      .from("manual_payment_methods")
      .select("id, method_type, position, currency, display_name_ar, display_name_en, account_identifier, account_holder_name, bank_name, instructions_ar, instructions_en")
      .eq("is_active", true)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (error) setAccountsError(error.message);
        else setAccounts((data as any) || []);
        setAccountsLoading(false);
      });
  }, [open]);

  const matchingAccounts = accounts.filter(
    (a) => a.method_type === method && a.currency.toUpperCase() === currency.toUpperCase(),
  );

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success(ar ? "تم النسخ" : "Copied");
  };

  const handleFile = (f: File | null) => {
    if (!f) {
      setFile(null);
      setPreview(null);
      return;
    }
    if (f.size > 5 * 1024 * 1024) {
      toast.error(ar ? "الملف يجب أن يكون أقل من 5 ميجا" : "File must be under 5MB");
      return;
    }
    if (!f.type.startsWith("image/")) {
      toast.error(ar ? "الملف يجب أن يكون صورة" : "File must be an image");
      return;
    }
    setFile(f);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setMethod("instapay");
    setOtherMethod("");
    setAmount("");
    setReference("");
    setPaidAt("");
    setNotes("");
  };

  const submit = async () => {
    if (!file) {
      toast.error(ar ? "ارفع سكرين شوت من إيصال الدفع" : "Please upload a screenshot of the payment receipt");
      return;
    }
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      toast.error(ar ? "أدخل المبلغ" : "Enter the paid amount");
      return;
    }
    setSubmitting(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const userId = sess.session?.user.id;
      if (!userId) {
        toast.error(ar ? "يجب تسجيل الدخول" : "You must be signed in");
        setSubmitting(false);
        return;
      }

      const ext = file.name.split(".").pop() || "png";
      const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("payment-proofs")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;

      const { error: insErr } = await supabase.from("payment_proofs").insert({
        project_id: projectId ?? null,
        client_user_id: userId,
        client_email: clientEmail,
        client_name: clientName ?? null,
        proof_type: proofType,
        payment_method: method,
        payment_method_other: method === "other" ? otherMethod || null : null,
        amount_cents: Math.round(amountNum * 100),
        currency: currency.toUpperCase(),
        reference_number: reference || null,
        paid_at: paidAt ? new Date(paidAt).toISOString() : null,
        screenshot_url: path,
        notes: notes || null,
      });
      if (insErr) throw insErr;

      toast.success(ar ? "تم إرسال الإثبات بنجاح، بانتظار المراجعة" : "Proof submitted successfully, awaiting review");
      reset();
      onOpenChange(false);
      onSuccess?.();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!submitting) onOpenChange(v); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {ar
              ? (proofType === "final" ? "إثبات الدفعة النهائية" : "إثبات الدفعة المقدمة")
              : (proofType === "final" ? "Final payment proof" : "Deposit payment proof")}
          </DialogTitle>
          <DialogDescription>
            {ar
              ? "ارفع صورة من إيصال التحويل (إنستا باي / فودافون كاش / تحويل بنكي ...)"
              : "Upload a screenshot of your transfer receipt (InstaPay / Vodafone Cash / Bank transfer ...)"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Screenshot uploader */}
          <div className="space-y-2">
            <Label>{ar ? "سكرين شوت الإيصال" : "Receipt screenshot"} *</Label>
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-border rounded-xl p-6 cursor-pointer hover:bg-muted/40 transition-colors">
              {preview ? (
                <img src={preview} alt="preview" className="max-h-48 rounded-lg object-contain" />
              ) : (
                <>
                  <ImagePlus className="h-8 w-8 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {ar ? "اضغط لاختيار صورة (حد أقصى 5MB)" : "Click to choose an image (max 5MB)"}
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {file && (
              <p className="text-xs text-muted-foreground truncate">
                {file.name} • {(file.size / 1024).toFixed(0)} KB
              </p>
            )}
          </div>

          {/* Method */}
          <div className="space-y-2">
            <Label>{ar ? "طريقة الدفع" : "Payment method"} *</Label>
            <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {METHODS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {ar ? m.labelAr : m.labelEn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {method === "other" && (
              <Input
                placeholder={ar ? "حدد طريقة الدفع" : "Specify the payment method"}
                value={otherMethod}
                onChange={(e) => setOtherMethod(e.target.value)}
              />
            )}

            {/* Active accounts for selected method */}
            {accountsLoading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {ar ? "جارٍ تحميل بيانات الحسابات..." : "Loading account details..."}
              </div>
            )}
            {accountsError && !accountsLoading && (
              <div className="text-[11px] text-destructive mt-1">
                {ar ? "تعذّر تحميل الحسابات: " : "Failed to load accounts: "}{accountsError}
              </div>
            )}
            {!accountsLoading && !accountsError && matchingAccounts.length > 0 && (
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 space-y-2 mt-2">
                <div className="flex items-center gap-2 text-xs font-bold text-primary">
                  <Wallet className="h-3.5 w-3.5" />
                  {ar ? "حوّل على أحد الحسابات التالية:" : "Send the payment to one of these accounts:"}
                </div>
                {matchingAccounts.map((a) => (
                  <div key={a.id} className="rounded-lg bg-background border border-border p-2.5 space-y-1.5">
                    <div className="text-sm font-semibold">{ar ? a.display_name_ar : a.display_name_en}</div>
                    <div className="flex items-center justify-between gap-2 bg-muted/60 rounded-md px-2 py-1.5">
                      <code className="text-xs font-mono truncate" dir="ltr">{a.account_identifier}</code>
                      <button type="button" onClick={() => copy(a.account_identifier)} className="text-primary hover:scale-110 transition" aria-label="Copy">
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {a.account_holder_name && (
                      <div className="text-[11px] text-muted-foreground">
                        {ar ? "باسم: " : "Holder: "}<span className="font-medium text-foreground/80">{a.account_holder_name}</span>
                      </div>
                    )}
                    {a.bank_name && (
                      <div className="text-[11px] text-muted-foreground">
                        {ar ? "البنك: " : "Bank: "}<span className="font-medium text-foreground/80">{a.bank_name}</span>
                      </div>
                    )}
                    {(ar ? a.instructions_ar : a.instructions_en) && (
                      <div className="text-[11px] text-muted-foreground border-t border-border/60 pt-1.5 mt-1.5 whitespace-pre-wrap">
                        {ar ? a.instructions_ar : a.instructions_en}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {!accountsLoading && !accountsError && accounts.length > 0 && matchingAccounts.length === 0 && method !== "other" && (
              <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                {ar
                  ? `⚠️ مفيش حساب مفعّل لهذه الطريقة بعملة ${currency}. جرّب عملة تانية أو طريقة دفع تانية.`
                  : `⚠️ No active account for this method in ${currency}. Try another currency or method.`}
              </div>
            )}
            {!accountsLoading && !accountsError && accounts.length === 0 && (
              <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                {ar ? "⚠️ لم يتم إعداد أي حسابات بعد. تواصل مع الدعم." : "⚠️ No payment accounts are configured yet. Please contact support."}
              </div>
            )}
          </div>

          {/* Amount + currency */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2 col-span-2">
              <Label>{ar ? "المبلغ المدفوع" : "Amount paid"} *</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{ar ? "العملة" : "Currency"}</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="EGP">EGP</SelectItem>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="SAR">SAR</SelectItem>
                  <SelectItem value="AED">AED</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Reference + date */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{ar ? "رقم العملية / المرجع" : "Reference / Tx number"}</Label>
              <Input
                placeholder={ar ? "اختياري" : "Optional"}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>{ar ? "تاريخ التحويل" : "Date of transfer"}</Label>
              <Input
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>{ar ? "ملاحظات" : "Notes"}</Label>
            <Textarea
              rows={2}
              placeholder={ar ? "اختياري — أي تفاصيل إضافية" : "Optional — any extra details"}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit} disabled={submitting}>
            {submitting ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> {ar ? "جارٍ الإرسال..." : "Submitting..."}</>
            ) : (
              <><Upload className="h-4 w-4" /> {ar ? "إرسال الإثبات" : "Submit proof"}</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
