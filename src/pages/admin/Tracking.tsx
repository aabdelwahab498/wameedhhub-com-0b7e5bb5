import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Activity, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import {
  INTEGRATION_LABELS,
  validateConfig,
  type TrackingIntegration,
  type TrackingIntegrationType,
  type TrackingPlacement,
} from "@/lib/tracking/types";

const TYPE_OPTIONS: TrackingIntegrationType[] = [
  "facebook_pixel",
  "google_analytics",
  "google_tag_manager",
  "tiktok_pixel",
  "snapchat_pixel",
  "linkedin_insight",
  "custom_script",
];

const ID_HINTS: Partial<Record<TrackingIntegrationType, string>> = {
  facebook_pixel: "1234567890123456",
  google_analytics: "G-XXXXXXXXXX",
  google_tag_manager: "GTM-XXXXXX",
  tiktok_pixel: "C12ABC34DEF56GHI78JKL9",
  snapchat_pixel: "abcd1234-5678-90ab-cdef-1234567890ab",
  linkedin_insight: "1234567",
};

interface FormState {
  id?: string;
  type: TrackingIntegrationType;
  name: string;
  is_enabled: boolean;
  placement: TrackingPlacement;
  position: number;
  notes: string;
  config_id: string;
  config_html: string;
}

const emptyForm: FormState = {
  type: "facebook_pixel",
  name: "",
  is_enabled: true,
  placement: "head",
  position: 0,
  notes: "",
  config_id: "",
  config_html: "",
};

