import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Package,
  Link as LinkIcon,
  FileText,
  Key,
  BookOpen,
  GraduationCap,
  MoreHorizontal,
  Trash2,
  CheckCircle2,
  Plus,
  ExternalLink,
  PartyPopper,
} from "lucide-react";
import { toast } from "sonner";

type DeliverableKind = "link" | "file" | "credentials" | "documentation" | "training" | "other";

interface ProjectRow {
  id: string;
  title: string;
  client_name: string | null;
  client_email: string;
  status: string;
  preview_approved_at?: string | null;
  final_paid: boolean;
  delivery_confirmed_at?: string | null;
  delivery_notes?: string | null;
}

interface Deliverable {
  id: string;
  project_id: string;
  kind: DeliverableKind;
  title: string;
  url: string | null;
  notes: string | null;
  added_by_name: string | null;
  created_at: string;
}

interface Props {
  projects: ProjectRow[];
  onChanged: () => void;
}

const KIND_ICON: Record<DeliverableKind, typeof LinkIcon> = {
  link: LinkIcon,
  file: FileText,
  credentials: Key,
  documentation: BookOpen,
  training: GraduationCap,
  other: MoreHorizontal,
};

export function DeliveryHandoverCard({ projects, onChanged }: Props) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [openProject, setOpenProject] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, { kind: DeliverableKind; title: string; url: string; notes: string }>>(
    {},
  );
  const [deliveryNotes, setDeliveryNotes] = useState<Record<string, string>>({});

  // Only projects that are eligible for delivery work: final paid, preview approved, not yet delivered
  const eligible = projects.filter(
    (p) => p.final_paid && p.preview_approved_at && !p.delivery_confirmed_at,
  );
  const completed = projects.filter((p) => p.delivery_confirmed_at);

  const loadDeliverables = async () => {
    if (projects.length === 0) return;
    const { data } = await supabase
      .from("project_deliverables")
      .select("*")
      .in(
        "project_id",
        projects.map((p) => p.id),
      )
      .order("created_at", { ascending: false });
    setDeliverables((data as Deliverable[]) ?? []);
  };

  useEffect(() => {
    loadDeliverables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects.map((p) => p.id).join(",")]);

  const getForm = (pid: string) =>
    form[pid] ?? { kind: "link" as DeliverableKind, title: "", url: "", notes: "" };

  const setFormField = <K extends keyof ReturnType<typeof getForm>>(
    pid: string,
    key: K,
    value: ReturnType<typeof getForm>[K],
  ) => {
    setForm((s) => ({ ...s, [pid]: { ...getForm(pid), [key]: value } }));
  };

  const addDeliverable = async (pid: string) => {
    const f = getForm(pid);
    if (!f.title.trim()) {
      toast.error(ar ? "أدخل عنوان للتسليم" : "Enter a deliverable title");
      return;
    }
    setBusyId(pid);
    const { data: u } = await supabase.auth.getUser();
    const displayName =
      (u.user?.user_metadata?.full_name as string | undefined) ?? u.user?.email ?? null;
    const { error } = await supabase.from("project_deliverables").insert({
      project_id: pid,
      kind: f.kind,
      title: f.title.trim(),
      url: f.url.trim() || null,
      notes: f.notes.trim() || null,
      added_by: u.user?.id ?? null,
      added_by_name: displayName,
    });
    setBusyId(null);
    if (error) return toast.error(error.message);
    toast.success(ar ? "تم إضافة التسليم" : "Deliverable added");
    setForm((s) => ({ ...s, [pid]: { kind: "link", title: "", url: "", notes: "" } }));
    loadDeliverables();
  };

  const deleteDeliverable = async (id: string) => {
    const { error } = await supabase.from("project_deliverables").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(ar ? "تم الحذف" : "Removed");
    loadDeliverables();
  };

  const confirmDelivery = async (pid: string) => {
    const items = deliverables.filter((d) => d.project_id === pid);
    if (items.length === 0) {
      toast.error(
        ar ? "أضف عنصر تسليم واحد على الأقل قبل التأكيد" : "Add at least one deliverable first",
      );
      return;
    }
    setBusyId(pid);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("projects")
      .update({
        delivery_confirmed_at: new Date().toISOString(),
        delivery_confirmed_by: u.user?.id ?? null,
        delivery_notes: deliveryNotes[pid]?.trim() || null,
      })
      .eq("id", pid);
    setBusyId(null);
    if (error) return toast.error(error.message);
    toast.success(ar ? "تم تأكيد التسليم بنجاح 🎉" : "Delivery confirmed successfully 🎉");
    onChanged();
  };

  if (projects.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <h3 className="font-bold mb-1 flex items-center gap-2">
        <Package className="h-4 w-4 text-emerald-500" />
        {ar ? "تسليم المشروع للعميل" : "Project handover to client"}
      </h3>
      <p className="text-xs text-muted-foreground mb-4">
        {ar
          ? "بعد تأكيد الدفعة النهائية، أضف كل ما يحتاجه العميل (روابط، ملفات، بيانات دخول، توثيق...) ثم أكد التسليم."
          : "After final payment, add everything the client needs (links, files, credentials, docs...) then confirm the handover."}
      </p>

      {eligible.length === 0 && completed.length === 0 && (
        <div className="text-center py-8 text-sm text-muted-foreground">
          {ar
            ? "لا توجد مشاريع جاهزة للتسليم حالياً. تأكد من اعتماد الدفعة النهائية أولاً."
            : "No projects ready for handover yet. Final payment must be confirmed first."}
        </div>
      )}

      <ul className="space-y-3">
        {eligible.map((p) => {
          const items = deliverables.filter((d) => d.project_id === p.id);
          const isOpen = openProject === p.id;
          const f = getForm(p.id);
          return (
            <li key={p.id} className="rounded-xl border border-border p-4 space-y-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="font-semibold text-sm">{p.title}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {p.client_name ?? p.client_email}
                  </div>
                </div>
                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3 me-1" />
                  {ar ? "جاهز للتسليم" : "Ready for handover"}
                </Badge>
              </div>

              {/* Deliverables list */}
              {items.length > 0 && (
                <div className="space-y-2">
                  {items.map((d) => {
                    const Icon = KIND_ICON[d.kind];
                    return (
                      <div key={d.id} className="rounded-lg bg-muted/40 p-3 flex items-start gap-2 group">
                        <div className="grid h-8 w-8 place-items-center rounded-md bg-background shrink-0">
                          <Icon className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold">{d.title}</span>
                            <Badge variant="outline" className="text-[10px]">
                              {ar
                                ? { link: "رابط", file: "ملف", credentials: "بيانات دخول", documentation: "توثيق", training: "تدريب", other: "آخر" }[d.kind]
                                : d.kind}
                            </Badge>
                          </div>
                          {d.url && (
                            <a
                              href={d.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-0.5 truncate max-w-full"
                            >
                              <ExternalLink className="h-3 w-3 shrink-0" />
                              <span className="truncate">{d.url}</span>
                            </a>
                          )}
                          {d.notes && (
                            <p className="text-xs text-muted-foreground mt-1">{d.notes}</p>
                          )}
                          {d.added_by_name && (
                            <p className="text-[10px] text-muted-foreground mt-1">
                              {ar ? "أضافه" : "Added by"} {d.added_by_name} •{" "}
                              {new Date(d.created_at).toLocaleString(ar ? "ar-EG" : undefined)}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => deleteDeliverable(d.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                          aria-label="delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Add deliverable form */}
              {isOpen ? (
                <div className="rounded-lg border border-dashed border-border p-3 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">{ar ? "النوع" : "Kind"}</Label>
                      <Select
                        value={f.kind}
                        onValueChange={(v) => setFormField(p.id, "kind", v as DeliverableKind)}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="link">{ar ? "رابط" : "Link"}</SelectItem>
                          <SelectItem value="file">{ar ? "ملف" : "File"}</SelectItem>
                          <SelectItem value="credentials">{ar ? "بيانات دخول" : "Credentials"}</SelectItem>
                          <SelectItem value="documentation">{ar ? "توثيق" : "Documentation"}</SelectItem>
                          <SelectItem value="training">{ar ? "تدريب" : "Training"}</SelectItem>
                          <SelectItem value="other">{ar ? "آخر" : "Other"}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{ar ? "العنوان" : "Title"}</Label>
                      <Input
                        placeholder={ar ? "مثال: لوحة تحكم الموقع" : "e.g. Admin dashboard"}
                        value={f.title}
                        onChange={(e) => setFormField(p.id, "title", e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{ar ? "الرابط (اختياري)" : "URL (optional)"}</Label>
                    <Input
                      type="url"
                      placeholder="https://..."
                      value={f.url}
                      onChange={(e) => setFormField(p.id, "url", e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{ar ? "ملاحظات (اختياري)" : "Notes (optional)"}</Label>
                    <Textarea
                      rows={2}
                      placeholder={ar ? "تعليمات أو شرح للعميل..." : "Instructions for the client..."}
                      value={f.notes}
                      onChange={(e) => setFormField(p.id, "notes", e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => addDeliverable(p.id)} disabled={busyId === p.id}>
                      <Plus className="h-3.5 w-3.5" /> {ar ? "إضافة" : "Add"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setOpenProject(null)}>
                      {ar ? "إلغاء" : "Cancel"}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setOpenProject(p.id)}>
                  <Plus className="h-3.5 w-3.5" />
                  {ar ? "إضافة عنصر تسليم" : "Add deliverable"}
                </Button>
              )}

              {/* Confirm delivery */}
              <div className="pt-3 border-t border-border space-y-2">
                <Label className="text-xs">
                  {ar ? "ملاحظات التسليم النهائية (اختياري)" : "Final handover notes (optional)"}
                </Label>
                <Textarea
                  rows={2}
                  placeholder={
                    ar
                      ? "رسالة شكر أو تعليمات إضافية للعميل..."
                      : "Thank-you message or extra instructions for the client..."
                  }
                  value={deliveryNotes[p.id] ?? ""}
                  onChange={(e) => setDeliveryNotes((s) => ({ ...s, [p.id]: e.target.value }))}
                />
                <Button
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => confirmDelivery(p.id)}
                  disabled={busyId === p.id || items.length === 0}
                >
                  <PartyPopper className="h-4 w-4" />
                  {ar
                    ? `تأكيد تسليم المشروع للعميل (${items.length})`
                    : `Confirm delivery to client (${items.length})`}
                </Button>
                {items.length === 0 && (
                  <p className="text-[11px] text-center text-muted-foreground">
                    {ar
                      ? "أضف عنصر تسليم واحد على الأقل لتفعيل التأكيد"
                      : "Add at least one deliverable to enable confirmation"}
                  </p>
                )}
              </div>
            </li>
          );
        })}

        {completed.map((p) => {
          const items = deliverables.filter((d) => d.project_id === p.id);
          return (
            <li key={p.id} className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="font-semibold text-sm flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    {p.title}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {p.client_name ?? p.client_email} •{" "}
                    {ar ? "تم التسليم في" : "Delivered on"}{" "}
                    {new Date(p.delivery_confirmed_at!).toLocaleString(ar ? "ar-EG" : undefined)}
                  </div>
                </div>
                <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                  {items.length} {ar ? "عنصر مسلَّم" : "items delivered"}
                </Badge>
              </div>
              {p.delivery_notes && (
                <p className="text-xs text-muted-foreground italic">"{p.delivery_notes}"</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
