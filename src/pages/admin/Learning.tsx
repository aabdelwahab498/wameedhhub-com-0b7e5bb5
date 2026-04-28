import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { useUserRole } from "@/hooks/use-user-role";
import { toast } from "sonner";
import { GraduationCap, Plus, ExternalLink, Trash2, BookOpen, Video, FileText, Mic, Briefcase, Palette, Code, TrendingUp, Sparkles, X, Pencil } from "lucide-react";

type LinkEntry = { label: string; url: string };

type Recommendation = {
  id: string;
  user_id: string;
  author_name: string | null;
  title: string;
  description: string | null;
  url: string | null;
  urls: LinkEntry[] | null;
  cover_image_url: string | null;
  category: string;
  resource_type: string;
  created_at: string;
};

const CATEGORIES = ["all", "design", "development", "marketing", "business", "soft_skills", "other"] as const;
const TYPES = ["course", "video", "article", "book", "podcast", "other"] as const;

const catIcon = (c: string) => {
  switch (c) {
    case "design": return Palette;
    case "development": return Code;
    case "marketing": return TrendingUp;
    case "business": return Briefcase;
    case "soft_skills": return Sparkles;
    default: return GraduationCap;
  }
};

const typeIcon = (t: string) => {
  switch (t) {
    case "course": return GraduationCap;
    case "video": return Video;
    case "article": return FileText;
    case "book": return BookOpen;
    case "podcast": return Mic;
    default: return FileText;
  }
};

