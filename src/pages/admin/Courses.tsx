import { useEffect, useMemo, useState, useCallback } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import {
  Plus, Save, Trash2, Pencil, Star, CheckCircle2, XCircle, GraduationCap,
  Users as UsersIcon, BookOpen, MessageSquareQuote, Layers, PlayCircle,
} from "lucide-react";
import { LessonsManager } from "@/components/admin/LessonsManager";

type Category = {
  id: string; code: string; name_en: string; name_ar: string;
  description_en: string | null; description_ar: string | null;
  icon: string | null; position: number; active: boolean;
};
type Tutor = {
  id: string; user_id: string | null; full_name: string;
  title_en: string | null; title_ar: string | null;
  bio_en: string | null; bio_ar: string | null;
  avatar_url: string | null; email: string | null; phone: string | null;
  facebook_url: string | null; instagram_url: string | null;
  linkedin_url: string | null; youtube_url: string | null;
  twitter_url: string | null; website_url: string | null;
  active: boolean; position: number;
};
type Course = {
  id: string; category_id: string | null; tutor_id: string | null;
  title_en: string; title_ar: string; slug: string | null;
  short_description_en: string | null; short_description_ar: string | null;
  description_en: string | null; description_ar: string | null;
  cover_image_url: string | null; trailer_video_url: string | null;
  level: "beginner" | "intermediate" | "advanced" | "all_levels";
  status: "draft" | "published" | "archived";
  price_cents: number; currency: string;
  duration_hours: number | null; total_lessons: number;
  language: string; is_featured: boolean;
  facebook_url: string | null; instagram_url: string | null;
  youtube_url: string | null; whatsapp_group_url: string | null;
  external_enroll_url: string | null;
  position: number; enrollment_count: number; average_rating: number;
  partnership_type?: "normal" | "partner" | "private";
  instructor_id?: string | null;
  platform_share_percent?: number | null;
  platform_flat_fee_cents?: number;
  recorded_enabled?: boolean;
  live_enabled?: boolean;
  live_price_cents?: number;
  live_currency?: string;
  live_seats_total?: number | null;
  live_seats_taken?: number;
  live_starts_at?: string | null;
  live_schedule_notes_en?: string | null;
  live_schedule_notes_ar?: string | null;
};
type InstructorOpt = { id: string; full_name: string; default_platform_share_percent: number };
type Enrollment = {
  id: string; course_id: string; student_user_id: string | null;
  student_name: string; student_email: string; student_phone: string | null;
  status: "pending_payment" | "active" | "completed" | "cancelled" | "refunded";
  amount_paid_cents: number; currency: string;
  payment_method: string | null; payment_reference: string | null;
  payment_proof_url: string | null; notes: string | null;
  enrolled_at: string; activated_at: string | null;
};
type Review = {
  id: string; course_id: string; enrollment_id: string | null;
  student_user_id: string | null; student_name: string;
  student_email: string | null; student_avatar_url: string | null;
  rating: number; comment: string | null;
  source: "platform" | "facebook" | "instagram" | "google" | "youtube" | "whatsapp" | "other";
  source_url: string | null;
  status: "pending" | "approved" | "rejected";
  is_featured: boolean; created_at: string;
};

const LEVELS = ["beginner", "intermediate", "advanced", "all_levels"] as const;
const STATUSES = ["draft", "published", "archived"] as const;
const ENROLL_STATUSES = ["pending_payment", "active", "completed", "cancelled", "refunded"] as const;
const REVIEW_SOURCES = ["platform", "facebook", "instagram", "google", "youtube", "whatsapp", "other"] as const;

const AdminCourses = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [tab, setTab] = useState("courses");
  const [loading, setLoading] = useState(true);

  const [categories, setCategories] = useState<Category[]>([]);
  const [tutors, setTutors] = useState<Tutor[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [c, t, co, e, r] = await Promise.all([
      supabase.from("course_categories").select("*").order("position"),
      supabase.from("course_tutors").select("*").order("position"),
      supabase.from("courses").select("*").order("position"),
      supabase.from("course_enrollments").select("*").order("enrolled_at", { ascending: false }),
      supabase.from("course_reviews").select("*").order("created_at", { ascending: false }),
    ]);
    if (c.data) setCategories(c.data as Category[]);
    if (t.data) setTutors(t.data as Tutor[]);
    if (co.data) setCourses(co.data as Course[]);
    if (e.data) setEnrollments(e.data as Enrollment[]);
    if (r.data) setReviews(r.data as Review[]);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return (
    <AdminLayout
      title={isAr ? "إدارة الكورسات" : "Courses Management"}
      description={isAr ? "أضف وعدّل وتحكم في الكورسات والمدرسين والطلبة والمراجعات." : "Manage courses, tutors, students and reviews."}
    >
      {loading ? (
        <div className="text-center text-muted-foreground py-12">{isAr ? "جاري التحميل..." : "Loading..."}</div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4 mb-6">
            <StatCard icon={Layers} label={isAr ? "تخصصات" : "Categories"} value={categories.length} />
            <StatCard icon={GraduationCap} label={isAr ? "مدرسين" : "Tutors"} value={tutors.length} />
            <StatCard icon={BookOpen} label={isAr ? "كورسات" : "Courses"} value={courses.length} />
            <StatCard icon={UsersIcon} label={isAr ? "تسجيلات" : "Enrollments"} value={enrollments.length} />
            <StatCard icon={MessageSquareQuote} label={isAr ? "مراجعات" : "Reviews"} value={reviews.length} />
          </div>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="flex-wrap h-auto">
              <TabsTrigger value="courses">{isAr ? "الكورسات" : "Courses"}</TabsTrigger>
              <TabsTrigger value="categories">{isAr ? "التخصصات" : "Categories"}</TabsTrigger>
              <TabsTrigger value="tutors">{isAr ? "المدرسين" : "Tutors"}</TabsTrigger>
              <TabsTrigger value="enrollments">{isAr ? "الطلبة" : "Students"}</TabsTrigger>
              <TabsTrigger value="reviews">{isAr ? "المراجعات" : "Reviews"}</TabsTrigger>
            </TabsList>

            <TabsContent value="courses" className="mt-6">
              <CoursesTab courses={courses} categories={categories} tutors={tutors} isAr={isAr} refresh={refresh} />
            </TabsContent>
            <TabsContent value="categories" className="mt-6">
              <CategoriesTab categories={categories} isAr={isAr} refresh={refresh} />
            </TabsContent>
            <TabsContent value="tutors" className="mt-6">
              <TutorsTab tutors={tutors} isAr={isAr} refresh={refresh} />
            </TabsContent>
            <TabsContent value="enrollments" className="mt-6">
              <EnrollmentsTab enrollments={enrollments} courses={courses} isAr={isAr} refresh={refresh} />
            </TabsContent>
            <TabsContent value="reviews" className="mt-6">
              <ReviewsTab reviews={reviews} courses={courses} isAr={isAr} refresh={refresh} />
            </TabsContent>
          </Tabs>
        </>
      )}
    </AdminLayout>
  );
};

