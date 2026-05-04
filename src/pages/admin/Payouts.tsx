import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

type Row = {
  id: string; instructor_id: string; amount_cents: number; currency: string;
  status: string; method: string | null; payout_reference: string | null;
  notes: string | null; admin_notes: string | null; requested_at: string;
  processed_at: string | null;
  instructor?: { full_name: string; email: string };
};

export default function AdminPayouts() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [edit, setEdit] = useState<Row | null>(null);
  const [draftStatus, setDraftStatus] = useState<string>("requested");
  const [draftRef, setDraftRef] = useState("");
  const [draftNotes, setDraftNotes] = useState("");

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("instructor_payouts" as any)
      .select("*, instructor:instructors(full_name,email)")
      .order("requested_at", { ascending: false });
    setRows((data as any) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const fmt = (c: number, cur: string) => `${(c / 100).toLocaleString()} ${cur}`;

  const openEdit = (r: Row) => {
    setEdit(r); setDraftStatus(r.status); setDraftRef(r.payout_reference ?? ""); setDraftNotes(r.admin_notes ?? "");
  };

  const save = async () => {
    if (!edit) return;
    const patch: any = {
      status: draftStatus,
      payout_reference: draftRef || null,
      admin_notes: draftNotes || null,
    };
    if (draftStatus === "paid") {
      patch.processed_at = new Date().toISOString();
    }
    const { error } = await supabase.from("instructor_payouts" as any).update(patch).eq("id", edit.id);
    if (error) { toast.error(error.message); return; }

    // If marked paid: add wallet tx + decrement balance
    if (draftStatus === "paid" && edit.status !== "paid") {
      await supabase.from("wallet_transactions" as any).insert({
        instructor_id: edit.instructor_id,
        payout_id: edit.id,
        tx_type: "payout",
        status: "paid",
        currency: edit.currency,
        gross_amount_cents: edit.amount_cents,
        instructor_amount_cents: -edit.amount_cents,
        description: `Payout ${edit.id.slice(0, 8)}`,
      });
      // Update wallet
      const { data: w } = await supabase.from("instructor_wallets" as any)
        .select("balance_cents,total_paid_out_cents").eq("instructor_id", edit.instructor_id).maybeSingle();
      if (w) {
        await supabase.from("instructor_wallets" as any).update({
          balance_cents: (w as any).balance_cents - edit.amount_cents,
          total_paid_out_cents: (w as any).total_paid_out_cents + edit.amount_cents,
        }).eq("instructor_id", edit.instructor_id);
      }
    }

    toast.success(ar ? "تم التحديث" : "Updated");
    setEdit(null); load();
  };

  return (
    <AdminLayout title={ar ? "طلبات صرف المدربين" : "Instructor Payouts"}>
      <Card>
        <CardHeader><CardTitle>{ar ? "كل الطلبات" : "All requests"}</CardTitle></CardHeader>
        <CardContent>
          {loading ? <p className="text-sm text-muted-foreground">{ar ? "جارٍ التحميل..." : "Loading..."}</p>
          : rows.length === 0 ? <p className="text-sm text-muted-foreground">{ar ? "لا يوجد" : "None"}</p>
          : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>{ar ? "التاريخ" : "Date"}</TableHead>
                  <TableHead>{ar ? "المدرب" : "Instructor"}</TableHead>
                  <TableHead>{ar ? "المبلغ" : "Amount"}</TableHead>
                  <TableHead>{ar ? "الطريقة" : "Method"}</TableHead>
                  <TableHead>{ar ? "الحالة" : "Status"}</TableHead>
                  <TableHead></TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="text-xs">{new Date(r.requested_at).toLocaleDateString()}</TableCell>
                      <TableCell><div className="font-medium">{r.instructor?.full_name}</div><div className="text-xs text-muted-foreground">{r.instructor?.email}</div></TableCell>
                      <TableCell className="font-semibold">{fmt(r.amount_cents, r.currency)}</TableCell>
                      <TableCell className="text-xs">{r.method ?? "—"}</TableCell>
                      <TableCell><Badge variant={r.status === "paid" ? "default" : "secondary"}>{r.status}</Badge></TableCell>
                      <TableCell><Button size="sm" variant="outline" onClick={() => openEdit(r)}>{ar ? "إدارة" : "Manage"}</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!edit} onOpenChange={(v) => !v && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{ar ? "إدارة طلب الصرف" : "Manage payout"}</DialogTitle></DialogHeader>
          {edit && (
            <div className="space-y-3 py-2">
              <p className="text-sm">{edit.instructor?.full_name} — <span className="font-mono">{fmt(edit.amount_cents, edit.currency)}</span></p>
              <div>
                <Label>{ar ? "الحالة" : "Status"}</Label>
                <Select value={draftStatus} onValueChange={setDraftStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="requested">requested</SelectItem>
                    <SelectItem value="approved">approved</SelectItem>
                    <SelectItem value="processing">processing</SelectItem>
                    <SelectItem value="paid">paid</SelectItem>
                    <SelectItem value="rejected">rejected</SelectItem>
                    <SelectItem value="cancelled">cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>{ar ? "مرجع التحويل" : "Payout reference"}</Label><Input value={draftRef} onChange={(e) => setDraftRef(e.target.value)} /></div>
              <div><Label>{ar ? "ملاحظات" : "Admin notes"}</Label><Textarea rows={2} value={draftNotes} onChange={(e) => setDraftNotes(e.target.value)} /></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEdit(null)}>{ar ? "إلغاء" : "Cancel"}</Button>
            <Button onClick={save}>{ar ? "حفظ" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
