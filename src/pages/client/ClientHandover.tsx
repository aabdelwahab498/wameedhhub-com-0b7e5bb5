import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { AppShell } from "@/components/app/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  CheckCircle2,
  Circle,
  Link2,
  Download,
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  PartyPopper,
  ShieldCheck,
  LifeBuoy,
  AlertTriangle,
  PlayCircle,
  ExternalLink,
  Sparkles,
  ArrowLeft,
  ClipboardList,
} from "lucide-react";

interface Handover {
  id: string;
  project_id: string;
  welcome_title: string;
  welcome_message: string | null;
  version: string | null;
  delivered_by_name: string | null;
  delivered_at: string;
}
interface HLink { id: string; kind: string; label: string; url: string; description: string | null; position: number; }
interface HFile { id: string; label: string; file_url: string; description: string | null; mime_type: string | null; position: number; }
interface HCred { id: string; label: string; username: string | null; url: string | null; notes: string | null; position: number; }
interface HStep { id: string; position: number; title: string; description: string | null; video_url: string | null; link_url: string | null; }

type ProjectKind = "website" | "web_app" | "mobile_app" | "other";

const DEFAULT_STEPS: Record<ProjectKind, { title_ar: string; title_en: string; desc_ar: string; desc_en: string }[]> = {
  website: [
    { title_ar: "افتح موقعك (الرابط المباشر)", title_en: "Open your website (Live URL)", desc_ar: "تأكد إن الموقع شغّال بشكل سليم.", desc_en: "Make sure your site loads correctly." },
    { title_ar: "ادخل على لوحة الإدارة", title_en: "Login to admin panel", desc_ar: "استخدم البيانات المخزّنة في تبويب الاعتمادات.", desc_en: "Use the credentials in the Credentials tab." },
    { title_ar: "غيّر كلمة المرور", title_en: "Change your password", desc_ar: "خطوة أمان مهمة بعد أول دخول.", desc_en: "Important security step on first login." },
    { title_ar: "حدّث بيانات نشاطك", title_en: "Update your business info", desc_ar: "اللوجو، البيانات، طرق التواصل.", desc_en: "Logo, info, contact details." },
    { title_ar: "أضف أول محتوى/منتج", title_en: "Add your first content/product", desc_ar: "ابدأ بتجربة لوحة التحكم بإضافة عنصر.", desc_en: "Try the panel by adding an item." },
  ],
  web_app: [
    { title_ar: "ادخل المنصّة", title_en: "Access the platform", desc_ar: "افتح الرابط المباشر من تبويب الروابط.", desc_en: "Open the live URL from the Access tab." },
    { title_ar: "سجّل الدخول بالبيانات المرفقة", title_en: "Login with provided credentials", desc_ar: "البيانات في تبويب الاعتمادات (محميّة).", desc_en: "Find them in the secure Credentials tab." },
    { title_ar: "تصفّح لوحة التحكم", title_en: "Review your dashboard", desc_ar: "تأكد من ظهور البيانات الأساسية.", desc_en: "Make sure the key sections load." },
    { title_ar: "جرّب الخصائص الأساسية", title_en: "Test main features", desc_ar: "إنشاء/تعديل/حذف لتأكيد التشغيل.", desc_en: "Create / edit / delete to validate." },
    { title_ar: "اقرأ التوثيق إن لزم", title_en: "Read documentation if needed", desc_ar: "متاح في تبويب التوثيق.", desc_en: "Available in the Documentation tab." },
  ],
  mobile_app: [
    { title_ar: "حمّل التطبيق", title_en: "Download the app (APK / IPA)", desc_ar: "ستجد الملف في تبويب الملفات.", desc_en: "Find the file in the Files tab." },
    { title_ar: "ثبّته على جهازك", title_en: "Install on your device", desc_ar: "اتبع التعليمات بحسب نظامك.", desc_en: "Follow your OS install steps." },
    { title_ar: "ادخل بحساب التجربة", title_en: "Login with test account", desc_ar: "اطلع على البيانات في تبويب الاعتمادات.", desc_en: "See the Credentials tab." },
    { title_ar: "اختبر الإشعارات", title_en: "Test notifications", desc_ar: "تأكد من وصولها بشكل صحيح.", desc_en: "Make sure pushes are received." },
    { title_ar: "انشر للمتجر إن أحببت", title_en: "Publish to store (optional)", desc_ar: "تواصل معنا لو احتجت مساعدة.", desc_en: "Contact us if you need help." },
  ],
  other: [
    { title_ar: "افتح الروابط الأساسية", title_en: "Open the main links", desc_ar: "كل الروابط في تبويب الوصول.", desc_en: "All links live in the Access tab." },
    { title_ar: "راجع الملفات المرفقة", title_en: "Review attached files", desc_ar: "تبويب الملفات يحتوي كل التسليمات.", desc_en: "The Files tab has every deliverable." },
    { title_ar: "استخدم الاعتمادات بأمان", title_en: "Use credentials safely", desc_ar: "اضغط «إظهار» لكشف البيانات الحسّاسة.", desc_en: "Click Reveal to view secrets." },
  ],
};

