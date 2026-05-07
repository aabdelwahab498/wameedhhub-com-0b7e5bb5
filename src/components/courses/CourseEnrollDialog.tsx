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
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Upload, Loader2, ImagePlus, GraduationCap, CheckCircle2, ArrowRight } from "lucide-react";
import { Database } from "@/integrations/supabase/types";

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

interface CourseInfo {
  id: string;
  title_en: string;
  title_ar: string;
  price_cents: number;
  currency: string;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  course: CourseInfo | null;
  preselectedCurrency?: string;
  enrollmentMode?: "recorded" | "live";
}

type Step = "details" | "proof" | "success";

export function CourseEnrollDialog({ open, onOpenChange, course, preselectedCurrency, enrollmentMode = "recorded" }: Props) {
  const { t, lang } = useI18n();
  const ar = lang === "ar";

  const [step, setStep] = useState<Step>("details");
  const [submitting, setSubmitting] = useState(false);

  // Student details
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [authedUserId, setAuthedUserId] = useState<string | null>(null);

  // Created enrollment
  const [enrollmentId, setEnrollmentId] = useState<string | null>(null);

  // Proof fields
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("instapay");
  const [otherMethod, setOtherMethod] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EGP");
  const [reference, setReference] = useState("");
  const [paidAt, setPaidAt] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!open) return;
    // Reset on every open
    setStep("details");
    setSubmitting(false);
    setEnrollmentId(null);
    setFile(null);
    setPreview(null);
    setMethod("instapay");
    setOtherMethod("");
    setReference("");
    setPaidAt("");
    setNotes("");

    // Pre-fill from auth + course defaults
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) {
        setAuthedUserId(u.id);
        setEmail(u.email ?? "");
        const fullName = (u.user_metadata?.full_name as string) ?? "";
        if (fullName) setName(fullName);
      } else {
        setAuthedUserId(null);
      }
    });

    if (course) {
      const baseCur = (course.currency || "EGP").toUpperCase();
      const chosen = (preselectedCurrency || baseCur).toUpperCase();
      setCurrency(chosen);
      if (course.price_cents > 0) {
        const base = course.price_cents / 100;
        if (chosen === baseCur) setAmount(base.toString());
        else if (baseCur === "USD" && chosen === "EGP") setAmount(Math.round(base * 50).toString());
        else if (baseCur === "EGP" && chosen === "USD") setAmount((base / 50).toFixed(2));
        else setAmount(base.toString());
      } else {
        setAmount("");
      }
    }
  }, [open, course, preselectedCurrency]);

  // Fixed FX rate used across the app (see src/lib/region-pricing.ts)
  const EGP_PER_USD = 50;
  const baseCur = (course?.currency || "EGP").toUpperCase();
  const basePrice = course ? course.price_cents / 100 : 0;
  const convertedSuggested = (cur: string) => {
    if (!course || basePrice <= 0) return "";
    const c = cur.toUpperCase();
    if (c === baseCur) return basePrice.toString();
    if (baseCur === "USD" && c === "EGP") return Math.round(basePrice * EGP_PER_USD).toString();
    if (baseCur === "EGP" && c === "USD") return (basePrice / EGP_PER_USD).toFixed(2);
    return basePrice.toString();
  };

  const onCurrencyChange = (v: string) => {
    setCurrency(v);
    setAmount(convertedSuggested(v));
  };

  if (!course) return null;
  const courseTitle = ar ? course.title_ar : course.title_en;
  const isFree = course.price_cents === 0;

  const submitDetails = async () => {
    if (!name.trim() || name.trim().length < 2) {
      toast.error(ar ? "اكتب اسمك" : "Please enter your name");
      return;
    }
    const emailOk = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email.trim());
    if (!emailOk) {
      toast.error(ar ? "اكتب إيميل صحيح" : "Please enter a valid email");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase
        .from("course_enrollments")
        .insert({
          course_id: course.id,
          student_user_id: authedUserId,
          student_name: name.trim(),
          student_email: email.trim().toLowerCase(),
          student_phone: phone.trim() || null,
          status: "pending_payment",
          amount_paid_cents: course.price_cents,
          currency: course.currency || "USD",
          enrollment_mode: enrollmentMode,
        })
        .select("id")
        .single();
      if (error) throw error;
      setEnrollmentId(data.id);

      if (isFree) {
        // Free course → mark as active immediately via admin review-style: still create proof row? Simpler: send to success.
        toast.success(ar ? "تم تسجيلك في الكورس!" : "You're enrolled!");
        setStep("success");
      } else {
        setStep("proof");
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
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

  const submitProof = async () => {
    if (!enrollmentId) return;
    if (!file) {
      toast.error(ar ? "ارفع سكرين شوت من إيصال الدفع" : "Please upload a screenshot of the payment receipt");
      return;
    }
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      toast.error(ar ? "أدخل المبلغ المدفوع" : "Enter the paid amount");
      return;
    }

    setSubmitting(true);
    try {
      // Upload screenshot. For guests we use a deterministic-ish folder by enrollment id.
      const ext = file.name.split(".").pop() || "png";
      const folder = authedUserId || `guests/${enrollmentId}`;
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("payment-proofs")
        .upload(path, file, { contentType: file.type, upsert: false });
      if (upErr) throw upErr;

      const { error: insErr } = await supabase.from("payment_proofs").insert({
        project_id: null,
        course_enrollment_id: enrollmentId,
        client_user_id: authedUserId,
        client_email: email.trim().toLowerCase(),
        client_name: name.trim(),
        proof_type: "course_enrollment",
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

      setStep("success");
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
          <DialogTitle className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" />
            {step === "success"
              ? (ar ? "تم استلام طلبك" : "Request received")
              : (ar ? "اشترك في الكورس" : "Enroll in course")}
          </DialogTitle>
          <DialogDescription>
            <span className="font-semibold text-foreground">{courseTitle}</span>
            {!isFree && (
              <Badge variant="secondary" className="ms-2">
                {(course.price_cents / 100).toLocaleString()} {course.currency}
              </Badge>
            )}
          </DialogDescription>
        </DialogHeader>

        {step === "details" && (
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{ar ? "الاسم" : "Full name"} *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={ar ? "اسمك بالكامل" : "Your full name"} />
            </div>
            <div className="space-y-2">
              <Label>{ar ? "الإيميل" : "Email"} *</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div className="space-y-2">
              <Label>{ar ? "رقم واتساب (اختياري)" : "WhatsApp number (optional)"}</Label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+20 1XX XXX XXXX" />
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              {isFree
                ? (ar ? "هذا الكورس مجاني — هنفعّل اشتراكك مباشرة." : "This course is free — your enrollment will activate immediately.")
                : (ar ? "بعد التسجيل، هنطلب منك ترفع إيصال الدفع، ويتم تفعيل الكورس بعد المراجعة." : "Next, you'll upload your payment receipt; the course activates after admin review.")}
            </div>
          </div>
        )}

        {step === "proof" && (
          <div className="space-y-4 py-2">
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
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2 col-span-2">
                <Label>{ar ? "المبلغ المدفوع" : "Amount paid"} *</Label>
                <Input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>{ar ? "العملة" : "Currency"}</Label>
                <Select value={currency} onValueChange={onCurrencyChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EGP">EGP — جنيه مصري</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="SAR">SAR</SelectItem>
                    <SelectItem value="AED">AED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {basePrice > 0 && currency.toUpperCase() !== baseCur && (
              <p className="text-xs text-muted-foreground -mt-2">
                {ar
                  ? `سعر الكورس الأساسي: ${basePrice} ${baseCur} • القيمة المقترحة بالعملة المختارة: ${convertedSuggested(currency)} ${currency}`
                  : `Base price: ${basePrice} ${baseCur} • Suggested in selected currency: ${convertedSuggested(currency)} ${currency}`}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{ar ? "رقم العملية" : "Reference / Tx number"}</Label>
                <Input placeholder={ar ? "اختياري" : "Optional"} value={reference} onChange={(e) => setReference(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>{ar ? "تاريخ التحويل" : "Date of transfer"}</Label>
                <Input type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{ar ? "ملاحظات (اختياري)" : "Notes (optional)"}</Label>
              <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={ar ? "أي تفاصيل إضافية" : "Any extra details"} />
            </div>
          </div>
        )}

        {step === "success" && (
          <div className="py-4 text-center space-y-3">
            <div className="mx-auto h-14 w-14 rounded-full bg-emerald-500/15 grid place-items-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            </div>
            <h3 className="font-bold text-lg">
              {isFree
                ? (ar ? "تم تفعيل اشتراكك!" : "You're enrolled!")
                : (ar ? "تم استلام إيصال الدفع" : "Payment receipt received")}
            </h3>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              {isFree
                ? (ar ? "هنبعتلك تفاصيل الدخول للكورس على الإيميل قريبًا." : "We'll send you course access details by email shortly.")
                : (ar
                    ? "هنراجع الإيصال خلال 24 ساعة ونفعّل اشتراكك في الكورس. هتوصلك رسالة على الإيميل."
                    : "We'll review your receipt within 24 hours and activate your enrollment. You'll receive an email confirmation.")}
            </p>
            {enrollmentId && (
              <p className="text-[11px] text-muted-foreground font-mono">
                {ar ? "رقم الطلب" : "Reference"}: {enrollmentId.slice(0, 8)}
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          {step === "details" && (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
                {t("common.cancel")}
              </Button>
              <Button onClick={submitDetails} disabled={submitting}>
                {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> {ar ? "جارٍ..." : "..."}</> : <>
                  {isFree ? (ar ? "تفعيل الاشتراك" : "Enroll free") : (ar ? "التالي" : "Next")} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </>}
              </Button>
            </>
          )}
          {step === "proof" && (
            <>
              <Button variant="outline" onClick={() => setStep("details")} disabled={submitting}>
                {ar ? "رجوع" : "Back"}
              </Button>
              <Button onClick={submitProof} disabled={submitting}>
                {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> {ar ? "جارٍ الإرسال..." : "Submitting..."}</>
                  : <><Upload className="h-4 w-4" /> {ar ? "إرسال الإيصال" : "Submit receipt"}</>}
              </Button>
            </>
          )}
          {step === "success" && (
            <Button onClick={() => onOpenChange(false)} className="w-full">
              {ar ? "تمام" : "Done"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
