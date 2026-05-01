import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Phone, Mail, MessageCircle, Clock, CheckCircle2, XCircle, Headphones, Loader2, UserCheck } from "lucide-react";
import { MessengerIcon } from "@/components/icons/MessengerIcon";

type Channel = "whatsapp" | "phone" | "email" | "messenger";
interface TeamMember { user_id: string; email: string; full_name: string | null; }

type Status = "pending" | "contacted" | "in_progress" | "closed";

interface HandoffRequest {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  messenger: string | null;
  preferred_channel: string | null;
  business_type: string | null;
  market: string | null;
  lang: string | null;
  message: string | null;
  source: string | null;
  status: Status;
  contacted_at: string | null;
  notes: string | null;
  created_at: string;
  assigned_to: string | null;
  assigned_by: string | null;
  assigned_at: string | null;
  assigned_channel: Channel | null;
  assignment_note: string | null;
}

const STATUS_META: Record<Status, { ar: string; en: string; color: string; icon: typeof Clock }> = {
  pending:     { ar: "بانتظار التواصل", en: "Pending",     color: "bg-amber-100 text-amber-800 border-amber-300", icon: Clock },
  contacted:   { ar: "تم التواصل",       en: "Contacted",    color: "bg-blue-100 text-blue-800 border-blue-300",   icon: CheckCircle2 },
  in_progress: { ar: "قيد المتابعة",     en: "In progress",  color: "bg-violet-100 text-violet-800 border-violet-300", icon: Headphones },
  closed:      { ar: "مغلق",             en: "Closed",       color: "bg-muted text-muted-foreground border-border",     icon: XCircle },
};