export default function ClientHandover() {
  const { projectId } = useParams<{ projectId: string }>();
  const { lang } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [handover, setHandover] = useState<Handover | null>(null);
  const [projectTitle, setProjectTitle] = useState("");
  const [projectKind, setProjectKind] = useState<ProjectKind>("website");
  const [links, setLinks] = useState<HLink[]>([]);
  const [files, setFiles] = useState<HFile[]>([]);
  const [creds, setCreds] = useState<HCred[]>([]);
  const [steps, setSteps] = useState<HStep[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [revealing, setRevealing] = useState<string | null>(null);
  const [supportDialog, setSupportDialog] = useState<{ open: boolean; kind: "support" | "problem" | "training" }>({ open: false, kind: "support" });

  const load = async () => {
    if (!projectId) return;
    const { data: sess } = await supabase.auth.getSession();
    if (!sess.session) {
      navigate(`/auth?returnTo=${encodeURIComponent(`/client/handover/${projectId}`)}`);
      return;
    }
    const { data: proj } = await supabase
      .from("projects")
      .select("id, title, project_kind")
      .eq("id", projectId)
      .maybeSingle();
    if (!proj) {
      setLoading(false);
      return;
    }
    setProjectTitle(proj.title);
    setProjectKind((proj.project_kind ?? "website") as ProjectKind);

    const { data: hov } = await supabase
      .from("project_handovers")
      .select("*")
      .eq("project_id", projectId)
      .maybeSingle();
    if (!hov) {
      setLoading(false);
      return;
    }
    setHandover(hov as Handover);

    const [linksRes, filesRes, credsRes, stepsRes, doneRes] = await Promise.all([
      supabase.from("handover_links").select("*").eq("handover_id", hov.id).order("position"),
      supabase.from("handover_files").select("*").eq("handover_id", hov.id).order("position"),
      supabase.from("handover_credentials").select("id,label,username,url,notes,position").eq("handover_id", hov.id).order("position"),
      supabase.from("handover_steps").select("*").eq("handover_id", hov.id).order("position"),
      supabase.from("handover_step_completions").select("step_id").eq("user_id", sess.session.user.id),
    ]);
    setLinks((linksRes.data as HLink[]) ?? []);
    setFiles((filesRes.data as HFile[]) ?? []);
    setCreds((credsRes.data as HCred[]) ?? []);
    let stepRows = (stepsRes.data as HStep[]) ?? [];
    // If no admin steps, synthesize from project kind
    if (stepRows.length === 0) {
      stepRows = DEFAULT_STEPS[projectKind].map((s, i) => ({
        id: `default-${i}`,
        position: i,
        title: ar ? s.title_ar : s.title_en,
        description: ar ? s.desc_ar : s.desc_en,
        video_url: null,
        link_url: null,
      }));
    }
    setSteps(stepRows);
    setCompletedIds(new Set((doneRes.data ?? []).map((r) => r.step_id)));

    // Audit view
    void supabase.rpc("log_handover_action", {
      _handover_id: hov.id,
      _action: "view_handover",
      _target_id: null,
      _target_label: proj.title,
      _metadata: {},
    });

    setLoading(false);
  };

  useEffect(() => { void load(); /* eslint-disable-next-line */ }, [projectId]);

  const completionPct = useMemo(() => {
    const real = steps.filter((s) => !s.id.startsWith("default-"));
    const total = (real.length || steps.length) || 1;
    const done = steps.filter((s) => completedIds.has(s.id)).length;
    return Math.round((done / total) * 100);
  }, [steps, completedIds]);

  const toggleStep = async (step: HStep) => {
    if (step.id.startsWith("default-")) {
      toast.info(ar ? "هذه خطوات إرشادية. اطلب من الفريق إنشاء خطوات مخصصة." : "These are guideline steps. Ask the team for custom ones.");
      return;
    }
    const { data: sess } = await supabase.auth.getSession();
    if (!sess.session || !handover) return;
    const isDone = completedIds.has(step.id);
    if (isDone) {
      await supabase.from("handover_step_completions").delete().eq("step_id", step.id).eq("user_id", sess.session.user.id);
      const next = new Set(completedIds); next.delete(step.id); setCompletedIds(next);
      void supabase.rpc("log_handover_action", { _handover_id: handover.id, _action: "uncomplete_step", _target_id: step.id, _target_label: step.title, _metadata: {} });
    } else {
      await supabase.from("handover_step_completions").insert({ step_id: step.id, user_id: sess.session.user.id });
      const next = new Set(completedIds); next.add(step.id); setCompletedIds(next);
      void supabase.rpc("log_handover_action", { _handover_id: handover.id, _action: "complete_step", _target_id: step.id, _target_label: step.title, _metadata: {} });
    }
  };

  const revealCredential = async (cred: HCred) => {
    if (revealed[cred.id]) {
      const next = { ...revealed }; delete next[cred.id]; setRevealed(next);
      return;
    }
    setRevealing(cred.id);
    const { data, error } = await supabase.rpc("reveal_handover_credential", { _credential_id: cred.id });
    setRevealing(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    setRevealed({ ...revealed, [cred.id]: (data as string) ?? "" });
  };

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success(ar ? "تم النسخ" : "Copied");
  };

  if (loading) {
    return (
      <AppShell variant="client" title={ar ? "تسليم المشروع" : "Project handover"}>
        <div className="text-center py-16 text-muted-foreground">{ar ? "جارِ التحميل..." : "Loading..."}</div>
      </AppShell>
    );
  }

  if (!handover) {
    return (
      <AppShell variant="client" title={ar ? "تسليم المشروع" : "Project handover"}>
        <div className="max-w-xl mx-auto text-center py-20 px-6 rounded-2xl border border-dashed border-border">
          <ShieldCheck className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <h2 className="font-bold text-lg mb-2">{ar ? "لا توجد حزمة تسليم متاحة بعد" : "No delivery package available yet"}</h2>
          <p className="text-sm text-muted-foreground mb-4">
            {ar ? "سيتم تجهيز التسليم بمجرد اكتمال المشروع." : "Your delivery will appear here once the project is complete."}
          </p>
          <Link to="/client"><Button variant="outline"><ArrowLeft className="h-4 w-4" />{ar ? "رجوع" : "Back"}</Button></Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell variant="client" title={ar ? "تسليم المشروع" : "Project handover"}>
      <div className="space-y-6">
        {/* Welcome */}
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8">
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-3 mb-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
                <PartyPopper className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold">{handover.welcome_title}</h1>
                <p className="text-muted-foreground text-sm mt-1">{projectTitle} • <span className="capitalize">{projectKind.replace("_"," ")}</span></p>
              </div>
            </div>
            {handover.welcome_message && (
              <p className="text-base text-foreground/80 max-w-2xl">{handover.welcome_message}</p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs">
              <Badge variant="outline" className="bg-background/50">
                <ShieldCheck className="h-3 w-3" />
                {ar ? "محمي ومشفّر" : "Secure & encrypted"}
              </Badge>
              {handover.version && <Badge variant="outline" className="bg-background/50">v{handover.version.replace(/^v/i,"")}</Badge>}
              <Badge variant="outline" className="bg-background/50">
                {ar ? "تاريخ التسليم: " : "Delivered: "}{new Date(handover.delivered_at).toLocaleDateString(ar ? "ar-EG" : undefined)}
              </Badge>
              <span className="text-muted-foreground">{ar ? "بواسطة" : "by"} <strong className="text-foreground">{handover.delivered_by_name ?? "WAMEEDH"}</strong></span>
            </div>
            <div className="mt-5 max-w-md">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-muted-foreground">{ar ? "تقدّمك في الإعداد" : "Your setup progress"}</span>
                <span className="font-bold">{completionPct}%</span>
              </div>
              <Progress value={completionPct} className="h-2" />
            </div>
          </div>
        </div>

        {/* Onboarding steps */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-4">
            <ClipboardList className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold">{ar ? "ابدأ من هنا — اتبع الخطوات" : "Start Here – Follow These Steps"}</h2>
          </div>
          <div className="space-y-3">
            {steps.map((s, idx) => {
              const done = completedIds.has(s.id);
              return (
                <div key={s.id} className={`group flex items-start gap-3 rounded-xl border p-4 transition-colors ${done ? "border-emerald-500/30 bg-emerald-500/5" : "border-border bg-background hover:border-primary/40"}`}>
                  <button onClick={() => toggleStep(s)} className="mt-0.5 shrink-0" aria-label="toggle">
                    {done ? <CheckCircle2 className="h-6 w-6 text-emerald-500" /> : <Circle className="h-6 w-6 text-muted-foreground group-hover:text-primary" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-muted-foreground">{String(idx + 1).padStart(2, "0")}</span>
                      <h3 className={`font-semibold ${done ? "line-through text-muted-foreground" : ""}`}>{s.title}</h3>
                    </div>
                    {s.description && <p className="text-sm text-muted-foreground mt-1">{s.description}</p>}
                    {(s.link_url || s.video_url) && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {s.link_url && (
                          <a href={s.link_url} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="outline"><ExternalLink className="h-3 w-3" />{ar ? "افتح" : "Open"}</Button>
                          </a>
                        )}
                        {s.video_url && (
                          <a href={s.video_url} target="_blank" rel="noopener noreferrer">
                            <Button size="sm" variant="outline"><PlayCircle className="h-3 w-3" />{ar ? "شاهد الشرح" : "Watch tutorial"}</Button>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tabs: access / files / credentials / docs */}
        <Tabs defaultValue="access" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <TabsList className="flex flex-wrap h-auto">
            <TabsTrigger value="access"><Link2 className="h-4 w-4" />{ar ? "الوصول والروابط" : "Access & Links"}</TabsTrigger>
            <TabsTrigger value="files"><Download className="h-4 w-4" />{ar ? "ملفات وتنزيلات" : "Files"}</TabsTrigger>
            <TabsTrigger value="creds"><KeyRound className="h-4 w-4" />{ar ? "الاعتمادات" : "Credentials"}</TabsTrigger>
            <TabsTrigger value="docs"><Sparkles className="h-4 w-4" />{ar ? "التوثيق والدعم" : "Docs & Help"}</TabsTrigger>
          </TabsList>

          <TabsContent value="access" className="mt-5 space-y-2">
            {links.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">{ar ? "لم تتم إضافة روابط بعد." : "No links yet."}</p>
            ) : links.map((l) => (
              <a key={l.id} href={l.url} target="_blank" rel="noopener noreferrer"
                 onClick={() => handover && supabase.rpc("log_handover_action", { _handover_id: handover.id, _action: "open_link", _target_id: l.id, _target_label: l.label, _metadata: { kind: l.kind } })}
                 className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-4 hover:border-primary/40 transition-colors">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{l.label}</div>
                  {l.description && <div className="text-xs text-muted-foreground truncate">{l.description}</div>}
                  <div className="text-xs text-primary truncate mt-0.5">{l.url}</div>
                </div>
                <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0" />
              </a>
            ))}
          </TabsContent>

          <TabsContent value="files" className="mt-5 space-y-2">
            {files.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">{ar ? "لا توجد ملفات." : "No files."}</p>
            ) : files.map((f) => (
              <a key={f.id} href={f.file_url} target="_blank" rel="noopener noreferrer"
                 onClick={() => handover && supabase.rpc("log_handover_action", { _handover_id: handover.id, _action: "download_file", _target_id: f.id, _target_label: f.label, _metadata: {} })}
                 className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-4 hover:border-primary/40 transition-colors">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{f.label}</div>
                  {f.description && <div className="text-xs text-muted-foreground truncate">{f.description}</div>}
                  {f.mime_type && <div className="text-xs text-muted-foreground mt-0.5">{f.mime_type}</div>}
                </div>
                <Download className="h-4 w-4 text-muted-foreground shrink-0" />
              </a>
            ))}
          </TabsContent>

          <TabsContent value="creds" className="mt-5 space-y-3">
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
              <div>{ar ? "لأمانك: البيانات مشفّرة في قاعدة البيانات. كل عملية إظهار يتم تسجيلها." : "For your safety: data is encrypted at rest. Every reveal is logged."}</div>
            </div>
            {creds.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">{ar ? "لا توجد اعتمادات." : "No credentials."}</p>
            ) : creds.map((c) => {
              const visible = revealed[c.id];
              return (
                <div key={c.id} className="rounded-xl border border-border bg-background p-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <div className="font-semibold">{c.label}</div>
                      {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline truncate block">{c.url}</a>}
                    </div>
                    <Button size="sm" variant={visible ? "secondary" : "default"} onClick={() => revealCredential(c)} disabled={revealing === c.id}>
                      {visible ? <><EyeOff className="h-4 w-4" />{ar ? "إخفاء" : "Hide"}</> : <><Eye className="h-4 w-4" />{revealing === c.id ? (ar ? "جارٍ..." : "...") : (ar ? "إظهار" : "Reveal")}</>}
                    </Button>
                  </div>
                  <div className="mt-3 grid sm:grid-cols-2 gap-2">
                    {c.username && (
                      <div className="rounded-lg bg-muted/40 p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase text-muted-foreground">{ar ? "المستخدم" : "Username"}</div>
                          <div className="text-sm font-mono truncate">{c.username}</div>
                        </div>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => copyText(c.username!)}><Copy className="h-3 w-3" /></Button>
                      </div>
                    )}
                    <div className="rounded-lg bg-muted/40 p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase text-muted-foreground">{ar ? "كلمة السر/المفتاح" : "Secret"}</div>
                        <div className="text-sm font-mono truncate">{visible ?? "••••••••••••"}</div>
                      </div>
                      {visible && <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => copyText(visible)}><Copy className="h-3 w-3" /></Button>}
                    </div>
                  </div>
                  {c.notes && <p className="text-xs text-muted-foreground mt-2">{c.notes}</p>}
                </div>
              );
            })}
          </TabsContent>

          <TabsContent value="docs" className="mt-5 space-y-3">
            <div className="grid sm:grid-cols-3 gap-3">
              <Button variant="outline" className="h-auto py-4 flex-col gap-1.5" onClick={() => setSupportDialog({ open: true, kind: "support" })}>
                <LifeBuoy className="h-5 w-5 text-primary" />
                <span className="font-semibold">{ar ? "طلب دعم" : "Request Support"}</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col gap-1.5" onClick={() => setSupportDialog({ open: true, kind: "problem" })}>
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <span className="font-semibold">{ar ? "بلّغ عن مشكلة" : "Report a Problem"}</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex-col gap-1.5" onClick={() => setSupportDialog({ open: true, kind: "training" })}>
                <PlayCircle className="h-5 w-5 text-primary" />
                <span className="font-semibold">{ar ? "احجز جلسة تدريب" : "Book Training"}</span>
              </Button>
            </div>
            <p className="text-xs text-muted-foreground text-center pt-2">
              {ar ? "فريقنا يردّ خلال 24 ساعة عمل." : "Our team replies within 24 business hours."}
            </p>
          </TabsContent>
        </Tabs>

        <p className="text-xs text-center text-muted-foreground">
          {ar ? "تم التسليم بكل احترافية بواسطة" : "Delivered with care by"} <strong className="text-foreground">{handover.delivered_by_name ?? "WAMEEDH"}</strong>
        </p>
      </div>

      <SupportDialog
        open={supportDialog.open}
        kind={supportDialog.kind}
        onClose={() => setSupportDialog({ ...supportDialog, open: false })}
        handoverId={handover.id}
        ar={ar}
      />
    </AppShell>
  );
}

function SupportDialog({ open, kind, onClose, handoverId, ar }: { open: boolean; kind: "support" | "problem" | "training"; onClose: () => void; handoverId: string; ar: boolean }) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setSubject("");
      setMessage("");
    }
  }, [open]);

  const submit = async () => {
    if (!subject.trim() || !message.trim()) {
      toast.error(ar ? "أدخل العنوان والرسالة" : "Enter subject and message");
      return;
    }
    setSubmitting(true);
    const { data: sess } = await supabase.auth.getSession();
    if (!sess.session) { setSubmitting(false); return; }
    const { error } = await supabase.from("handover_support_requests").insert({
      handover_id: handoverId,
      kind,
      subject: subject.trim().slice(0, 200),
      message: message.trim().slice(0, 4000),
      client_user_id: sess.session.user.id,
      client_email: sess.session.user.email!,
    });
    setSubmitting(false);
    if (error) { toast.error(error.message); return; }
    void supabase.rpc("log_handover_action", { _handover_id: handoverId, _action: "support_request", _target_id: null, _target_label: subject, _metadata: { kind } });
    toast.success(ar ? "تم إرسال طلبك ✓" : "Request sent ✓");
    onClose();
  };

  const titles: Record<typeof kind, { ar: string; en: string }> = {
    support: { ar: "طلب دعم", en: "Request Support" },
    problem: { ar: "تبليغ عن مشكلة", en: "Report a Problem" },
    training: { ar: "حجز جلسة تدريب", en: "Book a Training Session" },
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{ar ? titles[kind].ar : titles[kind].en}</DialogTitle>
          <DialogDescription>{ar ? "سنردّ عليك في أسرع وقت." : "We'll get back to you shortly."}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>{ar ? "العنوان" : "Subject"}</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} />
          </div>
          <div>
            <Label>{ar ? "الرسالة" : "Message"}</Label>
            <Textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={4000} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{ar ? "إلغاء" : "Cancel"}</Button>
          <Button onClick={submit} disabled={submitting}>{submitting ? "..." : (ar ? "إرسال" : "Send")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