export default function Learning() {
  const { lang } = useI18n();
  const { isAdmin } = useUserRole();
  const isAr = lang === "ar";
  const [items, setItems] = useState<Recommendation[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  // form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [linkEntries, setLinkEntries] = useState<LinkEntry[]>([{ label: "", url: "" }]);
  const [category, setCategory] = useState("other");
  const [resourceType, setResourceType] = useState("other");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [existingCoverUrl, setExistingCoverUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const t = (ar: string, en: string) => (isAr ? ar : en);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("learning_recommendations")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    else setItems((data ?? []) as unknown as Recommendation[]);
    setLoading(false);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle(""); setDescription(""); setLinkEntries([{ label: "", url: "" }]); setCoverFile(null);
    setCategory("other"); setResourceType("other"); setExistingCoverUrl(null);
  };

  const startEdit = (item: Recommendation) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description ?? "");
    const links: LinkEntry[] =
      Array.isArray(item.urls) && item.urls.length > 0
        ? (item.urls as LinkEntry[])
        : item.url
        ? [{ label: "", url: item.url }]
        : [{ label: "", url: "" }];
    setLinkEntries(links.length ? links : [{ label: "", url: "" }]);
    setCategory(item.category);
    setResourceType(item.resource_type);
    setCoverFile(null);
    setExistingCoverUrl(item.cover_image_url);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return toast.error(t("سجّل الدخول أولاً", "Sign in first"));
    if (!title.trim()) return toast.error(t("العنوان مطلوب", "Title is required"));
    setSubmitting(true);

    let cover_image_url: string | null = existingCoverUrl;
    if (coverFile) {
      const ext = coverFile.name.split(".").pop();
      const path = `${userId}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("learning-covers").upload(path, coverFile);
      if (upErr) {
        toast.error(upErr.message);
        setSubmitting(false);
        return;
      }
      const { data: pub } = supabase.storage.from("learning-covers").getPublicUrl(path);
      cover_image_url = pub.publicUrl;
    }

    const cleanUrls = linkEntries
      .map((l) => ({ label: (l.label || "").trim(), url: (l.url || "").trim() }))
      .filter((l) => l.url);

    let error;
    if (editingId) {
      const res = await supabase.from("learning_recommendations").update({
        title: title.trim(),
        description: description.trim() || null,
        url: cleanUrls[0]?.url || null,
        urls: cleanUrls as never,
        cover_image_url,
        category: category as Recommendation["category"],
        resource_type: resourceType as Recommendation["resource_type"],
      } as never).eq("id", editingId);
      error = res.error;
    } else {
      const { data: profile } = await supabase.auth.getUser();
      const author_name =
        profile.user?.user_metadata?.full_name ||
        profile.user?.user_metadata?.name ||
        profile.user?.email ||
        null;
      const res = await supabase.from("learning_recommendations").insert({
        user_id: userId,
        author_name,
        title: title.trim(),
        description: description.trim() || null,
        url: cleanUrls[0]?.url || null,
        urls: cleanUrls as never,
        cover_image_url,
        category: category as Recommendation["category"],
        resource_type: resourceType as Recommendation["resource_type"],
      } as never);
      error = res.error;
    }

    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success(editingId ? t("تم التحديث", "Updated!") : t("تمت الإضافة", "Added!"));
    resetForm();
    setOpen(false);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("حذف التوصية؟", "Delete this recommendation?"))) return;
    const { error } = await supabase.from("learning_recommendations").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(t("تم الحذف", "Deleted"));
    load();
  };

  const filtered = filter === "all" ? items : items.filter((i) => i.category === filter);

  const catLabel = (c: string) => {
    const map: Record<string, [string, string]> = {
      all: ["الكل", "All"],
      design: ["تصميم", "Design"],
      development: ["برمجة", "Development"],
      marketing: ["تسويق", "Marketing"],
      business: ["أعمال", "Business"],
      soft_skills: ["مهارات شخصية", "Soft skills"],
      other: ["أخرى", "Other"],
    };
    return isAr ? map[c]?.[0] : map[c]?.[1];
  };

  const typeLabel = (tp: string) => {
    const map: Record<string, [string, string]> = {
      course: ["كورس", "Course"],
      video: ["فيديو", "Video"],
      article: ["مقال", "Article"],
      book: ["كتاب", "Book"],
      podcast: ["بودكاست", "Podcast"],
      other: ["أخرى", "Other"],
    };
    return isAr ? map[tp]?.[0] : map[tp]?.[1];
  };

  return (
    <AdminLayout
      title={t("بماذا أنصح نفسي وإياكم بمذاكرته", "What I recommend us all to study")}
      description={t(
        "توصيات من الفريق لتطوير مهاراتنا — كورسات، كتب، مقالات وفيديوهات",
        "Curated recommendations from the team to grow our skills — courses, books, articles & videos"
      )}
      actions={
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild>
            <Button onClick={() => resetForm()}>
              <Plus className="h-4 w-4" />
              {t("أضف توصية", "Add recommendation")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingId ? t("تعديل التوصية", "Edit recommendation") : t("توصية جديدة", "New recommendation")}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <Label>{t("العنوان", "Title")} *</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
              <div>
                <Label>{t("الوصف", "Description")}</Label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>{t("الروابط", "Links")}</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setLinkEntries((prev) => [...prev, { label: "", url: "" }])}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t("إضافة رابط", "Add link")}
                  </Button>
                </div>
                {linkEntries.map((entry, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <Input
                      placeholder={t("اسم الرابط (اختياري)", "Label (optional)")}
                      value={entry.label}
                      onChange={(e) =>
                        setLinkEntries((prev) => prev.map((l, i) => (i === idx ? { ...l, label: e.target.value } : l)))
                      }
                      className="w-1/3"
                    />
                    <Input
                      type="url"
                      placeholder="https://..."
                      value={entry.url}
                      onChange={(e) =>
                        setLinkEntries((prev) => prev.map((l, i) => (i === idx ? { ...l, url: e.target.value } : l)))
                      }
                      className="flex-1"
                    />
                    {linkEntries.length > 1 && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setLinkEntries((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{t("التصنيف", "Category")}</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.filter((c) => c !== "all").map((c) => (
                        <SelectItem key={c} value={c}>{catLabel(c)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>{t("النوع", "Type")}</Label>
                  <Select value={resourceType} onValueChange={setResourceType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TYPES.map((tp) => (
                        <SelectItem key={tp} value={tp}>{typeLabel(tp)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>{t("صورة غلاف (اختياري)", "Cover image (optional)")}</Label>
                {existingCoverUrl && !coverFile && (
                  <div className="mb-2 flex items-center gap-2">
                    <img src={existingCoverUrl} alt="cover" className="h-14 w-20 rounded object-cover border" />
                    <Button type="button" size="sm" variant="ghost" onClick={() => setExistingCoverUrl(null)}>
                      {t("إزالة", "Remove")}
                    </Button>
                  </div>
                )}
                <Input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} />
              </div>
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? t("جارٍ الحفظ...", "Saving...") : editingId ? t("تحديث", "Update") : t("حفظ", "Save")}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      }
    >
      {/* Filter chips */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`px-3 py-1.5 rounded-full text-sm transition ${
              filter === c
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {catLabel(c)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">{t("جارٍ التحميل...", "Loading...")}</div>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center text-muted-foreground">
          <GraduationCap className="h-12 w-12 mx-auto mb-3 opacity-40" />
          <p>{t("لا توجد توصيات بعد. كن أول من يضيف!", "No recommendations yet. Be the first!")}</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const CIcon = catIcon(item.category);
            const TIcon = typeIcon(item.resource_type);
            const isOwner = item.user_id === userId;
            return (
              <Card key={item.id} className="overflow-hidden flex flex-col hover:shadow-elevate transition">
                {item.cover_image_url ? (
                  <div className="aspect-video bg-muted overflow-hidden">
                    <img src={item.cover_image_url} alt={item.title} loading="lazy" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="aspect-video bg-gradient-to-br from-primary/20 to-accent/30 grid place-items-center">
                    <CIcon className="h-12 w-12 text-primary/40" />
                  </div>
                )}
                <div className="p-4 flex flex-col flex-1 gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="secondary" className="gap-1"><CIcon className="h-3 w-3" />{catLabel(item.category)}</Badge>
                    <Badge variant="outline" className="gap-1"><TIcon className="h-3 w-3" />{typeLabel(item.resource_type)}</Badge>
                  </div>
                  <h3 className="font-bold text-base leading-tight">{item.title}</h3>
                  {item.description && (
                    <p className="text-sm text-muted-foreground line-clamp-3">{item.description}</p>
                  )}
                  {(() => {
                    const allLinks: LinkEntry[] =
                      Array.isArray(item.urls) && item.urls.length > 0
                        ? (item.urls as LinkEntry[])
                        : item.url
                        ? [{ label: "", url: item.url }]
                        : [];
                    if (allLinks.length === 0) return null;
                    return (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {allLinks.map((l, i) => (
                          <a
                            key={i}
                            href={l.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => {
                              // Force open in top-level window to avoid iframe X-Frame-Options blocks (YouTube, Google, etc.)
                              e.preventDefault();
                              window.open(l.url, "_blank", "noopener,noreferrer");
                            }}
                            className="text-xs text-primary hover:underline inline-flex items-center gap-1 bg-primary/5 px-2 py-1 rounded-md"
                          >
                            {l.label?.trim() || t("افتح", "Open")} <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    );
                  })()}
                  <div className="text-xs text-muted-foreground mt-auto pt-2 border-t border-border flex items-center justify-between">
                    <span>{item.author_name || t("عضو الفريق", "Team member")}</span>
                    <div className="flex items-center gap-2">
                      {(isOwner || isAdmin) && (
                        <button onClick={() => startEdit(item)} className="text-muted-foreground hover:text-primary transition" aria-label="Edit">
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {(isOwner || isAdmin) && (
                        <button onClick={() => handleDelete(item.id)} className="text-destructive hover:opacity-70" aria-label="Delete">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
