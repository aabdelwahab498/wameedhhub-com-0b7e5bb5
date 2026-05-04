import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Wallet, BookOpen, TrendingUp, Send, ShieldAlert } from "lucide-react";

type Instructor = {
  id: string; full_name: string; email: string; user_id: string | null;
  default_platform_share_percent: number;
};
type WalletRow = {
  balance_cents: number; total_earned_cents: number; total_paid_out_cents: number; currency: string;
};
type Tx = {
  id: string; created_at: string; tx_type: string; status: string;
  gross_amount_cents: number; instructor_amount_cents: number;
  share_percent_snapshot: number | null; description: string | null;
  course_id: string | null; currency: string;
};
type Course = {
  id: string; title_ar: string; title_en: string;
  enrollment_count: number; price_cents: number; currency: string;
  partnership_type: string; platform_share_percent: number | null;
};
type Payout = {
  id: string; amount_cents: number; currency: string; status: string;
  requested_at: string; method: string | null; admin_notes: string | null;
};

export default function InstructorDashboard() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const nav = useNavigate();
  const [me, setMe] = useState<Instructor | null>(null);
  const [wallet, setWallet] = useState<WalletRow | null>(null);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [openPayout, setOpenPayout] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutMethod, setPayoutMethod] = useState("");
  const [payoutNotes, setPayoutNotes] = useState("");

  useEffect(() => {
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      if (!sess.session) { nav("/auth"); return; }

      const { data: prof } = await supabase
        .from("instructors" as any).select("*")
        .eq("user_id", sess.session.user.id).maybeSingle();
      if (!prof) { setForbidden(true); setLoading(false); return; }
      const ins = prof as any as Instructor;
      setMe(ins);

      const [{ data: w }, { data: t }, { data: c }, { data: p }] = await Promise.all([
        supabase.from("instructor_wallets" as any).select("*").eq("instructor_id", ins.id).maybeSingle(),
        supabase.from("wallet_transactions" as any).select("*").eq("instructor_id", ins.id).order("created_at", { ascending: false }).limit(50),
        supabase.from("courses").select("id,title_ar,title_en,enrollment_count,price_cents,currency,partnership_type,platform_share_percent").eq("instructor_id", ins.id),
        supabase.from("instructor_payouts" as any).select("*").eq("instructor_id", ins.id).order("requested_at", { ascending: false }),
      ]);
      setWallet((w as any) ?? null);
      setTxs((t as any) ?? []);
      setCourses((c as any) ?? []);
      setPayouts((p as any) ?? []);
      setLoading(false);
    })();
  }, [nav]);

  const fmt = (c: number, cur: string) => `${(c / 100).toLocaleString()} ${cur}`;

  const requestPayout = async () => {
    if (!me) return;
    const amt = Math.round(parseFloat(payoutAmount) * 100);
    if (!amt || amt <= 0) { toast.error(ar ? "أدخل مبلغاً صحيحاً" : "Enter valid amount"); return; }
    if (wallet && amt > wallet.balance_cents) {
      toast.error(ar ? "المبلغ أكبر من رصيدك المتاح" : "Amount exceeds available balance");
      return;
    }
    const { error } = await supabase.from("instructor_payouts" as any).insert({
      instructor_id: me.id, amount_cents: amt, currency: wallet?.currency ?? "USD",
      status: "requested", method: payoutMethod || null, notes: payoutNotes || null,
    });
    if (error) { toast.error(error.message); return; }
    toast.success(ar ? "تم إرسال طلب الصرف" : "Payout requested");
    setOpenPayout(false); setPayoutAmount(""); setPayoutMethod(""); setPayoutNotes("");
    const { data: p } = await supabase.from("instructor_payouts" as any).select("*")
      .eq("instructor_id", me.id).order("requested_at", { ascending: false });
    setPayouts((p as any) ?? []);
  };

  if (loading) {
    return <div className="min-h-screen grid place-items-center text-muted-foreground">{ar ? "جارٍ التحميل..." : "Loading..."}</div>;
  }

  if (forbidden) {
    return (
      <div className="min-h-screen grid place-items-center p-4">
        <Card className="max-w-md">
          <CardHeader><CardTitle className="flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-destructive" />{ar ? "غير مصرح" : "Not authorized"}</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {ar ? "هذا الحساب غير مربوط بأي ملف مدرب. تواصل مع الإدارة." : "This account isn't linked to any instructor profile. Contact admin."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{ar ? `مرحباً، ${me?.full_name}` : `Welcome, ${me?.full_name}`}</h1>
        <p className="text-sm text-muted-foreground">
          {ar ? "لوحة المدرب — أرباحك، كورساتك، وطلبات الصرف." : "Instructor dashboard — your earnings, courses, and payouts."}
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Wallet className="h-4 w-4" />{ar ? "الرصيد المتاح" : "Available balance"}</CardTitle></CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{wallet ? fmt(wallet.balance_cents, wallet.currency) : "—"}</p>
            <Button className="mt-3 w-full" size="sm" onClick={() => setOpenPayout(true)} disabled={!wallet || wallet.balance_cents <= 0}>
              <Send className="h-4 w-4" />{ar ? "طلب صرف" : "Request payout"}
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4" />{ar ? "إجمالي الأرباح" : "Total earned"}</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold">{wallet ? fmt(wallet.total_earned_cents, wallet.currency) : "—"}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">{ar ? "إجمالي المصروف" : "Total paid out"}</CardTitle></CardHeader>
          <CardContent><p className="text-3xl font-bold">{wallet ? fmt(wallet.total_paid_out_cents, wallet.currency) : "—"}</p></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5" />{ar ? "كورساتي" : "My courses"}</CardTitle></CardHeader>
        <CardContent>
          {courses.length === 0 ? (
            <p className="text-sm text-muted-foreground">{ar ? "لا توجد كورسات مرتبطة بك" : "No courses assigned to you"}</p>
          ) : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>{ar ? "العنوان" : "Title"}</TableHead>
                <TableHead>{ar ? "النوع" : "Type"}</TableHead>
                <TableHead>{ar ? "السعر" : "Price"}</TableHead>
                <TableHead>{ar ? "نسبة المنصة" : "Platform %"}</TableHead>
                <TableHead>{ar ? "عدد الطلاب" : "Enrollments"}</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {courses.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{ar ? c.title_ar : c.title_en}</TableCell>
                    <TableCell><Badge variant={c.partnership_type === "partner" ? "default" : "secondary"}>{c.partnership_type}</Badge></TableCell>
                    <TableCell>{fmt(c.price_cents, c.currency)}</TableCell>
                    <TableCell>{c.platform_share_percent ?? me?.default_platform_share_percent}%</TableCell>
                    <TableCell>{c.enrollment_count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <p className="text-xs text-muted-foreground mt-3">
            {ar ? "🔒 لأسباب أمنية لا تظهر بيانات اتصال الطلاب — كل التواصل عبر النظام." : "🔒 For security, student contact details are not shown — all communication is via the platform."}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{ar ? "حركات المحفظة" : "Wallet transactions"}</CardTitle></CardHeader>
        <CardContent>
          {txs.length === 0 ? (
            <p className="text-sm text-muted-foreground">{ar ? "لا توجد حركات بعد" : "No transactions yet"}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>{ar ? "التاريخ" : "Date"}</TableHead>
                  <TableHead>{ar ? "النوع" : "Type"}</TableHead>
                  <TableHead>{ar ? "إجمالي البيع" : "Gross"}</TableHead>
                  <TableHead>{ar ? "نصيبك" : "Your share"}</TableHead>
                  <TableHead>{ar ? "النسبة" : "Share"}</TableHead>
                  <TableHead>{ar ? "الحالة" : "Status"}</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {txs.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="text-xs">{new Date(t.created_at).toLocaleDateString()}</TableCell>
                      <TableCell><Badge variant="outline">{t.tx_type}</Badge></TableCell>
                      <TableCell>{fmt(t.gross_amount_cents, t.currency)}</TableCell>
                      <TableCell className="font-semibold">{fmt(t.instructor_amount_cents, t.currency)}</TableCell>
                      <TableCell>{t.share_percent_snapshot ? `${100 - Number(t.share_percent_snapshot)}%` : "—"}</TableCell>
                      <TableCell><Badge>{t.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{ar ? "طلبات الصرف" : "Payout requests"}</CardTitle></CardHeader>
        <CardContent>
          {payouts.length === 0 ? (
            <p className="text-sm text-muted-foreground">{ar ? "لا توجد طلبات بعد" : "No payouts yet"}</p>
          ) : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>{ar ? "التاريخ" : "Date"}</TableHead>
                <TableHead>{ar ? "المبلغ" : "Amount"}</TableHead>
                <TableHead>{ar ? "الطريقة" : "Method"}</TableHead>
                <TableHead>{ar ? "الحالة" : "Status"}</TableHead>
                <TableHead>{ar ? "ملاحظات" : "Notes"}</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {payouts.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs">{new Date(p.requested_at).toLocaleDateString()}</TableCell>
                    <TableCell className="font-semibold">{fmt(p.amount_cents, p.currency)}</TableCell>
                    <TableCell className="text-xs">{p.method ?? "—"}</TableCell>
                    <TableCell><Badge variant={p.status === "paid" ? "default" : "secondary"}>{p.status}</Badge></TableCell>
                    <TableCell className="text-xs">{p.admin_notes ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={openPayout} onOpenChange={setOpenPayout}>
        <DialogContent>
          <DialogHeader><DialogTitle>{ar ? "طلب صرف جديد" : "New payout request"}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>{ar ? "المبلغ" : "Amount"} ({wallet?.currency})</Label>
              <Input type="number" step="0.01" min="0"
                value={payoutAmount} onChange={(e) => setPayoutAmount(e.target.value)} />
              <p className="text-xs text-muted-foreground mt-1">
                {ar ? "الرصيد المتاح" : "Available"}: {wallet ? fmt(wallet.balance_cents, wallet.currency) : "—"}
              </p>
            </div>
            <div>
              <Label>{ar ? "طريقة الاستلام" : "Payout method"}</Label>
              <Input placeholder="InstaPay / Wise / Bank..." value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)} />
            </div>
            <div>
              <Label>{ar ? "ملاحظات" : "Notes"}</Label>
              <Textarea rows={2} value={payoutNotes} onChange={(e) => setPayoutNotes(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenPayout(false)}>{ar ? "إلغاء" : "Cancel"}</Button>
            <Button onClick={requestPayout}><Send className="h-4 w-4" />{ar ? "إرسال الطلب" : "Submit"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
