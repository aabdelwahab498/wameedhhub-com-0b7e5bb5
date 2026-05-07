import { useEffect, useState, useCallback } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { Save, Plus, Pencil, Trash2, Upload, Facebook, MessageCircle, Send, ArrowUp, ArrowDown } from "lucide-react";

type Settings = {
  id: string;
  hero_badge_ar: string; hero_badge_en: string;
  hero_title_ar: string; hero_title_en: string;
  hero_subtitle_ar: string; hero_subtitle_en: string;
  hero_highlight_ar: string; hero_highlight_en: string;
  marquee_badge_ar: string; marquee_badge_en: string;
  marquee_title_ar: string; marquee_title_en: string;
  marquee_stat_ar: string; marquee_stat_en: string;
  community_facebook_url: string | null;
  community_whatsapp_url: string | null;
  community_telegram_url: string | null;
  courses_whatsapp_number: string | null;
};

type Faq = {
  id: string;
  question_ar: string; question_en: string;
  answer_ar: string;   answer_en: string;
  keywords: string | null;
  position: number;
  active: boolean;
};

type Student = {
  id: string;
  photo_url: string;
  name_ar: string; name_en: string;
  role_ar: string; role_en: string;
  position: number;
  active: boolean;
};

const CoursesPageAdmin = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [tab, setTab] = useState("hero");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [editingFaq, setEditingFaq] = useState<Faq | null>(null);
  const [faqDialogOpen, setFaqDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [s, st, fq] = await Promise.all([
      supabase.from("courses_page_settings").select("*").limit(1).maybeSingle(),
      supabase.from("success_students").select("*").order("position"),
      supabase.from("courses_faqs").select("*").order("position"),
    ]);
    if (s.data) setSettings(s.data as Settings);
    if (st.data) setStudents(st.data as Student[]);
    if (fq.data) setFaqs(fq.data as Faq[]);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const saveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    const { error } = await supabase
      .from("courses_page_settings")
      .update({
        hero_badge_ar: settings.hero_badge_ar, hero_badge_en: settings.hero_badge_en,
        hero_title_ar: settings.hero_title_ar, hero_title_en: settings.hero_title_en,
        hero_subtitle_ar: settings.hero_subtitle_ar, hero_subtitle_en: settings.hero_subtitle_en,
        hero_highlight_ar: settings.hero_highlight_ar, hero_highlight_en: settings.hero_highlight_en,
        marquee_badge_ar: settings.marquee_badge_ar, marquee_badge_en: settings.marquee_badge_en,
        marquee_title_ar: settings.marquee_title_ar, marquee_title_en: settings.marquee_title_en,
        marquee_stat_ar: settings.marquee_stat_ar, marquee_stat_en: settings.marquee_stat_en,
        community_facebook_url: settings.community_facebook_url,
        community_whatsapp_url: settings.community_whatsapp_url,
        community_telegram_url: settings.community_telegram_url,
        courses_whatsapp_number: settings.courses_whatsapp_number,
      })
      .eq("id", settings.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success(isAr ? "تم الحفظ" : "Saved");
  };

  const setS = (patch: Partial<Settings>) => setSettings(s => s ? { ...s, ...patch } : s);

  const openNew = () => {
    setEditing({
      id: "", photo_url: "", name_ar: "", name_en: "", role_ar: "", role_en: "",
      position: students.length + 1, active: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (s: Student) => { setEditing({ ...s }); setDialogOpen(true); };

  const handleUpload = async (file: File) => {
    if (!editing) return;
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("success-students").upload(path, file, { upsert: true });
    if (error) { toast.error(error.message); return; }
    const { data } = supabase.storage.from("success-students").getPublicUrl(path);
    setEditing({ ...editing, photo_url: data.publicUrl });
    toast.success(isAr ? "تم رفع الصورة" : "Photo uploaded");
  };

  const saveStudent = async () => {
    if (!editing) return;
    if (!editing.photo_url || !editing.name_ar || !editing.name_en || !editing.role_ar || !editing.role_en) {
      toast.error(isAr ? "املأ كل الحقول" : "Fill all fields"); return;
    }
    if (editing.id) {
      const { error } = await supabase.from("success_students").update({
        photo_url: editing.photo_url, name_ar: editing.name_ar, name_en: editing.name_en,
        role_ar: editing.role_ar, role_en: editing.role_en, position: editing.position, active: editing.active,
      }).eq("id", editing.id);
      if (error) return toast.error(error.message);
    } else {
      const { error } = await supabase.from("success_students").insert({
        photo_url: editing.photo_url, name_ar: editing.name_ar, name_en: editing.name_en,
        role_ar: editing.role_ar, role_en: editing.role_en, position: editing.position, active: editing.active,
      });
      if (error) return toast.error(error.message);
    }
    setDialogOpen(false);
    toast.success(isAr ? "تم الحفظ" : "Saved");
    refresh();
  };

  const deleteStudent = async (id: string) => {
    if (!confirm(isAr ? "حذف هذا الطالب؟" : "Delete this student?")) return;
    const { error } = await supabase.from("success_students").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحذف" : "Deleted");
    refresh();
  };

  const move = async (s: Student, dir: -1 | 1) => {
    const sorted = [...students].sort((a, b) => a.position - b.position);
    const idx = sorted.findIndex(x => x.id === s.id);
    const swapWith = sorted[idx + dir];
    if (!swapWith) return;
    await Promise.all([
      supabase.from("success_students").update({ position: swapWith.position }).eq("id", s.id),
      supabase.from("success_students").update({ position: s.position }).eq("id", swapWith.id),
    ]);
    refresh();
  };

  const openNewFaq = () => {
    setEditingFaq({ id: "", question_ar: "", question_en: "", answer_ar: "", answer_en: "", keywords: "", position: faqs.length + 1, active: true });
    setFaqDialogOpen(true);
  };
  const openEditFaq = (f: Faq) => { setEditingFaq({ ...f }); setFaqDialogOpen(true); };
  const saveFaq = async () => {
    if (!editingFaq) return;
    if (!editingFaq.question_ar || !editingFaq.question_en || !editingFaq.answer_ar || !editingFaq.answer_en) {
      toast.error(isAr ? "املأ السؤال والإجابة بالعربي والإنجليزي" : "Fill question and answer in both languages"); return;
    }
    const payload = {
      question_ar: editingFaq.question_ar, question_en: editingFaq.question_en,
      answer_ar: editingFaq.answer_ar, answer_en: editingFaq.answer_en,
      keywords: editingFaq.keywords, position: editingFaq.position, active: editingFaq.active,
    };
    const { error } = editingFaq.id
      ? await supabase.from("courses_faqs").update(payload).eq("id", editingFaq.id)
      : await supabase.from("courses_faqs").insert(payload);
    if (error) return toast.error(error.message);
    setFaqDialogOpen(false);
    toast.success(isAr ? "تم الحفظ" : "Saved");
    refresh();
  };
  const deleteFaq = async (id: string) => {
    if (!confirm(isAr ? "حذف هذا السؤال؟" : "Delete this FAQ?")) return;
    const { error } = await supabase.from("courses_faqs").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحذف" : "Deleted");
    refresh();
  };

  return (
    <AdminLayout
      title={isAr ? "إعدادات صفحة الكورسات" : "Courses page settings"}
      description={isAr ? "تحكم كامل في النصوص، روابط المجتمع، وقسم نماذج النجاح." : "Manage hero text, community links, and success stories section."}
    >
      {loading || !settings ? (
        <div className="text-center text-muted-foreground py-12">{isAr ? "جاري التحميل..." : "Loading..."}</div>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="hero">{isAr ? "نصوص الـ Hero" : "Hero"}</TabsTrigger>
            <TabsTrigger value="marquee">{isAr ? "قسم النجاحات" : "Success section"}</TabsTrigger>
            <TabsTrigger value="community">{isAr ? "روابط المجتمع" : "Community"}</TabsTrigger>
            <TabsTrigger value="students">{isAr ? "صور الطلبة" : "Students"}</TabsTrigger>
            <TabsTrigger value="faqs">{isAr ? "أسئلة الكورسات" : "Courses FAQs"}</TabsTrigger>
          </TabsList>

          {/* HERO */}
          <TabsContent value="hero" className="mt-6">
            <Card>
              <CardHeader><CardTitle>{isAr ? "نصوص رأس الصفحة" : "Hero copy"}</CardTitle></CardHeader>
              <CardContent className="grid md:grid-cols-2 gap-4">
                <div><Label>{isAr ? "الشارة (عربي)" : "Badge (AR)"}</Label><Input value={settings.hero_badge_ar} onChange={e => setS({ hero_badge_ar: e.target.value })} /></div>
                <div><Label>{isAr ? "الشارة (إنجليزي)" : "Badge (EN)"}</Label><Input value={settings.hero_badge_en} onChange={e => setS({ hero_badge_en: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>{isAr ? "العنوان (عربي)" : "Title (AR)"}</Label><Input value={settings.hero_title_ar} onChange={e => setS({ hero_title_ar: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>{isAr ? "العنوان (إنجليزي)" : "Title (EN)"}</Label><Input value={settings.hero_title_en} onChange={e => setS({ hero_title_en: e.target.value })} /></div>
                <div><Label>{isAr ? "الوصف (عربي)" : "Subtitle (AR)"}</Label><Textarea value={settings.hero_subtitle_ar} onChange={e => setS({ hero_subtitle_ar: e.target.value })} rows={3} /></div>
                <div><Label>{isAr ? "الوصف (إنجليزي)" : "Subtitle (EN)"}</Label><Textarea value={settings.hero_subtitle_en} onChange={e => setS({ hero_subtitle_en: e.target.value })} rows={3} /></div>
                <div><Label>{isAr ? "السطر المميز (عربي)" : "Highlight (AR)"}</Label><Textarea value={settings.hero_highlight_ar} onChange={e => setS({ hero_highlight_ar: e.target.value })} rows={2} /></div>
                <div><Label>{isAr ? "السطر المميز (إنجليزي)" : "Highlight (EN)"}</Label><Textarea value={settings.hero_highlight_en} onChange={e => setS({ hero_highlight_en: e.target.value })} rows={2} /></div>
                <div className="md:col-span-2"><Button onClick={saveSettings} disabled={saving}><Save className="h-4 w-4 me-2" />{isAr ? "حفظ" : "Save"}</Button></div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* MARQUEE TEXT */}
          <TabsContent value="marquee" className="mt-6">
            <Card>
              <CardHeader><CardTitle>{isAr ? "نصوص قسم نماذج النجاح" : "Success section copy"}</CardTitle></CardHeader>
              <CardContent className="grid md:grid-cols-2 gap-4">
                <div><Label>{isAr ? "الشارة (عربي)" : "Badge (AR)"}</Label><Input value={settings.marquee_badge_ar} onChange={e => setS({ marquee_badge_ar: e.target.value })} /></div>
                <div><Label>{isAr ? "الشارة (إنجليزي)" : "Badge (EN)"}</Label><Input value={settings.marquee_badge_en} onChange={e => setS({ marquee_badge_en: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>{isAr ? "العنوان (عربي)" : "Title (AR)"}</Label><Input value={settings.marquee_title_ar} onChange={e => setS({ marquee_title_ar: e.target.value })} /></div>
                <div className="md:col-span-2"><Label>{isAr ? "العنوان (إنجليزي)" : "Title (EN)"}</Label><Input value={settings.marquee_title_en} onChange={e => setS({ marquee_title_en: e.target.value })} /></div>
                <div><Label>{isAr ? "الإحصائية (عربي)" : "Stat line (AR)"}</Label><Input value={settings.marquee_stat_ar} onChange={e => setS({ marquee_stat_ar: e.target.value })} /></div>
                <div><Label>{isAr ? "الإحصائية (إنجليزي)" : "Stat line (EN)"}</Label><Input value={settings.marquee_stat_en} onChange={e => setS({ marquee_stat_en: e.target.value })} /></div>
                <div className="md:col-span-2"><Button onClick={saveSettings} disabled={saving}><Save className="h-4 w-4 me-2" />{isAr ? "حفظ" : "Save"}</Button></div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* COMMUNITY */}
          <TabsContent value="community" className="mt-6">
            <Card>
              <CardHeader><CardTitle>{isAr ? "روابط مجتمع وميض" : "WAMEEDH community links"}</CardTitle></CardHeader>
              <CardContent className="grid gap-4 max-w-2xl">
                <div>
                  <Label className="flex items-center gap-2"><Facebook className="h-4 w-4 text-[#1877F2]" /> {isAr ? "جروب فيسبوك" : "Facebook group"}</Label>
                  <Input placeholder="https://facebook.com/groups/..." value={settings.community_facebook_url ?? ""} onChange={e => setS({ community_facebook_url: e.target.value })} />
                </div>
                <div>
                  <Label className="flex items-center gap-2"><MessageCircle className="h-4 w-4 text-[#25D366]" /> {isAr ? "جروب واتساب" : "WhatsApp group"}</Label>
                  <Input placeholder="https://chat.whatsapp.com/..." value={settings.community_whatsapp_url ?? ""} onChange={e => setS({ community_whatsapp_url: e.target.value })} />
                </div>
                <div>
                  <Label className="flex items-center gap-2"><Send className="h-4 w-4 text-[#229ED9]" /> {isAr ? "قناة تيليجرام" : "Telegram channel"}</Label>
                  <Input placeholder="https://t.me/..." value={settings.community_telegram_url ?? ""} onChange={e => setS({ community_telegram_url: e.target.value })} />
                </div>
                <div className="pt-2 border-t">
                  <Label className="flex items-center gap-2"><MessageCircle className="h-4 w-4 text-[#25D366]" /> {isAr ? "رقم واتساب خدمة عملاء الكورسات" : "Courses customer-service WhatsApp number"}</Label>
                  <Input placeholder="+201xxxxxxxxx" dir="ltr" value={settings.courses_whatsapp_number ?? ""} onChange={e => setS({ courses_whatsapp_number: e.target.value })} />
                  <div className="text-xs text-muted-foreground mt-1">{isAr ? "هيظهر في وميض المساعد عند سؤال أي عميل عن الكورسات." : "Used by Wamdah assistant for course-related questions."}</div>
                </div>
                <div><Button onClick={saveSettings} disabled={saving}><Save className="h-4 w-4 me-2" />{isAr ? "حفظ" : "Save"}</Button></div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* STUDENTS */}
          <TabsContent value="students" className="mt-6">
            <div className="flex justify-between items-center mb-4">
              <div className="text-sm text-muted-foreground">{students.length} {isAr ? "طالب" : "students"}</div>
              <Button onClick={openNew}><Plus className="h-4 w-4 me-2" />{isAr ? "إضافة طالب" : "Add student"}</Button>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {students.sort((a, b) => a.position - b.position).map((s) => (
                <Card key={s.id} className={!s.active ? "opacity-50" : ""}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <img src={s.photo_url} alt={s.name_ar} className="h-14 w-14 rounded-full object-cover" />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm truncate">{isAr ? s.name_ar : s.name_en}</div>
                      <div className="text-xs text-muted-foreground truncate">{isAr ? s.role_ar : s.role_en}</div>
                      <div className="text-[10px] text-muted-foreground">#{s.position}{!s.active && (isAr ? " • مخفي" : " • hidden")}</div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(s, -1)}><ArrowUp className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => move(s, 1)}><ArrowDown className="h-3.5 w-3.5" /></Button>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(s)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteStudent(s.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* FAQS */}
          <TabsContent value="faqs" className="mt-6">
            <div className="flex justify-between items-center mb-4">
              <div className="text-sm text-muted-foreground">{faqs.length} {isAr ? "سؤال" : "FAQs"}</div>
              <Button onClick={openNewFaq}><Plus className="h-4 w-4 me-2" />{isAr ? "إضافة سؤال" : "Add FAQ"}</Button>
            </div>
            <div className="grid gap-3">
              {faqs.sort((a, b) => a.position - b.position).map((f) => (
                <Card key={f.id} className={!f.active ? "opacity-50" : ""}>
                  <CardContent className="p-4 flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm">{isAr ? f.question_ar : f.question_en}</div>
                      <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{isAr ? f.answer_ar : f.answer_en}</div>
                      <div className="text-[10px] text-muted-foreground mt-1">#{f.position}{!f.active && (isAr ? " • مخفي" : " • hidden")}{f.keywords ? ` • ${f.keywords}` : ""}</div>
                    </div>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEditFaq(f)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteFaq(f.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      )}

      {/* Student dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing?.id ? (isAr ? "تعديل طالب" : "Edit student") : (isAr ? "إضافة طالب" : "Add student")}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="grid gap-3">
              <div className="flex items-center gap-3">
                {editing.photo_url ? (
                  <img src={editing.photo_url} alt="" className="h-16 w-16 rounded-full object-cover" />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-muted" />
                )}
                <label className="flex-1">
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                    const f = e.target.files?.[0]; if (f) handleUpload(f);
                  }} />
                  <Button type="button" variant="outline" className="w-full" asChild>
                    <span><Upload className="h-4 w-4 me-2" />{isAr ? "ارفع صورة" : "Upload photo"}</span>
                  </Button>
                </label>
              </div>
              <Input placeholder={isAr ? "أو الصق رابط صورة" : "Or paste image URL"} value={editing.photo_url} onChange={e => setEditing({ ...editing, photo_url: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <div><Label>{isAr ? "الاسم (عربي)" : "Name (AR)"}</Label><Input value={editing.name_ar} onChange={e => setEditing({ ...editing, name_ar: e.target.value })} /></div>
                <div><Label>{isAr ? "الاسم (إنجليزي)" : "Name (EN)"}</Label><Input value={editing.name_en} onChange={e => setEditing({ ...editing, name_en: e.target.value })} /></div>
                <div><Label>{isAr ? "المسمى (عربي)" : "Role (AR)"}</Label><Input value={editing.role_ar} onChange={e => setEditing({ ...editing, role_ar: e.target.value })} /></div>
                <div><Label>{isAr ? "المسمى (إنجليزي)" : "Role (EN)"}</Label><Input value={editing.role_en} onChange={e => setEditing({ ...editing, role_en: e.target.value })} /></div>
                <div><Label>{isAr ? "الترتيب" : "Position"}</Label><Input type="number" value={editing.position} onChange={e => setEditing({ ...editing, position: Number(e.target.value) })} /></div>
                <div className="flex items-end gap-2"><Switch checked={editing.active} onCheckedChange={(v) => setEditing({ ...editing, active: v })} /><span className="text-sm">{isAr ? "ظاهر" : "Active"}</span></div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>{isAr ? "إلغاء" : "Cancel"}</Button>
            <Button onClick={saveStudent}><Save className="h-4 w-4 me-2" />{isAr ? "حفظ" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* FAQ dialog */}
      <Dialog open={faqDialogOpen} onOpenChange={setFaqDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingFaq?.id ? (isAr ? "تعديل سؤال" : "Edit FAQ") : (isAr ? "إضافة سؤال" : "Add FAQ")}</DialogTitle>
          </DialogHeader>
          {editingFaq && (
            <div className="grid gap-3 max-h-[60vh] overflow-y-auto pe-1">
              <div><Label>{isAr ? "السؤال (عربي)" : "Question (AR)"}</Label><Input value={editingFaq.question_ar} onChange={e => setEditingFaq({ ...editingFaq, question_ar: e.target.value })} /></div>
              <div><Label>{isAr ? "السؤال (إنجليزي)" : "Question (EN)"}</Label><Input value={editingFaq.question_en} onChange={e => setEditingFaq({ ...editingFaq, question_en: e.target.value })} /></div>
              <div><Label>{isAr ? "الإجابة (عربي)" : "Answer (AR)"}</Label><Textarea rows={3} value={editingFaq.answer_ar} onChange={e => setEditingFaq({ ...editingFaq, answer_ar: e.target.value })} /></div>
              <div><Label>{isAr ? "الإجابة (إنجليزي)" : "Answer (EN)"}</Label><Textarea rows={3} value={editingFaq.answer_en} onChange={e => setEditingFaq({ ...editingFaq, answer_en: e.target.value })} /></div>
              <div><Label>{isAr ? "كلمات مفتاحية (مفصولة بفاصلة)" : "Keywords (comma-separated)"}</Label><Input value={editingFaq.keywords ?? ""} onChange={e => setEditingFaq({ ...editingFaq, keywords: e.target.value })} placeholder="شهادة, certificate, دفع, payment" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>{isAr ? "الترتيب" : "Position"}</Label><Input type="number" value={editingFaq.position} onChange={e => setEditingFaq({ ...editingFaq, position: Number(e.target.value) })} /></div>
                <div className="flex items-end gap-2"><Switch checked={editingFaq.active} onCheckedChange={(v) => setEditingFaq({ ...editingFaq, active: v })} /><span className="text-sm">{isAr ? "ظاهر" : "Active"}</span></div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setFaqDialogOpen(false)}>{isAr ? "إلغاء" : "Cancel"}</Button>
            <Button onClick={saveFaq}><Save className="h-4 w-4 me-2" />{isAr ? "حفظ" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default CoursesPageAdmin;
