import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, GripVertical, Save, Eye, EyeOff, ArrowUp, ArrowDown, PlayCircle } from "lucide-react";
import { z } from "zod";

type Lesson = {
  id: string;
  course_id: string;
  title_en: string;
  title_ar: string;
  description_en: string | null;
  description_ar: string | null;
  video_url: string;
  video_provider: string;
  duration_seconds: number | null;
  position: number;
  is_free_preview: boolean;
  is_published: boolean;
  thumbnail_url: string | null;
};

const lessonSchema = z.object({
  title_en: z.string().trim().min(1, "Required").max(200),
  title_ar: z.string().trim().min(1, "Required").max(200),
  video_url: z.string().trim().url("Must be a valid URL").max(2000),
  video_provider: z.enum(["youtube", "vimeo", "zoom", "other"]),
  duration_seconds: z.number().int().min(0).max(86400).nullable(),
  description_en: z.string().max(2000).nullable(),
  description_ar: z.string().max(2000).nullable(),
});

interface Props {
  courseId: string;
  isAr: boolean;
}

export function LessonsManager({ courseId, isAr }: Props) {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Lesson> | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("course_lessons")
      .select("*")
      .eq("course_id", courseId)
      .order("position");
    if (error) toast.error(error.message);
    setLessons((data as Lesson[]) ?? []);
    setLoading(false);
  }, [courseId]);

  useEffect(() => { refresh(); }, [refresh]);

  const save = async () => {
    if (!editing) return;
    const parsed = lessonSchema.safeParse({
      title_en: editing.title_en ?? "",
      title_ar: editing.title_ar ?? "",
      video_url: editing.video_url ?? "",
      video_provider: editing.video_provider ?? "youtube",
      duration_seconds: editing.duration_seconds ?? null,
      description_en: editing.description_en ?? null,
      description_ar: editing.description_ar ?? null,
    });
    if (!parsed.success) {
      const first = parsed.error.errors[0];
      toast.error(`${first.path.join(".")}: ${first.message}`);
      return;
    }
    const payload = {
      course_id: courseId,
      title_en: parsed.data.title_en,
      title_ar: parsed.data.title_ar,
      video_url: parsed.data.video_url,
      video_provider: parsed.data.video_provider,
      duration_seconds: parsed.data.duration_seconds,
      description_en: parsed.data.description_en,
      description_ar: parsed.data.description_ar,
      position: editing.position ?? lessons.length,
      is_free_preview: editing.is_free_preview ?? false,
      is_published: editing.is_published ?? true,
      thumbnail_url: editing.thumbnail_url ?? null,
    };
    const { error } = editing.id
      ? await supabase.from("course_lessons").update(payload).eq("id", editing.id)
      : await supabase.from("course_lessons").insert([payload]);
    if (error) return toast.error(error.message);

    // Update course total_lessons count
    if (!editing.id) {
      await supabase.from("courses")
        .update({ total_lessons: lessons.length + 1 })
        .eq("id", courseId);
    }

    toast.success(isAr ? "تم الحفظ" : "Saved");
    setEditing(null);
    refresh();
  };

  const remove = async (lesson: Lesson) => {
    if (!confirm(isAr ? "حذف هذا الدرس؟" : "Delete this lesson?")) return;
    const { error } = await supabase.from("course_lessons").delete().eq("id", lesson.id);
    if (error) return toast.error(error.message);
    await supabase.from("courses")
      .update({ total_lessons: Math.max(0, lessons.length - 1) })
      .eq("id", courseId);
    toast.success(isAr ? "تم الحذف" : "Deleted");
    refresh();
  };

  const move = async (lesson: Lesson, direction: -1 | 1) => {
    const idx = lessons.findIndex((l) => l.id === lesson.id);
    const swapIdx = idx + direction;
    if (swapIdx < 0 || swapIdx >= lessons.length) return;
    const other = lessons[swapIdx];
    await Promise.all([
      supabase.from("course_lessons").update({ position: other.position }).eq("id", lesson.id),
      supabase.from("course_lessons").update({ position: lesson.position }).eq("id", other.id),
    ]);
    refresh();
  };

  const togglePublish = async (lesson: Lesson) => {
    const { error } = await supabase
      .from("course_lessons")
      .update({ is_published: !lesson.is_published })
      .eq("id", lesson.id);
    if (error) return toast.error(error.message);
    refresh();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-muted-foreground">
          {isAr ? `${lessons.length} درس` : `${lessons.length} lessons`}
        </div>
        <Button size="sm" onClick={() => setEditing({ video_provider: "youtube", is_published: true, is_free_preview: false, position: lessons.length })}>
          <Plus className="h-4 w-4 me-1" /> {isAr ? "إضافة درس" : "Add lesson"}
        </Button>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground py-8 text-sm">{isAr ? "جاري التحميل..." : "Loading..."}</div>
      ) : lessons.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground text-sm">
          {isAr ? "لا توجد دروس بعد. أضف أول درس." : "No lessons yet. Add the first one."}
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {lessons.map((l, i) => (
            <Card key={l.id} className={l.is_published ? "" : "opacity-60"}>
              <CardContent className="p-3 flex items-center gap-3">
                <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
                <div className="flex flex-col shrink-0">
                  <Button size="icon" variant="ghost" className="h-6 w-6" disabled={i === 0} onClick={() => move(l, -1)}>
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-6 w-6" disabled={i === lessons.length - 1} onClick={() => move(l, 1)}>
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                </div>
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-secondary text-primary shrink-0">
                  <PlayCircle className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm truncate">{isAr ? l.title_ar : l.title_en}</span>
                    {l.is_free_preview && <Badge variant="secondary" className="text-[10px]">{isAr ? "مجاني" : "Free"}</Badge>}
                    {!l.is_published && <Badge variant="outline" className="text-[10px]">{isAr ? "مخفي" : "Hidden"}</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {l.video_provider} · {l.duration_seconds ? formatDuration(l.duration_seconds) : "—"}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button size="icon" variant="ghost" onClick={() => togglePublish(l)} title={isAr ? "نشر/إخفاء" : "Toggle publish"}>
                    {l.is_published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => setEditing(l)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => remove(l)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing?.id ? (isAr ? "تعديل درس" : "Edit lesson") : (isAr ? "درس جديد" : "New lesson")}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label={isAr ? "العنوان (AR)" : "Title (AR)"} required>
                  <Input value={editing.title_ar ?? ""} onChange={(e) => setEditing({ ...editing, title_ar: e.target.value })} />
                </Field>
                <Field label={isAr ? "العنوان (EN)" : "Title (EN)"} required>
                  <Input value={editing.title_en ?? ""} onChange={(e) => setEditing({ ...editing, title_en: e.target.value })} />
                </Field>
              </div>

              <Field label={isAr ? "رابط الفيديو / اجتماع Zoom" : "Video URL / Zoom meeting URL"} required>
                <Input
                  value={editing.video_url ?? ""}
                  onChange={(e) => setEditing({ ...editing, video_url: e.target.value })}
                  placeholder={editing.video_provider === "zoom" ? "https://zoom.us/j/123456789?pwd=..." : "https://youtube.com/watch?v=..."}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {isAr
                    ? "⚠️ هذا الرابط لن يظهر أبداً للمستخدم في HTML. يُرسل فقط بعد التحقق من الاشتراك."
                    : "⚠️ This URL is never exposed in HTML. Sent only after subscription check."}
                </p>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label={isAr ? "المنصة" : "Provider"}>
                  <Select value={editing.video_provider ?? "youtube"} onValueChange={(v) => setEditing({ ...editing, video_provider: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="youtube">YouTube</SelectItem>
                      <SelectItem value="vimeo">Vimeo</SelectItem>
                      <SelectItem value="zoom">Zoom (Live)</SelectItem>
                      <SelectItem value="other">{isAr ? "أخرى" : "Other"}</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label={isAr ? "المدة (ثواني)" : "Duration (seconds)"}>
                  <Input
                    type="number"
                    value={editing.duration_seconds ?? ""}
                    onChange={(e) => setEditing({ ...editing, duration_seconds: e.target.value ? Number(e.target.value) : null })}
                    placeholder="600"
                  />
                </Field>
              </div>

              <Field label={isAr ? "صورة مصغرة (URL)" : "Thumbnail URL"}>
                <Input value={editing.thumbnail_url ?? ""} onChange={(e) => setEditing({ ...editing, thumbnail_url: e.target.value })} />
              </Field>

              <Field label={isAr ? "وصف (AR)" : "Description (AR)"}>
                <Textarea rows={2} value={editing.description_ar ?? ""} onChange={(e) => setEditing({ ...editing, description_ar: e.target.value })} />
              </Field>
              <Field label={isAr ? "وصف (EN)" : "Description (EN)"}>
                <Textarea rows={2} value={editing.description_en ?? ""} onChange={(e) => setEditing({ ...editing, description_en: e.target.value })} />
              </Field>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <Label className="text-sm">{isAr ? "منشور" : "Published"}</Label>
                  <Switch checked={editing.is_published ?? true} onCheckedChange={(v) => setEditing({ ...editing, is_published: v })} />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border p-3">
                  <Label className="text-sm">{isAr ? "معاينة مجانية" : "Free preview"}</Label>
                  <Switch checked={editing.is_free_preview ?? false} onCheckedChange={(v) => setEditing({ ...editing, is_free_preview: v })} />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={save}><Save className="h-4 w-4 me-1" /> {isAr ? "حفظ" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm">{label}{required && <span className="text-destructive ms-1">*</span>}</Label>
      {children}
    </div>
  );
}

function formatDuration(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}
