import { useEffect, useState, useCallback, useMemo } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Clock, Smartphone, ShieldAlert, Plus, Calendar, Search, Trash2, Pause, Play } from "lucide-react";

type SubStatus = "pending_payment" | "active" | "expired" | "cancelled" | "paused";
type Subscription = {
  id: string;
  student_user_id: string;
  student_email: string;
  plan_id: string;
  locked_price_cents: number;
  locked_currency: string;
  billing_period: string;
  status: SubStatus;
  started_at: string | null;
  expires_at: string | null;
  cancelled_at: string | null;
  auto_renew: boolean;
  payment_method: string | null;
  payment_reference: string | null;
  payment_proof_url: string | null;
  applied_coupon_code: string | null;
  discount_amount_cents: number | null;
  notes: string | null;
  created_at: string;
};
type Plan = { id: string; name_en: string; name_ar: string; tier: string };
type Device = {
  id: string; subscription_id: string; user_id: string;
  device_fingerprint: string; device_label: string | null;
  user_agent: string | null; last_ip: string | null;
  first_seen_at: string; last_seen_at: string; is_active: boolean;
};
type AccessLog = {
  id: string; user_id: string | null; user_email: string | null;
  lesson_id: string | null; course_id: string | null;
  result: string; ip_address: string | null; user_agent: string | null;
  device_fingerprint: string | null; metadata: Record<string, unknown> | null;
  created_at: string;
};