const StatCard = ({ icon: Icon, label, value }: { icon: typeof BookOpen; label: string; value: number }) => (
  <Card>
    <CardContent className="p-4 flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-primary"><Icon className="h-5 w-5" /></div>
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-xl font-bold">{value}</div>
      </div>
    </CardContent>
  </Card>
);

// ============ CATEGORIES ============
const CategoriesTab = ({ categories, isAr, refresh }: { categories: Category[]; isAr: boolean; refresh: () => Promise<void> }) => {
  const [editing, setEditing] = useState<Partial<Category> | null>(null);

  const save = async () => {
    if (!editing?.code || !editing?.name_en || !editing?.name_ar) {
      toast.error(isAr ? "املأ الحقول المطلوبة" : "Fill required fields");
      return;
    }
    const payload = {
      code: editing.code, name_en: editing.name_en, name_ar: editing.name_ar,
      description_en: editing.description_en ?? null, description_ar: editing.description_ar ?? null,
      icon: editing.icon ?? null, position: editing.position ?? 0, active: editing.active ?? true,
    };
    const { error } = editing.id
      ? await supabase.from("course_categories").update(payload).eq("id", editing.id)
      : await supabase.from("course_categories").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحفظ" : "Saved");
    setEditing(null);
    refresh();
  };

  const remove = async (id: string) => {
    if (!confirm(isAr ? "حذف هذا التخصص؟" : "Delete this category?")) return;
    const { error } = await supabase.from("course_categories").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحذف" : "Deleted");
    refresh();
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button onClick={() => setEditing({ active: true, position: categories.length })}>
          <Plus className="h-4 w-4 me-1" /> {isAr ? "إضافة تخصص" : "Add category"}
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <Card key={c.id}>
            <CardContent className="p-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold truncate">{isAr ? c.name_ar : c.name_en}</h3>
                  {!c.active && <Badge variant="outline">{isAr ? "غير مفعل" : "Inactive"}</Badge>}
                </div>
                <div className="text-xs text-muted-foreground font-mono">{c.code}</div>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button size="icon" variant="ghost" onClick={() => setEditing(c)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" onClick={() => remove(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? (isAr ? "تعديل تخصص" : "Edit category") : (isAr ? "تخصص جديد" : "New category")}</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <Field label={isAr ? "الكود" : "Code"} required><Input value={editing.code ?? ""} onChange={(e) => setEditing({ ...editing, code: e.target.value })} /></Field>
              <Field label={isAr ? "الاسم بالإنجليزي" : "Name (EN)"} required><Input value={editing.name_en ?? ""} onChange={(e) => setEditing({ ...editing, name_en: e.target.value })} /></Field>
              <Field label={isAr ? "الاسم بالعربي" : "Name (AR)"} required><Input value={editing.name_ar ?? ""} onChange={(e) => setEditing({ ...editing, name_ar: e.target.value })} /></Field>
              <Field label={isAr ? "الأيقونة (اسم Lucide)" : "Icon (Lucide name)"}><Input value={editing.icon ?? ""} onChange={(e) => setEditing({ ...editing, icon: e.target.value })} placeholder="Megaphone" /></Field>
              <Field label={isAr ? "الترتيب" : "Position"}><Input type="number" value={editing.position ?? 0} onChange={(e) => setEditing({ ...editing, position: Number(e.target.value) })} /></Field>
              <div className="flex items-center justify-between"><Label>{isAr ? "مفعل" : "Active"}</Label><Switch checked={editing.active ?? true} onCheckedChange={(v) => setEditing({ ...editing, active: v })} /></div>
            </div>
          )}
          <DialogFooter><Button onClick={save}><Save className="h-4 w-4 me-1" /> {isAr ? "حفظ" : "Save"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ============ TUTORS ============
const TutorsTab = ({ tutors, isAr, refresh }: { tutors: Tutor[]; isAr: boolean; refresh: () => Promise<void> }) => {
  const [editing, setEditing] = useState<Partial<Tutor> | null>(null);

  const save = async () => {
    if (!editing?.full_name) return toast.error(isAr ? "الاسم مطلوب" : "Name required");
    const payload = {
      full_name: editing.full_name, title_en: editing.title_en ?? null, title_ar: editing.title_ar ?? null,
      bio_en: editing.bio_en ?? null, bio_ar: editing.bio_ar ?? null,
      avatar_url: editing.avatar_url ?? null, email: editing.email ?? null, phone: editing.phone ?? null,
      facebook_url: editing.facebook_url ?? null, instagram_url: editing.instagram_url ?? null,
      linkedin_url: editing.linkedin_url ?? null, youtube_url: editing.youtube_url ?? null,
      twitter_url: editing.twitter_url ?? null, website_url: editing.website_url ?? null,
      active: editing.active ?? true, position: editing.position ?? 0,
    };
    const { error } = editing.id
      ? await supabase.from("course_tutors").update(payload).eq("id", editing.id)
      : await supabase.from("course_tutors").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحفظ" : "Saved");
    setEditing(null);
    refresh();
  };

  const remove = async (id: string) => {
    if (!confirm(isAr ? "حذف هذا المدرس؟" : "Delete this tutor?")) return;
    const { error } = await supabase.from("course_tutors").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحذف" : "Deleted");
    refresh();
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button onClick={() => setEditing({ active: true, position: tutors.length })}>
          <Plus className="h-4 w-4 me-1" /> {isAr ? "إضافة مدرس" : "Add tutor"}
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {tutors.map((t) => (
          <Card key={t.id}>
            <CardContent className="p-4 flex items-start gap-3">
              {t.avatar_url ? (
                <img src={t.avatar_url} alt={t.full_name} className="h-12 w-12 rounded-full object-cover" />
              ) : (
                <div className="h-12 w-12 rounded-full bg-secondary grid place-items-center"><GraduationCap className="h-5 w-5 text-primary" /></div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold truncate">{t.full_name}</h3>
                <div className="text-xs text-muted-foreground truncate">{isAr ? t.title_ar : t.title_en}</div>
                {!t.active && <Badge variant="outline" className="mt-1">{isAr ? "غير مفعل" : "Inactive"}</Badge>}
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" onClick={() => setEditing(t)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" onClick={() => remove(t.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? (isAr ? "تعديل مدرس" : "Edit tutor") : (isAr ? "مدرس جديد" : "New tutor")}</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <Field label={isAr ? "الاسم الكامل" : "Full name"} required><Input value={editing.full_name ?? ""} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={isAr ? "المسمى (EN)" : "Title (EN)"}><Input value={editing.title_en ?? ""} onChange={(e) => setEditing({ ...editing, title_en: e.target.value })} /></Field>
                <Field label={isAr ? "المسمى (AR)" : "Title (AR)"}><Input value={editing.title_ar ?? ""} onChange={(e) => setEditing({ ...editing, title_ar: e.target.value })} /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Email"><Input type="email" value={editing.email ?? ""} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></Field>
                <Field label={isAr ? "الهاتف" : "Phone"}><Input value={editing.phone ?? ""} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></Field>
              </div>
              <Field label={isAr ? "صورة (URL)" : "Avatar URL"}><Input value={editing.avatar_url ?? ""} onChange={(e) => setEditing({ ...editing, avatar_url: e.target.value })} /></Field>
              <Field label={isAr ? "نبذة (EN)" : "Bio (EN)"}><Textarea rows={2} value={editing.bio_en ?? ""} onChange={(e) => setEditing({ ...editing, bio_en: e.target.value })} /></Field>
              <Field label={isAr ? "نبذة (AR)" : "Bio (AR)"}><Textarea rows={2} value={editing.bio_ar ?? ""} onChange={(e) => setEditing({ ...editing, bio_ar: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Facebook"><Input value={editing.facebook_url ?? ""} onChange={(e) => setEditing({ ...editing, facebook_url: e.target.value })} /></Field>
                <Field label="Instagram"><Input value={editing.instagram_url ?? ""} onChange={(e) => setEditing({ ...editing, instagram_url: e.target.value })} /></Field>
                <Field label="LinkedIn"><Input value={editing.linkedin_url ?? ""} onChange={(e) => setEditing({ ...editing, linkedin_url: e.target.value })} /></Field>
                <Field label="YouTube"><Input value={editing.youtube_url ?? ""} onChange={(e) => setEditing({ ...editing, youtube_url: e.target.value })} /></Field>
                <Field label="Twitter / X"><Input value={editing.twitter_url ?? ""} onChange={(e) => setEditing({ ...editing, twitter_url: e.target.value })} /></Field>
                <Field label={isAr ? "الموقع" : "Website"}><Input value={editing.website_url ?? ""} onChange={(e) => setEditing({ ...editing, website_url: e.target.value })} /></Field>
              </div>
              <div className="flex items-center justify-between"><Label>{isAr ? "مفعل" : "Active"}</Label><Switch checked={editing.active ?? true} onCheckedChange={(v) => setEditing({ ...editing, active: v })} /></div>
            </div>
          )}
          <DialogFooter><Button onClick={save}><Save className="h-4 w-4 me-1" /> {isAr ? "حفظ" : "Save"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ============ COURSES ============
const CoursesTab = ({ courses, categories, tutors, isAr, refresh }: { courses: Course[]; categories: Category[]; tutors: Tutor[]; isAr: boolean; refresh: () => Promise<void> }) => {
  const [editing, setEditing] = useState<Partial<Course> | null>(null);
  const [lessonsForCourse, setLessonsForCourse] = useState<Course | null>(null);
  const [instructors, setInstructors] = useState<InstructorOpt[]>([]);

  useEffect(() => {
    supabase.from("instructors" as any).select("id,full_name,default_platform_share_percent").eq("active", true)
      .then(({ data }) => setInstructors((data as any) ?? []));
  }, []);

  const save = async () => {
    if (!editing?.title_en || !editing?.title_ar) return toast.error(isAr ? "العنوان مطلوب" : "Title required");
    const payload = {
      category_id: editing.category_id ?? null, tutor_id: editing.tutor_id ?? null,
      title_en: editing.title_en, title_ar: editing.title_ar, slug: editing.slug ?? null,
      short_description_en: editing.short_description_en ?? null, short_description_ar: editing.short_description_ar ?? null,
      description_en: editing.description_en ?? null, description_ar: editing.description_ar ?? null,
      cover_image_url: editing.cover_image_url ?? null, trailer_video_url: editing.trailer_video_url ?? null,
      level: editing.level ?? "all_levels", status: editing.status ?? "draft",
      price_cents: editing.price_cents ?? 0, currency: editing.currency ?? "USD",
      duration_hours: editing.duration_hours ?? null, total_lessons: editing.total_lessons ?? 0,
      language: editing.language ?? "ar", is_featured: editing.is_featured ?? false,
      facebook_url: editing.facebook_url ?? null, instagram_url: editing.instagram_url ?? null,
      youtube_url: editing.youtube_url ?? null, whatsapp_group_url: editing.whatsapp_group_url ?? null,
      external_enroll_url: editing.external_enroll_url ?? null, position: editing.position ?? 0,
      partnership_type: editing.partnership_type ?? "normal",
      instructor_id: editing.partnership_type === "partner" ? (editing.instructor_id ?? null) : null,
      platform_share_percent: editing.platform_share_percent ?? null,
      platform_flat_fee_cents: editing.platform_flat_fee_cents ?? 0,
      recorded_enabled: editing.recorded_enabled ?? true,
      live_enabled: editing.live_enabled ?? false,
      live_price_cents: editing.live_price_cents ?? 0,
      live_currency: editing.live_currency ?? (editing.currency ?? "USD"),
      live_seats_total: editing.live_seats_total ?? null,
      live_starts_at: editing.live_starts_at || null,
      live_schedule_notes_en: editing.live_schedule_notes_en ?? null,
      live_schedule_notes_ar: editing.live_schedule_notes_ar ?? null,
    };
    const { error } = editing.id
      ? await supabase.from("courses").update(payload).eq("id", editing.id)
      : await supabase.from("courses").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحفظ" : "Saved");
    setEditing(null);
    refresh();
  };

  const remove = async (id: string) => {
    if (!confirm(isAr ? "حذف هذا الكورس؟ سيتم حذف التسجيلات والمراجعات المرتبطة." : "Delete this course? Enrollments and reviews will be removed.")) return;
    const { error } = await supabase.from("courses").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحذف" : "Deleted");
    refresh();
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button onClick={() => setEditing({ status: "draft", level: "all_levels", currency: "USD", language: "ar", price_cents: 0, position: courses.length })}>
          <Plus className="h-4 w-4 me-1" /> {isAr ? "إضافة كورس" : "Add course"}
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {courses.map((c) => {
          const cat = categories.find((x) => x.id === c.category_id);
          const tutor = tutors.find((x) => x.id === c.tutor_id);
          return (
            <Card key={c.id}>
              {c.cover_image_url && <img src={c.cover_image_url} alt="" className="w-full h-32 object-cover rounded-t-lg" />}
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold leading-tight">{isAr ? c.title_ar : c.title_en}</h3>
                  <Badge variant={c.status === "published" ? "default" : "outline"}>{c.status}</Badge>
                </div>
                <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
                  {cat && <span>{isAr ? cat.name_ar : cat.name_en}</span>}
                  {tutor && <span>👤 {tutor.full_name}</span>}
                  <span>⭐ {c.average_rating} ({c.enrollment_count})</span>
                </div>
                <div className="text-sm font-bold">${(c.price_cents / 100).toFixed(2)}</div>
                <div className="flex justify-end gap-1 pt-2">
                  <Button size="sm" variant="outline" onClick={() => setLessonsForCourse(c)}>
                    <PlayCircle className="h-4 w-4 me-1" /> {isAr ? "الدروس" : "Lessons"} ({c.total_lessons})
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => setEditing(c)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => remove(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? (isAr ? "تعديل كورس" : "Edit course") : (isAr ? "كورس جديد" : "New course")}</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label={isAr ? "العنوان (EN)" : "Title (EN)"} required><Input value={editing.title_en ?? ""} onChange={(e) => setEditing({ ...editing, title_en: e.target.value })} /></Field>
                <Field label={isAr ? "العنوان (AR)" : "Title (AR)"} required><Input value={editing.title_ar ?? ""} onChange={(e) => setEditing({ ...editing, title_ar: e.target.value })} /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label={isAr ? "التخصص" : "Category"}>
                  <Select value={editing.category_id ?? ""} onValueChange={(v) => setEditing({ ...editing, category_id: v || null })}>
                    <SelectTrigger><SelectValue placeholder={isAr ? "اختر..." : "Select..."} /></SelectTrigger>
                    <SelectContent>{categories.map((c) => <SelectItem key={c.id} value={c.id}>{isAr ? c.name_ar : c.name_en}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label={isAr ? "المدرس" : "Tutor"}>
                  <Select value={editing.tutor_id ?? ""} onValueChange={(v) => setEditing({ ...editing, tutor_id: v || null })}>
                    <SelectTrigger><SelectValue placeholder={isAr ? "اختر..." : "Select..."} /></SelectTrigger>
                    <SelectContent>{tutors.map((t) => <SelectItem key={t.id} value={t.id}>{t.full_name}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
              <Field label={isAr ? "وصف قصير (AR)" : "Short description (AR)"}><Textarea rows={2} value={editing.short_description_ar ?? ""} onChange={(e) => setEditing({ ...editing, short_description_ar: e.target.value })} /></Field>
              <Field label={isAr ? "وصف قصير (EN)" : "Short description (EN)"}><Textarea rows={2} value={editing.short_description_en ?? ""} onChange={(e) => setEditing({ ...editing, short_description_en: e.target.value })} /></Field>
              <Field label={isAr ? "الوصف الكامل (AR)" : "Full description (AR)"}><Textarea rows={3} value={editing.description_ar ?? ""} onChange={(e) => setEditing({ ...editing, description_ar: e.target.value })} /></Field>
              <Field label={isAr ? "الوصف الكامل (EN)" : "Full description (EN)"}><Textarea rows={3} value={editing.description_en ?? ""} onChange={(e) => setEditing({ ...editing, description_en: e.target.value })} /></Field>
              <Field label={isAr ? "صورة الغلاف (URL)" : "Cover image URL"}><Input value={editing.cover_image_url ?? ""} onChange={(e) => setEditing({ ...editing, cover_image_url: e.target.value })} /></Field>
              <Field label={isAr ? "فيديو تعريفي (URL)" : "Trailer video URL"}><Input value={editing.trailer_video_url ?? ""} onChange={(e) => setEditing({ ...editing, trailer_video_url: e.target.value })} /></Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label={isAr ? "السعر (سنت)" : "Price (cents)"}><Input type="number" value={editing.price_cents ?? 0} onChange={(e) => setEditing({ ...editing, price_cents: Number(e.target.value) })} /></Field>
                <Field label={isAr ? "العملة" : "Currency"}><Input value={editing.currency ?? "USD"} onChange={(e) => setEditing({ ...editing, currency: e.target.value })} /></Field>
                <Field label={isAr ? "المدة (ساعات)" : "Duration (hrs)"}><Input type="number" step="0.5" value={editing.duration_hours ?? ""} onChange={(e) => setEditing({ ...editing, duration_hours: e.target.value ? Number(e.target.value) : null })} /></Field>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field label={isAr ? "عدد الدروس" : "Lessons"}><Input type="number" value={editing.total_lessons ?? 0} onChange={(e) => setEditing({ ...editing, total_lessons: Number(e.target.value) })} /></Field>
                <Field label={isAr ? "المستوى" : "Level"}>
                  <Select value={editing.level ?? "all_levels"} onValueChange={(v) => setEditing({ ...editing, level: v as Course["level"] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{LEVELS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label={isAr ? "الحالة" : "Status"}>
                  <Select value={editing.status ?? "draft"} onValueChange={(v) => setEditing({ ...editing, status: v as Course["status"] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Facebook"><Input value={editing.facebook_url ?? ""} onChange={(e) => setEditing({ ...editing, facebook_url: e.target.value })} /></Field>
                <Field label="Instagram"><Input value={editing.instagram_url ?? ""} onChange={(e) => setEditing({ ...editing, instagram_url: e.target.value })} /></Field>
                <Field label="YouTube"><Input value={editing.youtube_url ?? ""} onChange={(e) => setEditing({ ...editing, youtube_url: e.target.value })} /></Field>
                <Field label={isAr ? "جروب واتساب" : "WhatsApp group"}><Input value={editing.whatsapp_group_url ?? ""} onChange={(e) => setEditing({ ...editing, whatsapp_group_url: e.target.value })} /></Field>
              </div>
              <Field label={isAr ? "رابط تسجيل خارجي" : "External enroll URL"}><Input value={editing.external_enroll_url ?? ""} onChange={(e) => setEditing({ ...editing, external_enroll_url: e.target.value })} /></Field>
              <div className="flex items-center justify-between"><Label>{isAr ? "كورس مميز" : "Featured"}</Label><Switch checked={editing.is_featured ?? false} onCheckedChange={(v) => setEditing({ ...editing, is_featured: v })} /></div>

              <div className="border-t pt-3 mt-3 space-y-3">
                <h4 className="font-semibold text-sm">{isAr ? "🎥 خيارات الالتحاق" : "🎥 Enrollment modes"}</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center justify-between rounded-lg border border-border p-3">
                    <Label className="text-sm">{isAr ? "ريكورديد (مسجّل)" : "Recorded"}</Label>
                    <Switch checked={editing.recorded_enabled ?? true} onCheckedChange={(v) => setEditing({ ...editing, recorded_enabled: v })} />
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-border p-3">
                    <Label className="text-sm">{isAr ? "أونلاين مباشر (Live)" : "Live online"}</Label>
                    <Switch checked={editing.live_enabled ?? false} onCheckedChange={(v) => setEditing({ ...editing, live_enabled: v })} />
                  </div>
                </div>
                {editing.live_enabled && (
                  <div className="space-y-3 rounded-lg border border-border p-3 bg-muted/30">
                    <div className="grid grid-cols-3 gap-3">
                      <Field label={isAr ? "سعر الـ Live (سنت)" : "Live price (cents)"}>
                        <Input type="number" value={editing.live_price_cents ?? 0} onChange={(e) => setEditing({ ...editing, live_price_cents: Number(e.target.value) })} />
                      </Field>
                      <Field label={isAr ? "عملة الـ Live" : "Live currency"}>
                        <Input value={editing.live_currency ?? (editing.currency ?? "USD")} onChange={(e) => setEditing({ ...editing, live_currency: e.target.value })} />
                      </Field>
                      <Field label={isAr ? "عدد المقاعد" : "Total seats"}>
                        <Input type="number" min={1} value={editing.live_seats_total ?? ""} onChange={(e) => setEditing({ ...editing, live_seats_total: e.target.value ? Number(e.target.value) : null })} />
                      </Field>
                    </div>
                    <Field label={isAr ? "تاريخ بداية الـ Live (اختياري)" : "Live start date (optional)"}>
                      <Input type="datetime-local" value={editing.live_starts_at ? new Date(editing.live_starts_at).toISOString().slice(0,16) : ""} onChange={(e) => setEditing({ ...editing, live_starts_at: e.target.value ? new Date(e.target.value).toISOString() : null })} />
                    </Field>
                    <Field label={isAr ? "ملاحظات للجدول (AR)" : "Schedule notes (AR)"}>
                      <Textarea rows={2} value={editing.live_schedule_notes_ar ?? ""} onChange={(e) => setEditing({ ...editing, live_schedule_notes_ar: e.target.value })} />
                    </Field>
                    <Field label={isAr ? "ملاحظات للجدول (EN)" : "Schedule notes (EN)"}>
                      <Textarea rows={2} value={editing.live_schedule_notes_en ?? ""} onChange={(e) => setEditing({ ...editing, live_schedule_notes_en: e.target.value })} />
                    </Field>
                    {editing.id && (
                      <p className="text-xs text-muted-foreground">
                        {isAr ? "المقاعد المحجوزة حالياً" : "Currently booked seats"}: <span className="font-bold">{editing.live_seats_taken ?? 0}</span>
                        {editing.live_seats_total ? ` / ${editing.live_seats_total}` : ""}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="border-t pt-3 mt-3 space-y-3">
                <h4 className="font-semibold text-sm">{isAr ? "🤝 إعدادات الشراكة" : "🤝 Partnership settings"}</h4>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={isAr ? "نوع الكورس" : "Course type"}>
                    <Select value={editing.partnership_type ?? "normal"} onValueChange={(v) => setEditing({ ...editing, partnership_type: v as any })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">{isAr ? "عادي (كل الأرباح للمنصة)" : "Normal"}</SelectItem>
                        <SelectItem value="partner">{isAr ? "شراكة (تقاسم أرباح)" : "Partner (revenue share)"}</SelectItem>
                        <SelectItem value="private">{isAr ? "خاص" : "Private"}</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  {editing.partnership_type === "partner" && (
                    <Field label={isAr ? "المدرب الشريك" : "Partner instructor"}>
                      <Select value={editing.instructor_id ?? ""} onValueChange={(v) => setEditing({ ...editing, instructor_id: v || null })}>
                        <SelectTrigger><SelectValue placeholder={isAr ? "اختر..." : "Select..."} /></SelectTrigger>
                        <SelectContent>{instructors.map((i) => <SelectItem key={i.id} value={i.id}>{i.full_name} ({i.default_platform_share_percent}%)</SelectItem>)}</SelectContent>
                      </Select>
                    </Field>
                  )}
                </div>
                {editing.partnership_type === "partner" && (
                  <div className="grid grid-cols-2 gap-3">
                    <Field label={isAr ? "نسبة المنصة % (اختياري — تتجاوز الافتراضي)" : "Platform % (override)"}>
                      <Input type="number" min={0} max={100} step="0.01"
                        value={editing.platform_share_percent ?? ""}
                        onChange={(e) => setEditing({ ...editing, platform_share_percent: e.target.value ? Number(e.target.value) : null })} />
                    </Field>
                    <Field label={isAr ? "رسم ثابت إضافي (سنت)" : "Flat fee (cents)"}>
                      <Input type="number" min={0}
                        value={editing.platform_flat_fee_cents ?? 0}
                        onChange={(e) => setEditing({ ...editing, platform_flat_fee_cents: Number(e.target.value) })} />
                    </Field>
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter><Button onClick={save}><Save className="h-4 w-4 me-1" /> {isAr ? "حفظ" : "Save"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!lessonsForCourse} onOpenChange={(o) => !o && setLessonsForCourse(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isAr ? "إدارة دروس: " : "Manage lessons: "}
              {lessonsForCourse ? (isAr ? lessonsForCourse.title_ar : lessonsForCourse.title_en) : ""}
            </DialogTitle>
          </DialogHeader>
          {lessonsForCourse && (
            <LessonsManager courseId={lessonsForCourse.id} isAr={isAr} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ============ ENROLLMENTS ============
const EnrollmentsTab = ({ enrollments, courses, isAr, refresh }: { enrollments: Enrollment[]; courses: Course[]; isAr: boolean; refresh: () => Promise<void> }) => {
  const [editing, setEditing] = useState<Partial<Enrollment> | null>(null);

  const save = async () => {
    if (!editing?.course_id || !editing?.student_name || !editing?.student_email) {
      return toast.error(isAr ? "املأ الحقول المطلوبة" : "Fill required fields");
    }
    const payload = {
      course_id: editing.course_id, student_user_id: editing.student_user_id ?? null,
      student_name: editing.student_name, student_email: editing.student_email,
      student_phone: editing.student_phone ?? null,
      status: editing.status ?? "active",
      amount_paid_cents: editing.amount_paid_cents ?? 0, currency: editing.currency ?? "USD",
      payment_method: editing.payment_method ?? null, payment_reference: editing.payment_reference ?? null,
      payment_proof_url: editing.payment_proof_url ?? null, notes: editing.notes ?? null,
      activated_at: editing.status === "active" ? (editing.activated_at ?? new Date().toISOString()) : editing.activated_at ?? null,
    };
    const { error } = editing.id
      ? await supabase.from("course_enrollments").update(payload).eq("id", editing.id)
      : await supabase.from("course_enrollments").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحفظ" : "Saved");
    setEditing(null);
    refresh();
  };

  const remove = async (id: string) => {
    if (!confirm(isAr ? "حذف هذا التسجيل؟" : "Delete this enrollment?")) return;
    const { error } = await supabase.from("course_enrollments").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحذف" : "Deleted");
    refresh();
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button onClick={() => setEditing({ status: "active", currency: "USD", amount_paid_cents: 0 })}>
          <Plus className="h-4 w-4 me-1" /> {isAr ? "إضافة طالب" : "Add student"}
        </Button>
      </div>
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-xs">
              <tr>
                <th className="text-start p-3">{isAr ? "الطالب" : "Student"}</th>
                <th className="text-start p-3">{isAr ? "الكورس" : "Course"}</th>
                <th className="text-start p-3">{isAr ? "الحالة" : "Status"}</th>
                <th className="text-start p-3">{isAr ? "المبلغ" : "Amount"}</th>
                <th className="text-end p-3"></th>
              </tr>
            </thead>
            <tbody>
              {enrollments.map((e) => {
                const course = courses.find((c) => c.id === e.course_id);
                return (
                  <tr key={e.id} className="border-t border-border">
                    <td className="p-3">
                      <div className="font-semibold">{e.student_name}</div>
                      <div className="text-xs text-muted-foreground">{e.student_email}</div>
                    </td>
                    <td className="p-3 text-xs">{course ? (isAr ? course.title_ar : course.title_en) : "—"}</td>
                    <td className="p-3"><Badge variant="outline">{e.status}</Badge></td>
                    <td className="p-3 font-mono text-xs">${(e.amount_paid_cents / 100).toFixed(2)}</td>
                    <td className="p-3 text-end">
                      <Button size="icon" variant="ghost" onClick={() => setEditing(e)}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => remove(e.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </td>
                  </tr>
                );
              })}
              {enrollments.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">{isAr ? "لا يوجد طلبة بعد" : "No students yet"}</td></tr>}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? (isAr ? "تعديل تسجيل" : "Edit enrollment") : (isAr ? "تسجيل جديد" : "New enrollment")}</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <Field label={isAr ? "الكورس" : "Course"} required>
                <Select value={editing.course_id ?? ""} onValueChange={(v) => setEditing({ ...editing, course_id: v })}>
                  <SelectTrigger><SelectValue placeholder={isAr ? "اختر..." : "Select..."} /></SelectTrigger>
                  <SelectContent>{courses.map((c) => <SelectItem key={c.id} value={c.id}>{isAr ? c.title_ar : c.title_en}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label={isAr ? "اسم الطالب" : "Student name"} required><Input value={editing.student_name ?? ""} onChange={(e) => setEditing({ ...editing, student_name: e.target.value })} /></Field>
              <Field label="Email" required><Input type="email" value={editing.student_email ?? ""} onChange={(e) => setEditing({ ...editing, student_email: e.target.value })} /></Field>
              <Field label={isAr ? "الهاتف" : "Phone"}><Input value={editing.student_phone ?? ""} onChange={(e) => setEditing({ ...editing, student_phone: e.target.value })} /></Field>
              <Field label={isAr ? "الحالة" : "Status"}>
                <Select value={editing.status ?? "active"} onValueChange={(v) => setEditing({ ...editing, status: v as Enrollment["status"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ENROLL_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={isAr ? "المبلغ (سنت)" : "Amount (cents)"}><Input type="number" value={editing.amount_paid_cents ?? 0} onChange={(e) => setEditing({ ...editing, amount_paid_cents: Number(e.target.value) })} /></Field>
                <Field label={isAr ? "العملة" : "Currency"}><Input value={editing.currency ?? "USD"} onChange={(e) => setEditing({ ...editing, currency: e.target.value })} /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label={isAr ? "وسيلة الدفع" : "Payment method"}><Input value={editing.payment_method ?? ""} onChange={(e) => setEditing({ ...editing, payment_method: e.target.value })} /></Field>
                <Field label={isAr ? "مرجع الدفع" : "Payment reference"}><Input value={editing.payment_reference ?? ""} onChange={(e) => setEditing({ ...editing, payment_reference: e.target.value })} /></Field>
              </div>
              <Field label={isAr ? "إثبات دفع (URL)" : "Payment proof URL"}><Input value={editing.payment_proof_url ?? ""} onChange={(e) => setEditing({ ...editing, payment_proof_url: e.target.value })} /></Field>
              <Field label={isAr ? "ملاحظات" : "Notes"}><Textarea rows={2} value={editing.notes ?? ""} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} /></Field>
            </div>
          )}
          <DialogFooter><Button onClick={save}><Save className="h-4 w-4 me-1" /> {isAr ? "حفظ" : "Save"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ============ REVIEWS ============
const ReviewsTab = ({ reviews, courses, isAr, refresh }: { reviews: Review[]; courses: Course[]; isAr: boolean; refresh: () => Promise<void> }) => {
  const [editing, setEditing] = useState<Partial<Review> | null>(null);

  const save = async () => {
    if (!editing?.course_id || !editing?.student_name || !editing?.rating) {
      return toast.error(isAr ? "املأ الحقول المطلوبة" : "Fill required fields");
    }
    const payload = {
      course_id: editing.course_id, student_user_id: editing.student_user_id ?? null,
      student_name: editing.student_name, student_email: editing.student_email ?? null,
      student_avatar_url: editing.student_avatar_url ?? null,
      rating: editing.rating, comment: editing.comment ?? null,
      source: editing.source ?? "platform", source_url: editing.source_url ?? null,
      status: editing.status ?? "approved", is_featured: editing.is_featured ?? false,
      reviewed_at: new Date().toISOString(),
    };
    const { error } = editing.id
      ? await supabase.from("course_reviews").update(payload).eq("id", editing.id)
      : await supabase.from("course_reviews").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحفظ" : "Saved");
    setEditing(null);
    refresh();
  };

  const setStatus = async (id: string, status: Review["status"]) => {
    const { error } = await supabase.from("course_reviews").update({ status, reviewed_at: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم التحديث" : "Updated");
    refresh();
  };

  const remove = async (id: string) => {
    if (!confirm(isAr ? "حذف هذه المراجعة؟" : "Delete this review?")) return;
    const { error } = await supabase.from("course_reviews").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحذف" : "Deleted");
    refresh();
  };

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button onClick={() => setEditing({ rating: 5, status: "approved", source: "platform" })}>
          <Plus className="h-4 w-4 me-1" /> {isAr ? "إضافة مراجعة" : "Add review"}
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {reviews.map((r) => {
          const course = courses.find((c) => c.id === r.course_id);
          return (
            <Card key={r.id}>
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold">{r.student_name}</div>
                    <div className="text-xs text-muted-foreground">{course ? (isAr ? course.title_ar : course.title_en) : "—"}</div>
                  </div>
                  <Badge variant={r.status === "approved" ? "default" : r.status === "rejected" ? "destructive" : "outline"}>{r.status}</Badge>
                </div>
                <div className="flex items-center gap-1">
                  {[1,2,3,4,5].map((i) => <Star key={i} className={`h-4 w-4 ${i <= r.rating ? "fill-amber-400 text-amber-400" : "text-muted"}`} />)}
                  <span className="text-xs text-muted-foreground ms-2">{r.source}</span>
                </div>
                {r.comment && <p className="text-sm text-foreground/80">{r.comment}</p>}
                {r.source_url && <a href={r.source_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary underline truncate block">{r.source_url}</a>}
                <div className="flex justify-end gap-1 pt-1">
                  {r.status !== "approved" && <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "approved")}><CheckCircle2 className="h-4 w-4 me-1" />{isAr ? "اعتماد" : "Approve"}</Button>}
                  {r.status !== "rejected" && <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "rejected")}><XCircle className="h-4 w-4 me-1" />{isAr ? "رفض" : "Reject"}</Button>}
                  <Button size="icon" variant="ghost" onClick={() => setEditing(r)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" onClick={() => remove(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {reviews.length === 0 && <div className="col-span-full text-center text-muted-foreground py-8">{isAr ? "لا توجد مراجعات" : "No reviews"}</div>}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? (isAr ? "تعديل مراجعة" : "Edit review") : (isAr ? "مراجعة جديدة" : "New review")}</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <Field label={isAr ? "الكورس" : "Course"} required>
                <Select value={editing.course_id ?? ""} onValueChange={(v) => setEditing({ ...editing, course_id: v })}>
                  <SelectTrigger><SelectValue placeholder={isAr ? "اختر..." : "Select..."} /></SelectTrigger>
                  <SelectContent>{courses.map((c) => <SelectItem key={c.id} value={c.id}>{isAr ? c.title_ar : c.title_en}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label={isAr ? "اسم الطالب" : "Student name"} required><Input value={editing.student_name ?? ""} onChange={(e) => setEditing({ ...editing, student_name: e.target.value })} /></Field>
              <Field label="Email"><Input type="email" value={editing.student_email ?? ""} onChange={(e) => setEditing({ ...editing, student_email: e.target.value })} /></Field>
              <Field label={isAr ? "صورة الطالب (URL)" : "Student avatar URL"}><Input value={editing.student_avatar_url ?? ""} onChange={(e) => setEditing({ ...editing, student_avatar_url: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={isAr ? "التقييم (1-5)" : "Rating (1-5)"} required><Input type="number" min={1} max={5} value={editing.rating ?? 5} onChange={(e) => setEditing({ ...editing, rating: Number(e.target.value) })} /></Field>
                <Field label={isAr ? "المصدر" : "Source"}>
                  <Select value={editing.source ?? "platform"} onValueChange={(v) => setEditing({ ...editing, source: v as Review["source"] })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{REVIEW_SOURCES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
              <Field label={isAr ? "رابط المصدر" : "Source URL"}><Input value={editing.source_url ?? ""} onChange={(e) => setEditing({ ...editing, source_url: e.target.value })} /></Field>
              <Field label={isAr ? "التعليق" : "Comment"}><Textarea rows={3} value={editing.comment ?? ""} onChange={(e) => setEditing({ ...editing, comment: e.target.value })} /></Field>
              <Field label={isAr ? "الحالة" : "Status"}>
                <Select value={editing.status ?? "approved"} onValueChange={(v) => setEditing({ ...editing, status: v as Review["status"] })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">pending</SelectItem>
                    <SelectItem value="approved">approved</SelectItem>
                    <SelectItem value="rejected">rejected</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <div className="flex items-center justify-between"><Label>{isAr ? "مميزة" : "Featured"}</Label><Switch checked={editing.is_featured ?? false} onCheckedChange={(v) => setEditing({ ...editing, is_featured: v })} /></div>
            </div>
          )}
          <DialogFooter><Button onClick={save}><Save className="h-4 w-4 me-1" /> {isAr ? "حفظ" : "Save"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Field = ({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <Label className="text-xs">{label}{required && <span className="text-destructive ms-1">*</span>}</Label>
    {children}
  </div>
);

export default AdminCourses;
