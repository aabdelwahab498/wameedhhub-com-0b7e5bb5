import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Settings, Loader2, History } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

interface Props {
  orderId: string;
  clientEmail: string;
  onChanged: () => void;
}

interface Plan { id: string; name_en: string; name_ar: string; }
interface AuditEntry {
  id: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
  performed_by: string | null;
}

export function SubscriptionActionsDialog({ orderId, clientEmail, onChanged }: Props) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState(30);
  const [reason, setReason] = useState("");
  const [newPlanId, setNewPlanId] = useState<string>("");
  const [planNote, setPlanNote] = useState("");
  const [plans, setPlans] = useState<Plan[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);

  useEffect(() => {
    if (!open) return;
    supabase.from("pricing_plans").select("id, name_en, name_ar").eq("active", true).order("position")
      .then(({ data }) => setPlans((data ?? []) as Plan[]));
    supabase.from("subscription_audit_log").select("*").eq("subscription_order_id", orderId).order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => setAudit((data ?? []) as AuditEntry[]));
  }, [open, orderId]);

  const refresh = async () => {
    const { data } = await supabase.from("subscription_audit_log").select("*").eq("subscription_order_id", orderId).order("created_at", { ascending: false }).limit(20);
    setAudit((data ?? []) as AuditEntry[]);
    onChanged();
  };

  const extend = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("admin_extend_subscription", { _order_id: orderId, _days: days, _note: null });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(ar ? `تم تمديد الاشتراك ${days} يوم` : `Extended by ${days} days`);
    setDays(30);
    refresh();
  };

  const cancel = async () => {
    if (!confirm(ar ? "تأكيد إلغاء الاشتراك؟" : "Confirm cancellation?")) return;
    setBusy(true);
    const { error } = await supabase.rpc("admin_cancel_subscription", { _order_id: orderId, _reason: reason || null });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(ar ? "تم إلغاء الاشتراك" : "Subscription cancelled");
    setReason("");
    refresh();
  };

  const reactivate = async () => {
    setBusy(true);
    const { error } = await supabase.rpc("admin_reactivate_subscription", { _order_id: orderId });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(ar ? "تمت إعادة التفعيل" : "Reactivated");
    refresh();
  };

  const changePlan = async () => {
    if (!newPlanId) return toast.error(ar ? "اختر باقة" : "Select a plan");
    setBusy(true);
    const { error } = await supabase.rpc("admin_change_subscription_plan", { _order_id: orderId, _new_plan_id: newPlanId, _note: planNote || null });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(ar ? "تم تغيير الباقة" : "Plan changed");
    setPlanNote("");
    refresh();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" title={ar ? "تحكم متقدم" : "Advanced controls"}>
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{ar ? "إدارة الاشتراك" : "Manage subscription"} — <span className="text-sm font-normal text-muted-foreground">{clientEmail}</span></DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="extend">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="extend">{ar ? "تمديد" : "Extend"}</TabsTrigger>
            <TabsTrigger value="plan">{ar ? "تغيير باقة" : "Change plan"}</TabsTrigger>
            <TabsTrigger value="lifecycle">{ar ? "إلغاء/تفعيل" : "Cancel/Reactivate"}</TabsTrigger>
            <TabsTrigger value="audit"><History className="h-3.5 w-3.5 me-1" />Audit</TabsTrigger>
          </TabsList>

          <TabsContent value="extend" className="space-y-3 pt-4">
            <Label>{ar ? "عدد الأيام للتمديد" : "Days to extend"}</Label>
            <div className="flex gap-2">
              <Input type="number" value={days} onChange={(e) => setDays(parseInt(e.target.value) || 0)} className="w-32" />
              <div className="flex gap-1">
                {[7, 30, 90, 365].map((d) => (
                  <Button key={d} type="button" size="sm" variant="outline" onClick={() => setDays(d)}>{d}</Button>
                ))}
              </div>
            </div>
            <Button onClick={extend} disabled={busy || days === 0}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{ar ? "تمديد" : "Extend"}</Button>
          </TabsContent>

          <TabsContent value="plan" className="space-y-3 pt-4">
            <Label>{ar ? "الباقة الجديدة" : "New plan"}</Label>
            <Select value={newPlanId} onValueChange={setNewPlanId}>
              <SelectTrigger><SelectValue placeholder={ar ? "اختر باقة" : "Select plan"} /></SelectTrigger>
              <SelectContent>
                {plans.map((p) => <SelectItem key={p.id} value={p.id}>{ar ? p.name_ar : p.name_en}</SelectItem>)}
              </SelectContent>
            </Select>
            <Label>{ar ? "ملاحظة (اختياري)" : "Note (optional)"}</Label>
            <Textarea value={planNote} onChange={(e) => setPlanNote(e.target.value)} rows={2} />
            <Button onClick={changePlan} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{ar ? "تغيير الباقة" : "Change plan"}</Button>
          </TabsContent>

          <TabsContent value="lifecycle" className="space-y-3 pt-4">
            <Label>{ar ? "سبب الإلغاء (اختياري)" : "Cancellation reason (optional)"}</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
            <div className="flex gap-2">
              <Button variant="destructive" onClick={cancel} disabled={busy}>{ar ? "إلغاء الاشتراك" : "Cancel subscription"}</Button>
              <Button variant="outline" onClick={reactivate} disabled={busy}>{ar ? "إعادة تفعيل" : "Reactivate"}</Button>
            </div>
          </TabsContent>

          <TabsContent value="audit" className="pt-4">
            <div className="max-h-80 overflow-y-auto space-y-2">
              {audit.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">{ar ? "لا يوجد سجل بعد" : "No history yet"}</p>
              ) : audit.map((a) => (
                <div key={a.id} className="p-3 rounded-lg border border-border text-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className="font-mono text-[10px]">{a.action}</Badge>
                    <span className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString(ar ? "ar-EG" : undefined)}</span>
                  </div>
                  <pre className="text-xs text-muted-foreground whitespace-pre-wrap break-all">{JSON.stringify(a.details, null, 2)}</pre>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