export default function AdminTracking() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [items, setItems] = useState<TrackingIntegration[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("tracking_integrations")
      .select("*")
      .order("position", { ascending: true })
      .order("created_at", { ascending: false });
    setLoading(false);
    if (error) return toast.error(error.message);
    setItems((data ?? []) as unknown as TrackingIntegration[]);
  };

  useEffect(() => { void load(); }, []);

  const openNew = () => { setForm(emptyForm); setDialogOpen(true); };

  const openEdit = (it: TrackingIntegration) => {
    const cfg = it.config as { id?: string; html?: string };
    setForm({
      id: it.id,
      type: it.type,
      name: it.name,
      is_enabled: it.is_enabled,
      placement: it.placement,
      position: it.position,
      notes: it.notes ?? "",
      config_id: cfg.id ?? "",
      config_html: cfg.html ?? "",
    });
    setDialogOpen(true);
  };

  const save = async () => {
    const config: Record<string, unknown> =
      form.type === "custom_script" ? { html: form.config_html } : { id: form.config_id.trim() };

    const err = validateConfig(form.type, config);
    if (err) return toast.error(err);
    if (!form.name.trim()) return toast.error(isAr ? "الاسم مطلوب" : "Name is required");

    setSaving(true);
    const payload = {
      type: form.type,
      name: form.name.trim(),
      is_enabled: form.is_enabled,
      placement: form.placement,
      position: form.position,
      notes: form.notes.trim() || null,
      config: config as never,
    };
    const { error } = form.id
      ? await supabase.from("tracking_integrations").update(payload).eq("id", form.id)
      : await supabase.from("tracking_integrations").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    // bust frontend cache so changes show without reload waiting on TTL
    try { localStorage.removeItem("wameedh.tracking.cache.v1"); } catch { /* ignore */ }
    toast.success(isAr ? "تم الحفظ" : "Saved");
    setDialogOpen(false);
    void load();
  };

  const toggleEnabled = async (it: TrackingIntegration, value: boolean) => {
    const { error } = await supabase
      .from("tracking_integrations")
      .update({ is_enabled: value })
      .eq("id", it.id);
    if (error) return toast.error(error.message);
    try { localStorage.removeItem("wameedh.tracking.cache.v1"); } catch { /* ignore */ }
    void load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("tracking_integrations").delete().eq("id", id);
    if (error) return toast.error(error.message);
    try { localStorage.removeItem("wameedh.tracking.cache.v1"); } catch { /* ignore */ }
    toast.success(isAr ? "تم الحذف" : "Deleted");
    void load();
  };

  const enabledCount = items.filter((i) => i.is_enabled).length;

  return (
    <AdminLayout
      title={isAr ? "التتبع والتحليلات" : "Tracking & Analytics"}
      description={
        isAr
          ? "تحكم في كل أكواد التتبع (فيسبوك بكسل، جوجل أناليتكس، GTM، تيك توك، سكربتات مخصصة) من مكان واحد بدون كود."
          : "Manage all tracking integrations (Pixels, Analytics, custom scripts) from one place — no code needed."
      }
      actions={
        <Button onClick={openNew}>
          <Plus className="h-4 w-4 mr-2" />
          {isAr ? "إضافة تكامل" : "Add integration"}
        </Button>
      }
    >
      <div className="space-y-6 max-w-5xl">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label={isAr ? "إجمالي" : "Total"} value={items.length} />
          <StatCard label={isAr ? "مُفعّل" : "Enabled"} value={enabledCount} accent />
          <StatCard label={isAr ? "متوقف" : "Disabled"} value={items.length - enabledCount} />
        </div>

        <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">{isAr ? "جاري التحميل…" : "Loading…"}</div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center">
              <Activity className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <h3 className="font-bold mb-1">{isAr ? "لا يوجد تكاملات بعد" : "No integrations yet"}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {isAr ? "أضف أول بكسل أو سكربت تتبع لتبدأ." : "Add your first pixel or tracking script to get started."}
              </p>
              <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />{isAr ? "إضافة" : "Add"}</Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((it) => {
                const cfg = it.config as { id?: string; html?: string };
                return (
                  <li key={it.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-bold truncate">{it.name}</span>
                        <Badge variant="secondary">{INTEGRATION_LABELS[it.type]}</Badge>
                        {!it.is_enabled && (
                          <Badge variant="outline" className="text-muted-foreground">
                            {isAr ? "متوقف" : "Disabled"}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate" dir="ltr">
                        {it.type === "custom_script"
                          ? `${(cfg.html ?? "").slice(0, 80)}${(cfg.html ?? "").length > 80 ? "…" : ""}`
                          : cfg.id ?? ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Switch checked={it.is_enabled} onCheckedChange={(v) => toggleEnabled(it, v)} />
                      <Button variant="ghost" size="icon" onClick={() => openEdit(it)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="text-destructive">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>{isAr ? "حذف التكامل؟" : "Delete integration?"}</AlertDialogTitle>
                            <AlertDialogDescription>
                              {isAr ? "لا يمكن التراجع عن هذا الإجراء." : "This action cannot be undone."}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{isAr ? "إلغاء" : "Cancel"}</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove(it.id)}>
                              {isAr ? "حذف" : "Delete"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-4 flex gap-3 text-sm">
          <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-muted-foreground leading-relaxed">
            {isAr
              ? "السكربتات المخصصة تُحقن مباشرةً في الموقع. تأكد من ثقتك في المصدر — لا تلصق كود من جهات غير موثوقة."
              : "Custom scripts are injected directly into your site. Only paste code from sources you trust."}
          </p>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {form.id ? (isAr ? "تعديل التكامل" : "Edit integration") : (isAr ? "إضافة تكامل" : "New integration")}
            </DialogTitle>
            <DialogDescription>
              {isAr ? "اختر النوع وأدخل المعرّف أو الكود." : "Pick a type and enter the ID or script."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>{isAr ? "النوع" : "Type"}</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as TrackingIntegrationType })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((t) => (
                    <SelectItem key={t} value={t}>{INTEGRATION_LABELS[t]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{isAr ? "الاسم" : "Name"}</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={isAr ? "مثال: بكسل الحملة الرئيسية" : "e.g. Main campaign pixel"}
              />
            </div>

            {form.type === "custom_script" ? (
              <>
                <div>
                  <Label>{isAr ? "كود السكربت / HTML" : "Script / HTML"}</Label>
                  <Textarea
                    value={form.config_html}
                    onChange={(e) => setForm({ ...form, config_html: e.target.value })}
                    placeholder={'<script>console.log("hi")</script>'}
                    rows={8}
                    dir="ltr"
                    className="font-mono text-xs"
                  />
                </div>
                <div>
                  <Label>{isAr ? "موضع الحقن" : "Placement"}</Label>
                  <Select value={form.placement} onValueChange={(v) => setForm({ ...form, placement: v as TrackingPlacement })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="head">{isAr ? "داخل <head>" : "Inside <head>"}</SelectItem>
                      <SelectItem value="body_end">{isAr ? "قبل </body>" : "Before </body>"}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : (
              <div>
                <Label>{isAr ? "المعرّف (ID)" : "ID"}</Label>
                <Input
                  value={form.config_id}
                  onChange={(e) => setForm({ ...form, config_id: e.target.value })}
                  placeholder={ID_HINTS[form.type] ?? ""}
                  dir="ltr"
                />
              </div>
            )}

            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <div>
                <Label className="font-medium">{isAr ? "مفعّل" : "Enabled"}</Label>
                <p className="text-xs text-muted-foreground">
                  {isAr ? "يتم الحقن في الموقع فور التفعيل." : "Will inject on the site once enabled."}
                </p>
              </div>
              <Switch checked={form.is_enabled} onCheckedChange={(v) => setForm({ ...form, is_enabled: v })} />
            </div>

            <div>
              <Label>{isAr ? "ملاحظات" : "Notes"}</Label>
              <Textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {isAr ? "إلغاء" : "Cancel"}
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? (isAr ? "جاري الحفظ…" : "Saving…") : (isAr ? "حفظ" : "Save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}

function StatCard({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`rounded-xl border border-border p-4 ${accent ? "bg-primary/5" : "bg-card"}`}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`text-2xl font-bold ${accent ? "text-primary" : ""}`}>{value}</div>
    </div>
  );
}