const STATUS_META: Record<SubStatus, { label_ar: string; label_en: string; color: string }> = {
  pending_payment: { label_ar: "في انتظار الدفع", label_en: "Pending payment", color: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  active: { label_ar: "نشط", label_en: "Active", color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
  expired: { label_ar: "منتهي", label_en: "Expired", color: "bg-muted text-muted-foreground" },
  cancelled: { label_ar: "ملغي", label_en: "Cancelled", color: "bg-destructive/10 text-destructive" },
  paused: { label_ar: "متوقف", label_en: "Paused", color: "bg-blue-500/10 text-blue-700 dark:text-blue-400" },
};

const LearningSubscriptions = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";

  const [subs, setSubs] = useState<Subscription[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<SubStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Subscription | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [s, p, d, l] = await Promise.all([
      supabase.from("student_subscriptions").select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("subscription_plans").select("id, name_en, name_ar, tier"),
      supabase.from("subscription_devices").select("*").order("last_seen_at", { ascending: false }).limit(500),
      supabase.from("lesson_access_logs").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    if (s.data) setSubs(s.data as Subscription[]);
    if (p.data) setPlans(p.data as Plan[]);
    if (d.data) setDevices(d.data as Device[]);
    if (l.data) setLogs(l.data as AccessLog[]);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const filtered = useMemo(() => {
    return subs.filter((s) => {
      if (filter !== "all" && s.status !== filter) return false;
      if (search && !s.student_email.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [subs, filter, search]);

  const stats = useMemo(() => ({
    active: subs.filter((s) => s.status === "active").length,
    pending: subs.filter((s) => s.status === "pending_payment").length,
    expired: subs.filter((s) => s.status === "expired").length,
    total: subs.length,
  }), [subs]);

  const planById = (id: string) => plans.find((p) => p.id === id);

  const updateStatus = async (sub: Subscription, status: SubStatus, extraDays?: number) => {
    const updates: Partial<Subscription> = { status };
    if (status === "active") {
      updates.started_at = sub.started_at ?? new Date().toISOString();
      const days = extraDays ?? (sub.billing_period === "yearly" ? 365 : 30);
      updates.expires_at = new Date(Date.now() + days * 86400000).toISOString();
    }
    if (status === "cancelled") updates.cancelled_at = new Date().toISOString();
    const { error } = await supabase.from("student_subscriptions").update(updates).eq("id", sub.id);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم التحديث" : "Updated");
    refresh();
  };

  const extendDays = async (sub: Subscription, days: number) => {
    const base = sub.expires_at ? new Date(sub.expires_at) : new Date();
    const newExp = new Date(Math.max(base.getTime(), Date.now()) + days * 86400000).toISOString();
    const { error } = await supabase
      .from("student_subscriptions")
      .update({ expires_at: newExp, status: "active" })
      .eq("id", sub.id);
    if (error) return toast.error(error.message);
    toast.success(isAr ? `تم تمديد ${days} يوم` : `Extended ${days} days`);
    refresh();
  };

  const deactivateDevice = async (deviceId: string) => {
    const { error } = await supabase
      .from("subscription_devices")
      .update({ is_active: false })
      .eq("id", deviceId);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم إيقاف الجهاز" : "Device deactivated");
    refresh();
  };

  return (
    <AdminLayout
      title={isAr ? "إدارة الاشتراكات" : "Learning Subscriptions"}
      description={isAr ? "اشتراكات الطلاب، الأجهزة، وسجل الوصول للدروس." : "Student subscriptions, devices, and lesson access logs."}
    >
      {loading ? (
        <div className="text-center text-muted-foreground py-12">{isAr ? "جاري التحميل..." : "Loading..."}</div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <Stat icon={CheckCircle2} label={isAr ? "نشط" : "Active"} value={stats.active} color="text-emerald-500" />
            <Stat icon={Clock} label={isAr ? "في الانتظار" : "Pending"} value={stats.pending} color="text-amber-500" />
            <Stat icon={XCircle} label={isAr ? "منتهي" : "Expired"} value={stats.expired} color="text-muted-foreground" />
            <Stat icon={Smartphone} label={isAr ? "أجهزة نشطة" : "Active devices"} value={devices.filter((d) => d.is_active).length} color="text-primary" />
          </div>

          <Tabs defaultValue="subscriptions">
            <TabsList>
              <TabsTrigger value="subscriptions">{isAr ? "الاشتراكات" : "Subscriptions"}</TabsTrigger>
              <TabsTrigger value="devices">{isAr ? "الأجهزة" : "Devices"}</TabsTrigger>
              <TabsTrigger value="logs">{isAr ? "سجل الوصول" : "Access logs"}</TabsTrigger>
            </TabsList>

            {/* SUBSCRIPTIONS TAB */}
            <TabsContent value="subscriptions" className="mt-4 space-y-4">
              <div className="flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input className="pl-9" placeholder={isAr ? "بحث بالإيميل..." : "Search by email..."} value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                <Select value={filter} onValueChange={(v) => setFilter(v as SubStatus | "all")}>
                  <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{isAr ? "كل الحالات" : "All statuses"}</SelectItem>
                    {Object.entries(STATUS_META).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{isAr ? v.label_ar : v.label_en}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Card>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs">
                      <tr>
                        <th className="text-start p-3">{isAr ? "الطالب" : "Student"}</th>
                        <th className="text-start p-3">{isAr ? "الخطة" : "Plan"}</th>
                        <th className="text-start p-3">{isAr ? "الحالة" : "Status"}</th>
                        <th className="text-start p-3">{isAr ? "ينتهي" : "Expires"}</th>
                        <th className="text-start p-3">{isAr ? "السعر" : "Price"}</th>
                        <th className="text-end p-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((s) => {
                        const plan = planById(s.plan_id);
                        const meta = STATUS_META[s.status];
                        const expSoon = s.expires_at && new Date(s.expires_at).getTime() - Date.now() < 7 * 86400000 && s.status === "active";
                        return (
                          <tr key={s.id} className="border-t border-border hover:bg-muted/30">
                            <td className="p-3">
                              <div className="font-semibold text-xs">{s.student_email}</div>
                              <div className="text-[10px] text-muted-foreground font-mono">{s.student_user_id.slice(0, 8)}…</div>
                            </td>
                            <td className="p-3">
                              <div className="font-semibold text-xs">{plan ? (isAr ? plan.name_ar : plan.name_en) : "—"}</div>
                              <Badge variant="outline" className="text-[10px] mt-0.5">{plan?.tier}</Badge>
                            </td>
                            <td className="p-3">
                              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.color}`}>
                                {isAr ? meta.label_ar : meta.label_en}
                              </span>
                            </td>
                            <td className="p-3 text-xs">
                              {s.expires_at ? (
                                <div>
                                  <div>{new Date(s.expires_at).toLocaleDateString()}</div>
                                  {expSoon && <div className="text-[10px] text-amber-600 font-semibold">{isAr ? "قريب الانتهاء" : "Soon"}</div>}
                                </div>
                              ) : "—"}
                            </td>
                            <td className="p-3 font-mono text-xs">
                              {(s.locked_price_cents / 100).toLocaleString()} {s.locked_currency}
                              <div className="text-[10px] text-muted-foreground">/{s.billing_period}</div>
                            </td>
                            <td className="p-3 text-end">
                              <Button size="sm" variant="ghost" onClick={() => setEditing(s)}>{isAr ? "إدارة" : "Manage"}</Button>
                            </td>
                          </tr>
                        );
                      })}
                      {filtered.length === 0 && (
                        <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">{isAr ? "لا توجد اشتراكات" : "No subscriptions"}</td></tr>
                      )}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* DEVICES TAB */}
            <TabsContent value="devices" className="mt-4">
              <Card>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs">
                      <tr>
                        <th className="text-start p-3">{isAr ? "الجهاز" : "Device"}</th>
                        <th className="text-start p-3">{isAr ? "الاشتراك" : "Subscription"}</th>
                        <th className="text-start p-3">{isAr ? "آخر ظهور" : "Last seen"}</th>
                        <th className="text-start p-3">IP</th>
                        <th className="text-start p-3">{isAr ? "الحالة" : "Status"}</th>
                        <th className="text-end p-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {devices.map((d) => {
                        const sub = subs.find((s) => s.id === d.subscription_id);
                        return (
                          <tr key={d.id} className="border-t border-border">
                            <td className="p-3">
                              <div className="text-xs font-mono">{d.device_fingerprint.slice(0, 16)}…</div>
                              <div className="text-[10px] text-muted-foreground truncate max-w-[200px]">{d.user_agent ?? "—"}</div>
                            </td>
                            <td className="p-3 text-xs">{sub?.student_email ?? "—"}</td>
                            <td className="p-3 text-xs">{new Date(d.last_seen_at).toLocaleString()}</td>
                            <td className="p-3 text-xs font-mono">{d.last_ip ?? "—"}</td>
                            <td className="p-3">
                              <Badge variant={d.is_active ? "default" : "outline"}>{d.is_active ? (isAr ? "نشط" : "Active") : (isAr ? "متوقف" : "Inactive")}</Badge>
                            </td>
                            <td className="p-3 text-end">
                              {d.is_active && (
                                <Button size="sm" variant="ghost" onClick={() => deactivateDevice(d.id)}>
                                  <Trash2 className="h-3 w-3 me-1" /> {isAr ? "إيقاف" : "Revoke"}
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {devices.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">{isAr ? "لا توجد أجهزة" : "No devices"}</td></tr>}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ACCESS LOGS TAB */}
            <TabsContent value="logs" className="mt-4">
              <Card>
                <CardContent className="p-0 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs">
                      <tr>
                        <th className="text-start p-3">{isAr ? "الوقت" : "Time"}</th>
                        <th className="text-start p-3">{isAr ? "المستخدم" : "User"}</th>
                        <th className="text-start p-3">{isAr ? "النتيجة" : "Result"}</th>
                        <th className="text-start p-3">IP</th>
                        <th className="text-start p-3">{isAr ? "تفاصيل" : "Details"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((l) => {
                        const isDenied = l.result.startsWith("denied");
                        return (
                          <tr key={l.id} className="border-t border-border">
                            <td className="p-3 text-xs whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                            <td className="p-3 text-xs">{l.user_email ?? l.user_id?.slice(0, 8) ?? "—"}</td>
                            <td className="p-3">
                              <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold ${isDenied ? "bg-destructive/10 text-destructive" : "bg-emerald-500/10 text-emerald-700"}`}>
                                {isDenied && <ShieldAlert className="h-3 w-3" />}
                                {l.result}
                              </span>
                            </td>
                            <td className="p-3 text-xs font-mono">{l.ip_address ?? "—"}</td>
                            <td className="p-3 text-[10px] text-muted-foreground max-w-[300px] truncate">
                              {l.metadata ? JSON.stringify(l.metadata) : "—"}
                            </td>
                          </tr>
                        );
                      })}
                      {logs.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">{isAr ? "لا توجد سجلات" : "No logs"}</td></tr>}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* MANAGE SUBSCRIPTION DIALOG */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{isAr ? "إدارة اشتراك" : "Manage subscription"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="rounded-lg bg-muted/50 p-3 text-sm space-y-1">
                <div><span className="text-muted-foreground">{isAr ? "الإيميل: " : "Email: "}</span><span className="font-semibold">{editing.student_email}</span></div>
                <div><span className="text-muted-foreground">{isAr ? "الخطة: " : "Plan: "}</span>{planById(editing.plan_id)?.name_en}</div>
                <div><span className="text-muted-foreground">{isAr ? "السعر المثبّت: " : "Locked price: "}</span><span className="font-mono">{(editing.locked_price_cents / 100).toLocaleString()} {editing.locked_currency}</span></div>
                {editing.expires_at && <div><span className="text-muted-foreground">{isAr ? "ينتهي: " : "Expires: "}</span>{new Date(editing.expires_at).toLocaleString()}</div>}
                {editing.payment_proof_url && <div><a href={editing.payment_proof_url} target="_blank" rel="noopener noreferrer" className="text-primary underline text-xs">{isAr ? "عرض إثبات الدفع" : "View payment proof"}</a></div>}
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-semibold">{isAr ? "إجراءات سريعة" : "Quick actions"}</Label>
                <div className="grid grid-cols-2 gap-2">
                  {editing.status !== "active" && (
                    <Button size="sm" onClick={() => updateStatus(editing, "active")}>
                      <CheckCircle2 className="h-3 w-3 me-1" /> {isAr ? "تفعيل" : "Activate"}
                    </Button>
                  )}
                  {editing.status === "active" && (
                    <Button size="sm" variant="outline" onClick={() => updateStatus(editing, "paused")}>
                      <Pause className="h-3 w-3 me-1" /> {isAr ? "إيقاف مؤقت" : "Pause"}
                    </Button>
                  )}
                  {editing.status === "paused" && (
                    <Button size="sm" onClick={() => updateStatus(editing, "active")}>
                      <Play className="h-3 w-3 me-1" /> {isAr ? "استئناف" : "Resume"}
                    </Button>
                  )}
                  <Button size="sm" variant="destructive" onClick={() => updateStatus(editing, "cancelled")}>
                    <XCircle className="h-3 w-3 me-1" /> {isAr ? "إلغاء" : "Cancel"}
                  </Button>
                </div>

                <Label className="text-sm font-semibold mt-3 block">{isAr ? "تمديد الاشتراك" : "Extend subscription"}</Label>
                <div className="grid grid-cols-3 gap-2">
                  <Button size="sm" variant="outline" onClick={() => extendDays(editing, 7)}>+7 {isAr ? "أيام" : "days"}</Button>
                  <Button size="sm" variant="outline" onClick={() => extendDays(editing, 30)}>+30 {isAr ? "يوم" : "days"}</Button>
                  <Button size="sm" variant="outline" onClick={() => extendDays(editing, 365)}>+365 {isAr ? "يوم" : "days"}</Button>
                </div>
              </div>

              {editing.notes && (
                <div className="text-xs text-muted-foreground">
                  <div className="font-semibold">{isAr ? "ملاحظات:" : "Notes:"}</div>
                  <div className="whitespace-pre-wrap">{editing.notes}</div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

function Stat({ icon: Icon, label, value, color }: { icon: typeof CheckCircle2; label: string; value: number; color: string }) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-secondary"><Icon className={`h-5 w-5 ${color}`} /></div>
        <div>
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="text-xl font-bold">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}

export default LearningSubscriptions;