export default function SupportHandoffPage() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [items, setItems] = useState<HandoffRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Status | "all">("pending");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [assignDraft, setAssignDraft] = useState<Record<string, { user_id: string; channel: Channel; note: string }>>({});

  const loadTeam = async () => {
    const { data, error } = await supabase.rpc("admin_list_team_members");
    if (error) return;
    setTeam((data ?? []).map((m: any) => ({ user_id: m.user_id, email: m.email, full_name: m.full_name })));
  };

  const memberLabel = (id: string | null) => {
    if (!id) return null;
    const m = team.find((x) => x.user_id === id);
    return m ? (m.full_name?.trim() || m.email) : (isAr ? "عضو محذوف" : "Removed member");
  };

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("support_handoff_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setItems((data ?? []) as HandoffRequest[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    loadTeam();
    const ch = supabase
      .channel("support_handoff_realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "support_handoff_requests" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, []);

  const assignToMember = async (id: string) => {
    const draft = assignDraft[id];
    const item = items.find((i) => i.id === id);
    const userId = draft?.user_id ?? item?.assigned_to ?? "";
    const channel = draft?.channel ?? item?.assigned_channel ?? item?.preferred_channel ?? "whatsapp";
    const note = draft?.note ?? item?.assignment_note ?? "";
    if (!userId) {
      toast.error(isAr ? "اختر عضو من الفريق" : "Pick a team member");
      return;
    }
    setSavingId(id);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("support_handoff_requests")
      .update({
        assigned_to: userId,
        assigned_channel: channel,
        assignment_note: note || null,
        assigned_at: new Date().toISOString(),
        assigned_by: user?.id ?? null,
        status: item?.status === "pending" ? "in_progress" : item?.status,
      })
      .eq("id", id);
    setSavingId(null);
    if (error) toast.error(error.message);
    else toast.success(isAr ? "تم إسناد الطلب للعضو ✅" : "Assigned ✅");
  };

  const unassign = async (id: string) => {
    setSavingId(id);
    const { error } = await supabase
      .from("support_handoff_requests")
      .update({ assigned_to: null, assigned_at: null, assigned_by: null, assigned_channel: null, assignment_note: null })
      .eq("id", id);
    setSavingId(null);
    if (error) toast.error(error.message);
    else toast.success(isAr ? "تم إلغاء التعيين" : "Unassigned");
  };

  const updateStatus = async (id: string, status: Status) => {
    setSavingId(id);
    const patch: Partial<HandoffRequest> = { status };
    if (status === "contacted" || status === "in_progress") {
      patch.contacted_at = new Date().toISOString();
    }
    const { error } = await supabase.from("support_handoff_requests").update(patch).eq("id", id);
    setSavingId(null);
    if (error) toast.error(error.message);
    else toast.success(isAr ? "تم التحديث" : "Updated");
  };

  const saveNote = async (id: string) => {
    const note = noteDraft[id];
    if (note === undefined) return;
    setSavingId(id);
    const { error } = await supabase.from("support_handoff_requests").update({ notes: note }).eq("id", id);
    setSavingId(null);
    if (error) toast.error(error.message);
    else toast.success(isAr ? "تم حفظ الملاحظة" : "Note saved");
  };

  const filtered = items.filter((i) => filter === "all" || i.status === filter);
  const counts: Record<string, number> = { all: items.length };
  (["pending", "contacted", "in_progress", "closed"] as Status[]).forEach((s) => {
    counts[s] = items.filter((i) => i.status === s).length;
  });

  return (
    <AdminLayout
      title={isAr ? "🆘 طلبات خدمة العملاء" : "🆘 Customer Support Handoff"}
      description={isAr
        ? "العملاء اللي طلبوا التحويل لممثل خدمة عملاء بشري من خلال ومضة"
        : "Clients requesting to speak with a human support agent via Wamdah"}
      actions={
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 me-1 animate-spin" />}
          {isAr ? "تحديث" : "Refresh"}
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Headphones className="h-4 w-4 text-primary" />
          {isAr ? "كل طلب جديد بيظهر هنا فوراً مع تنبيه في الإشعارات." : "Every new request appears here instantly with a notification."}
        </div>

        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "contacted", "in_progress", "closed"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                filter === s
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background border-border hover:bg-muted"
              }`}
            >
              {s === "all"
                ? (isAr ? "الكل" : "All")
                : (isAr ? STATUS_META[s].ar : STATUS_META[s].en)}{" "}
              ({counts[s] ?? 0})
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-16 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mx-auto" />
          </div>
        ) : filtered.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">
            {isAr ? "لا توجد طلبات في هذه الفئة." : "No requests in this category."}
          </Card>
        ) : (
          <div className="grid gap-4">
            {filtered.map((item) => {
              const meta = STATUS_META[item.status];
              const StatusIcon = meta.icon;
              return (
                <Card key={item.id} className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-lg">
                          {item.name || item.email || (isAr ? "بدون اسم" : "Anonymous")}
                        </h3>
                        <Badge className={meta.color} variant="outline">
                          <StatusIcon className="h-3 w-3 me-1" />
                          {isAr ? meta.ar : meta.en}
                        </Badge>
                        {item.market && (
                          <Badge variant="outline" className="text-xs">
                            {item.market === "egypt" ? "🇪🇬 مصر" : item.market === "gcc" ? "🌙 الخليج" : "🌍 دولي"}
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(item.created_at).toLocaleString(isAr ? "ar-EG" : "en-US")}
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3 text-sm">
                    {item.phone && (
                      <a href={`tel:${item.phone}`} className="flex items-center gap-2 text-primary hover:underline">
                        <Phone className="h-4 w-4" /> {item.phone}
                      </a>
                    )}
                    {item.whatsapp && (
                      <a
                        href={`https://wa.me/${item.whatsapp.replace(/[^\d]/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-[#25D366] hover:underline font-semibold"
                      >
                        <MessageCircle className="h-4 w-4" /> WhatsApp: {item.whatsapp}
                      </a>
                    )}
                    {item.email && (
                      <a href={`mailto:${item.email}`} className="flex items-center gap-2 text-foreground/80 hover:underline">
                        <Mail className="h-4 w-4" /> {item.email}
                      </a>
                    )}
                    {item.messenger && (
                      <a
                        href={item.messenger.startsWith("http") ? item.messenger : `https://m.me/${item.messenger}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 text-[#0084FF] hover:underline font-semibold"
                      >
                        <MessengerIcon filled className="h-4 w-4" /> Messenger: {item.messenger}
                      </a>
                    )}
                    {item.preferred_channel && (
                      <div className="text-foreground/80">
                        <span className="text-muted-foreground">{isAr ? "الوسيلة المفضلة:" : "Preferred:"}</span>{" "}
                        <span className="font-semibold text-primary">{item.preferred_channel}</span>
                      </div>
                    )}
                    {item.business_type && (
                      <div className="text-foreground/80">
                        <span className="text-muted-foreground">{isAr ? "نوع البيزنس:" : "Business:"}</span>{" "}
                        {item.business_type}
                      </div>
                    )}
                  </div>

                  {item.message && (
                    <div className="rounded-lg bg-muted/50 p-3 text-sm border border-border/60">
                      <div className="text-xs text-muted-foreground mb-1">
                        {isAr ? "رسالة العميل:" : "Client message:"}
                      </div>
                      {item.message}
                    </div>
                  )}

                  {/* === Assignment block === */}
                  <div className="rounded-xl border-2 border-primary/20 bg-primary/5 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-sm font-bold text-primary">
                        <UserCheck className="h-4 w-4" />
                        {isAr ? "إسناد للفريق" : "Assign to team"}
                      </div>
                      {item.assigned_to && (
                        <Badge variant="outline" className="bg-emerald-100 text-emerald-800 border-emerald-300">
                          {isAr ? "مُسند إلى:" : "Assigned to:"} {memberLabel(item.assigned_to)}
                        </Badge>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2">
                      <select
                        value={assignDraft[item.id]?.user_id ?? item.assigned_to ?? ""}
                        onChange={(e) =>
                          setAssignDraft({
                            ...assignDraft,
                            [item.id]: {
                              user_id: e.target.value,
                              channel: assignDraft[item.id]?.channel ?? (item.assigned_channel ?? (item.preferred_channel as Channel) ?? "whatsapp"),
                              note: assignDraft[item.id]?.note ?? item.assignment_note ?? "",
                            },
                          })
                        }
                        className="text-xs px-3 py-2 rounded-lg bg-background border border-border outline-none focus:border-primary"
                      >
                        <option value="">{isAr ? "— اختر عضو الفريق —" : "— Select team member —"}</option>
                        {team.map((m) => (
                          <option key={m.user_id} value={m.user_id}>
                            {m.full_name?.trim() || m.email}
                          </option>
                        ))}
                      </select>

                      <select
                        value={assignDraft[item.id]?.channel ?? item.assigned_channel ?? item.preferred_channel ?? "whatsapp"}
                        onChange={(e) =>
                          setAssignDraft({
                            ...assignDraft,
                            [item.id]: {
                              user_id: assignDraft[item.id]?.user_id ?? item.assigned_to ?? "",
                              channel: e.target.value as Channel,
                              note: assignDraft[item.id]?.note ?? item.assignment_note ?? "",
                            },
                          })
                        }
                        className="text-xs px-3 py-2 rounded-lg bg-background border border-border outline-none focus:border-primary"
                      >
                        <option value="whatsapp">📱 {isAr ? "ابعت رسالة واتساب" : "Send WhatsApp"}</option>
                        <option value="phone">📞 {isAr ? "اتصال هاتفي" : "Phone call"}</option>
                        <option value="email">✉️ {isAr ? "ابعت إيميل" : "Send email"}</option>
                        <option value="messenger">💌 {isAr ? "ابعت ماسنجر" : "Send Messenger"}</option>
                      </select>
                    </div>

                    <Textarea
                      defaultValue={item.assignment_note ?? ""}
                      placeholder={isAr ? "تعليمات للعضو (اختياري)…" : "Instructions for the member (optional)…"}
                      rows={2}
                      onChange={(e) =>
                        setAssignDraft({
                          ...assignDraft,
                          [item.id]: {
                            user_id: assignDraft[item.id]?.user_id ?? item.assigned_to ?? "",
                            channel: assignDraft[item.id]?.channel ?? (item.assigned_channel ?? (item.preferred_channel as Channel) ?? "whatsapp"),
                            note: e.target.value,
                          },
                        })
                      }
                    />

                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => assignToMember(item.id)} disabled={savingId === item.id}>
                        <UserCheck className="h-4 w-4 me-1" />
                        {item.assigned_to
                          ? (isAr ? "تحديث الإسناد" : "Update assignment")
                          : (isAr ? "إسناد للعضو" : "Assign member")}
                      </Button>
                      {item.assigned_to && (
                        <Button size="sm" variant="ghost" onClick={() => unassign(item.id)} disabled={savingId === item.id}>
                          {isAr ? "إلغاء الإسناد" : "Unassign"}
                        </Button>
                      )}
                    </div>

                    {item.assigned_at && (
                      <div className="text-[11px] text-muted-foreground">
                        {isAr ? "تم الإسناد في" : "Assigned at"} {new Date(item.assigned_at).toLocaleString(isAr ? "ar-EG" : "en-US")}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs text-muted-foreground font-semibold">
                      {isAr ? "ملاحظات داخلية" : "Internal notes"}
                    </label>
                    <Textarea
                      defaultValue={item.notes ?? ""}
                      placeholder={isAr ? "اكتب ملاحظة عن المتابعة…" : "Add a follow-up note…"}
                      rows={2}
                      onChange={(e) => setNoteDraft({ ...noteDraft, [item.id]: e.target.value })}
                      onBlur={() => {
                        if (noteDraft[item.id] !== undefined && noteDraft[item.id] !== (item.notes ?? "")) {
                          saveNote(item.id);
                        }
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {item.status !== "contacted" && (
                      <Button size="sm" variant="outline" onClick={() => updateStatus(item.id, "contacted")} disabled={savingId === item.id}>
                        <CheckCircle2 className="h-4 w-4 me-1" />
                        {isAr ? "تم التواصل" : "Mark contacted"}
                      </Button>
                    )}
                    {item.status !== "in_progress" && (
                      <Button size="sm" variant="outline" onClick={() => updateStatus(item.id, "in_progress")} disabled={savingId === item.id}>
                        <Headphones className="h-4 w-4 me-1" />
                        {isAr ? "قيد المتابعة" : "In progress"}
                      </Button>
                    )}
                    {item.status !== "closed" && (
                      <Button size="sm" variant="ghost" onClick={() => updateStatus(item.id, "closed")} disabled={savingId === item.id}>
                        <XCircle className="h-4 w-4 me-1" />
                        {isAr ? "إغلاق" : "Close"}
                      </Button>
                    )}
                    {item.status === "closed" && (
                      <Button size="sm" variant="ghost" onClick={() => updateStatus(item.id, "pending")} disabled={savingId === item.id}>
                        {isAr ? "إعادة فتح" : "Reopen"}
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
