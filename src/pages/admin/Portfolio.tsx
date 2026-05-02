import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, ExternalLink, Upload, ImageOff } from "lucide-react";
import { toast } from "sonner";

interface PortfolioRow {
  id: string;
  slug: string;
  title_en: string;
  title_ar: string | null;
  short_description_en: string;
  short_description_ar: string | null;
  overview_en: string;
  overview_ar: string | null;
  problem_en: string;
  problem_ar: string | null;
  solution_en: string;
  solution_ar: string | null;
  technologies: string[];
  image_url: string | null;
  live_url: string;
  is_client_live: boolean;
  active: boolean;
  position: number;
}

const emptyForm = (): Omit<PortfolioRow, "id"> => ({
  slug: "",
  title_en: "",
  title_ar: "",
  short_description_en: "",
  short_description_ar: "",
  overview_en: "",
  overview_ar: "",
  problem_en: "",
  problem_ar: "",
  solution_en: "",
  solution_ar: "",
  technologies: [],
  image_url: null,
  live_url: "",
  is_client_live: false,
  active: true,
  position: 0,
});

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export default function AdminPortfolio() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [rows, setRows] = useState<PortfolioRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<PortfolioRow, "id">>(emptyForm());
  const [techInput, setTechInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const T = (en: string, ar: string) => (isAr ? ar : en);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("portfolio_projects")
      .select("*")
      .order("position", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setRows((data as PortfolioRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    const next = emptyForm();
    next.position = (rows[rows.length - 1]?.position ?? 0) + 1;
    setForm(next);
    setTechInput("");
    setOpen(true);
  };

  const openEdit = (row: PortfolioRow) => {
    setEditingId(row.id);
    const { id: _id, ...rest } = row;
    setForm(rest);
    setTechInput("");
    setOpen(true);
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("portfolio-images")
        .upload(path, file, { upsert: false, contentType: file.type });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("portfolio-images").getPublicUrl(path);
      setForm((f) => ({ ...f, image_url: data.publicUrl }));
      toast.success(T("Image uploaded", "تم رفع الصورة"));
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : T("Upload failed", "فشل الرفع"));
    } finally {
      setUploading(false);
    }
  };

  const addTech = () => {
    const v = techInput.trim();
    if (!v) return;
    if (form.technologies.includes(v)) return;
    setForm((f) => ({ ...f, technologies: [...f.technologies, v] }));
    setTechInput("");
  };

  const removeTech = (t: string) =>
    setForm((f) => ({ ...f, technologies: f.technologies.filter((x) => x !== t) }));

  const save = async () => {
    if (!form.title_en.trim()) {
      toast.error(T("Title (English) is required", "العنوان بالإنجليزية مطلوب"));
      return;
    }
    const slug = (form.slug || slugify(form.title_en)).trim();
    if (!slug) {
      toast.error(T("Slug is required", "المعرّف مطلوب"));
      return;
    }
    setSaving(true);
    const payload = { ...form, slug };
    const res = editingId
      ? await supabase.from("portfolio_projects").update(payload).eq("id", editingId)
      : await supabase.from("portfolio_projects").insert(payload);
    setSaving(false);
    if (res.error) {
      toast.error(res.error.message);
      return;
    }
    toast.success(editingId ? T("Saved", "تم الحفظ") : T("Created", "تم الإنشاء"));
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("portfolio_projects").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(T("Deleted", "تم الحذف"));
    load();
  };

  const toggleActive = async (row: PortfolioRow) => {
    const { error } = await supabase
      .from("portfolio_projects")
      .update({ active: !row.active })
      .eq("id", row.id);
    if (error) toast.error(error.message);
    else load();
  };

  const move = async (row: PortfolioRow, dir: -1 | 1) => {
    const idx = rows.findIndex((r) => r.id === row.id);
    const swapWith = rows[idx + dir];
    if (!swapWith) return;
    const a = supabase.from("portfolio_projects").update({ position: swapWith.position }).eq("id", row.id);
    const b = supabase.from("portfolio_projects").update({ position: row.position }).eq("id", swapWith.id);
    const [r1, r2] = await Promise.all([a, b]);
    if (r1.error || r2.error) toast.error((r1.error || r2.error)!.message);
    else load();
  };

  return (
    <AdminLayout
      title={T("Portfolio", "أعمالنا")}
      description={T(
        "Manage projects shown on your public portfolio section.",
        "إدارة المشاريع المعروضة في قسم سابقة الأعمال على الموقع.",
      )}
      actions={
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          {T("Add project", "إضافة مشروع")}
        </Button>
      }
    >
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">{T("Loading...", "جارٍ التحميل...")}</div>
      ) : rows.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-dashed border-border">
          <ImageOff className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">
            {T("No portfolio projects yet.", "لا توجد مشاريع بعد.")}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {rows.map((row, i) => (
            <div
              key={row.id}
              className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-border bg-card p-4"
            >
              <div className="w-full sm:w-44 aspect-[16/10] rounded-lg overflow-hidden bg-muted shrink-0 flex items-center justify-center">
                {row.image_url ? (
                  <img src={row.image_url} alt={row.title_en} className="w-full h-full object-cover" />
                ) : (
                  <ImageOff className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1.5 flex-wrap">
                  <div className="min-w-0">
                    <h3 className="font-bold text-base truncate">
                      {isAr ? row.title_ar || row.title_en : row.title_en}
                    </h3>
                    <p className="text-xs text-muted-foreground truncate">/{row.slug}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {row.is_client_live && (
                      <Badge variant="outline">{T("Live client site", "موقع عميل")}</Badge>
                    )}
                    <Badge variant={row.active ? "default" : "secondary"}>
                      {row.active ? T("Active", "مفعّل") : T("Hidden", "مخفي")}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                  {isAr
                    ? row.short_description_ar || row.short_description_en
                    : row.short_description_en}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => move(row, -1)} disabled={i === 0}>
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => move(row, 1)}
                    disabled={i === rows.length - 1}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center gap-2 px-2">
                    <Switch checked={row.active} onCheckedChange={() => toggleActive(row)} />
                    <span className="text-xs text-muted-foreground">
                      {T("Visible", "ظاهر")}
                    </span>
                  </div>
                  {row.live_url && (
                    <Button size="sm" variant="ghost" asChild>
                      <a href={row.live_url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4" />
                        {T("Live", "زيارة")}
                      </a>
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => openEdit(row)}>
                    <Pencil className="h-4 w-4" />
                    {T("Edit", "تعديل")}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{T("Delete project?", "حذف المشروع؟")}</AlertDialogTitle>
                        <AlertDialogDescription>
                          {T("This action cannot be undone.", "لا يمكن التراجع عن هذا الإجراء.")}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{T("Cancel", "إلغاء")}</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove(row.id)}>
                          {T("Delete", "حذف")}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? T("Edit project", "تعديل مشروع") : T("Add project", "إضافة مشروع")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Image */}
            <div className="space-y-2">
              <Label>{T("Cover image", "صورة الغلاف")}</Label>
              <div className="flex items-center gap-3">
                <div className="w-32 aspect-[16/10] rounded-lg overflow-hidden bg-muted flex items-center justify-center shrink-0">
                  {form.image_url ? (
                    <img src={form.image_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <ImageOff className="h-6 w-6 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <label
                    className="inline-flex items-center gap-2 cursor-pointer rounded-lg border border-input px-3 py-2 text-sm hover:bg-muted"
                  >
                    <Upload className="h-4 w-4" />
                    {uploading ? T("Uploading...", "جارٍ الرفع...") : T("Upload image", "رفع صورة")}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImageUpload(f);
                      }}
                    />
                  </label>
                  <Input
                    placeholder={T("Or paste image URL", "أو ألصق رابط الصورة")}
                    value={form.image_url ?? ""}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value || null })}
                  />
                </div>
              </div>
            </div>

            {/* Title + slug */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{T("Title (English)", "العنوان (إنجليزي)")} *</Label>
                <Input
                  value={form.title_en}
                  onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{T("Title (Arabic)", "العنوان (عربي)")}</Label>
                <Input
                  value={form.title_ar ?? ""}
                  onChange={(e) => setForm({ ...form, title_ar: e.target.value })}
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{T("Slug (URL)", "المعرّف (URL)")}</Label>
                <Input
                  value={form.slug}
                  placeholder={slugify(form.title_en) || "my-project"}
                  onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>{T("Live website URL", "رابط الموقع المباشر")}</Label>
                <Input
                  type="url"
                  value={form.live_url}
                  placeholder="https://..."
                  onChange={(e) => setForm({ ...form, live_url: e.target.value })}
                />
              </div>
            </div>

            {/* Short descriptions */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{T("Short description (EN)", "وصف مختصر (EN)")}</Label>
                <Textarea
                  rows={2}
                  value={form.short_description_en}
                  onChange={(e) => setForm({ ...form, short_description_en: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{T("Short description (AR)", "وصف مختصر (AR)")}</Label>
                <Textarea
                  rows={2}
                  value={form.short_description_ar ?? ""}
                  onChange={(e) => setForm({ ...form, short_description_ar: e.target.value })}
                />
              </div>
            </div>

            {/* Overview */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{T("Overview (EN)", "نظرة عامة (EN)")}</Label>
                <Textarea
                  rows={3}
                  value={form.overview_en}
                  onChange={(e) => setForm({ ...form, overview_en: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{T("Overview (AR)", "نظرة عامة (AR)")}</Label>
                <Textarea
                  rows={3}
                  value={form.overview_ar ?? ""}
                  onChange={(e) => setForm({ ...form, overview_ar: e.target.value })}
                />
              </div>
            </div>

            {/* Problem */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{T("Problem (EN)", "التحدي (EN)")}</Label>
                <Textarea
                  rows={3}
                  value={form.problem_en}
                  onChange={(e) => setForm({ ...form, problem_en: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{T("Problem (AR)", "التحدي (AR)")}</Label>
                <Textarea
                  rows={3}
                  value={form.problem_ar ?? ""}
                  onChange={(e) => setForm({ ...form, problem_ar: e.target.value })}
                />
              </div>
            </div>

            {/* Solution */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{T("Solution (EN)", "الحل (EN)")}</Label>
                <Textarea
                  rows={3}
                  value={form.solution_en}
                  onChange={(e) => setForm({ ...form, solution_en: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>{T("Solution (AR)", "الحل (AR)")}</Label>
                <Textarea
                  rows={3}
                  value={form.solution_ar ?? ""}
                  onChange={(e) => setForm({ ...form, solution_ar: e.target.value })}
                />
              </div>
            </div>

            {/* Tech */}
            <div className="space-y-2">
              <Label>{T("Technologies", "التقنيات")}</Label>
              <div className="flex gap-2">
                <Input
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTech();
                    }
                  }}
                  placeholder={T("React, Stripe, ...", "React، Stripe، ...")}
                />
                <Button type="button" variant="outline" onClick={addTech}>
                  {T("Add", "إضافة")}
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-1">
                {form.technologies.map((t) => (
                  <Badge
                    key={t}
                    variant="secondary"
                    className="cursor-pointer"
                    onClick={() => removeTech(t)}
                  >
                    {t} ✕
                  </Badge>
                ))}
              </div>
            </div>

            {/* Flags */}
            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center gap-2">
                <Switch
                  checked={form.is_client_live}
                  onCheckedChange={(v) => setForm({ ...form, is_client_live: v })}
                />
                <span className="text-sm">{T("Live client site", "موقع عميل حقيقي")}</span>
              </label>
              <label className="flex items-center gap-2">
                <Switch
                  checked={form.active}
                  onCheckedChange={(v) => setForm({ ...form, active: v })}
                />
                <span className="text-sm">{T("Visible on site", "ظاهر على الموقع")}</span>
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {T("Cancel", "إلغاء")}
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? T("Saving...", "جارٍ الحفظ...") : T("Save", "حفظ")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
