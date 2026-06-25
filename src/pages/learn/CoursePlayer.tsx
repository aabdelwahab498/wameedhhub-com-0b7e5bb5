import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Award, ChevronLeft, Lock, PlayCircle, CheckCircle2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { getDeviceFingerprint } from "@/lib/device-fingerprint";
import { cn } from "@/lib/utils";

type Lesson = {
  id: string;
  title_en: string;
  title_ar: string;
  description_en: string | null;
  description_ar: string | null;
  duration_seconds: number | null;
  position: number;
  is_free_preview: boolean;
};

type Progress = {
  lesson_id: string;
  watched_seconds: number;
  last_position_seconds: number;
  watch_percentage: number;
  completed_at: string | null;
};

function youtubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    let id: string | null = null;
    if (u.hostname.includes("youtu.be")) id = u.pathname.slice(1);
    else if (u.searchParams.get("v")) id = u.searchParams.get("v");
    else if (u.pathname.startsWith("/embed/")) id = u.pathname.split("/embed/")[1];
    if (!id) return null;
    return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
  } catch {
    return null;
  }
}

function vimeoEmbed(url: string): string | null {
  const m = url.match(/vimeo\.com\/(\d+)/);
  return m ? `https://player.vimeo.com/video/${m[1]}` : null;
}

function zoomEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (!u.hostname.includes("zoom.")) return null;
    // Match /j/MEETINGID or /wc/join/MEETINGID or /my/...
    let meetingId: string | null = null;
    const jMatch = u.pathname.match(/\/j\/(\d+)/);
    const wcMatch = u.pathname.match(/\/wc\/(?:join\/)?(\d+)/);
    if (jMatch) meetingId = jMatch[1];
    else if (wcMatch) meetingId = wcMatch[1];
    if (!meetingId) return null;
    const pwd = u.searchParams.get("pwd") ?? "";
    const base = `https://${u.hostname}/wc/join/${meetingId}`;
    return pwd ? `${base}?pwd=${encodeURIComponent(pwd)}` : base;
  } catch {
    return null;
  }
}

const CoursePlayer = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const navigate = useNavigate();

  const [course, setCourse] = useState<{ id: string; title_en: string; title_ar: string } | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, Progress>>({});
  const [activeId, setActiveId] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [provider, setProvider] = useState<string>("youtube");
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [certifying, setCertifying] = useState(false);
  const trackTimer = useRef<number | null>(null);

  useEffect(() => {
    document.title = isAr ? "مشغّل الكورس | وميض" : "Course Player | WAMEEDH";
  }, [isAr]);

  useEffect(() => {
    (async () => {
      if (!courseId) return;
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) {
        navigate(`/auth?redirect=/learn/courses/${courseId}`);
        return;
      }
      const [cRes, lRes, pRes] = await Promise.all([
        supabase.from("courses").select("id, title_en, title_ar").eq("id", courseId).maybeSingle(),
        supabase
          .from("course_lessons")
          .select("id, title_en, title_ar, description_en, description_ar, duration_seconds, position, is_free_preview")
          .eq("course_id", courseId)
          .eq("is_published", true)
          .order("position"),
        supabase.from("lesson_progress").select("lesson_id, watched_seconds, last_position_seconds, watch_percentage, completed_at").eq("user_id", userData.user.id).eq("course_id", courseId),
      ]);
      if (cRes.data) setCourse(cRes.data as any);
      const ls = (lRes.data ?? []) as Lesson[];
      setLessons(ls);
      const map: Record<string, Progress> = {};
      for (const p of (pRes.data ?? []) as Progress[]) map[p.lesson_id] = p;
      setProgressMap(map);
      // pick first incomplete or first
      const firstIncomplete = ls.find((l) => !map[l.id]?.completed_at) ?? ls[0];
      if (firstIncomplete) loadLesson(firstIncomplete.id);
    })();
    return () => {
      if (trackTimer.current) window.clearInterval(trackTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const loadLesson = async (lessonId: string) => {
    setActiveId(lessonId);
    setVideoUrl(null);
    setAccessError(null);
    setLoadingVideo(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess?.session?.access_token;
      const res = await supabase.functions.invoke("get-lesson-video", {
        body: { lesson_id: lessonId, device_fingerprint: getDeviceFingerprint() },
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (res.error) throw res.error;
      const data = res.data as any;
      if (data?.error) {
        setAccessError(data.error);
        // Auto-redirect to plans page when no active subscription/access
        if (data.code === "no_access" || data.code === "course_not_in_plan") {
          toast({
            title: isAr ? "لا يوجد وصول" : "No access",
            description: isAr ? "سيتم توجيهك إلى صفحة الخطط..." : "Redirecting to plans...",
          });
          setTimeout(() => navigate("/learn/plans"), 1800);
        }
        return;
      }
      setVideoUrl(data.video_url);
      setProvider(data.video_provider ?? "youtube");
      startTracking(lessonId, data.duration_seconds ?? 0);
    } catch (e: any) {
      setAccessError(e?.message ?? "Access denied");
    } finally {
      setLoadingVideo(false);
    }
  };

  const trackErrorCount = useRef(0);
  const startTracking = (lessonId: string, totalSeconds: number) => {
    if (trackTimer.current) window.clearInterval(trackTimer.current);
    let elapsed = progressMap[lessonId]?.watched_seconds ?? 0;
    trackErrorCount.current = 0;
    trackTimer.current = window.setInterval(async () => {
      elapsed += 15;
      try {
        const { data: sess } = await supabase.auth.getSession();
        const token = sess?.session?.access_token;
        const res = await supabase.functions.invoke("track-lesson-progress", {
          body: {
            lesson_id: lessonId,
            watched_seconds: elapsed,
            last_position_seconds: elapsed,
            total_seconds: totalSeconds,
          },
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (res.error) throw res.error;
        const data = res.data as any;
        if (data?.error) throw new Error(data.error);
        trackErrorCount.current = 0;
        if (data?.progress) {
          setProgressMap((prev) => ({
            ...prev,
            [lessonId]: {
              lesson_id: lessonId,
              watched_seconds: data.progress.watched_seconds,
              last_position_seconds: data.progress.last_position_seconds,
              watch_percentage: data.progress.watch_percentage,
              completed_at: data.progress.completed_at,
            },
          }));
        }
      } catch (err: any) {
        trackErrorCount.current += 1;
        if (trackErrorCount.current === 3) {
          toast({
            title: isAr ? "تعذّر حفظ التقدم" : "Failed to save progress",
            description: isAr ? "تحقق من الاتصال — سنحاول لاحقاً." : "Check your connection — will retry.",
            variant: "destructive",
          });
        }
        if (trackErrorCount.current >= 6) {
          if (trackTimer.current) window.clearInterval(trackTimer.current);
        }
      }
    }, 15000) as unknown as number;
  };

  useEffect(() => () => { if (trackTimer.current) window.clearInterval(trackTimer.current); }, []);

  const completedCount = useMemo(
    () => lessons.filter((l) => progressMap[l.id]?.completed_at).length,
    [lessons, progressMap],
  );
  const totalPct = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;
  const allDone = lessons.length > 0 && completedCount === lessons.length;

  const embedUrl = useMemo(() => {
    if (!videoUrl) return null;
    if (provider === "vimeo") return vimeoEmbed(videoUrl);
    if (provider === "zoom") return zoomEmbed(videoUrl);
    return youtubeEmbed(videoUrl);
  }, [videoUrl, provider]);

  const issueCertificate = async () => {
    if (!courseId) return;
    setCertifying(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const token = sess?.session?.access_token;
      const res = await supabase.functions.invoke("issue-certificate", {
        body: { course_id: courseId },
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data = res.data as any;
      if (data?.error) {
        toast({ title: data.error, variant: "destructive" });
        return;
      }
      toast({
        title: isAr ? "تم إصدار الشهادة 🎉" : "Certificate issued 🎉",
        description: data?.certificate?.certificate_number ? `#${data.certificate.certificate_number}` : undefined,
      });
      if (data?.certificate?.id) {
        navigate(`/learn/certificate/${data.certificate.id}`);
      }
    } catch (e: any) {
      toast({ title: e?.message ?? "Error", variant: "destructive" });
    } finally {
      setCertifying(false);
    }
  };

  const active = lessons.find((l) => l.id === activeId);
  const activeProgress = activeId ? progressMap[activeId] : undefined;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-6">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/learn"><ChevronLeft className="h-4 w-4 me-1" />{isAr ? "تعلّمي" : "My Learning"}</Link>
          </Button>
          {course && <h1 className="text-xl font-bold">{isAr ? course.title_ar : course.title_en}</h1>}
        </div>

        <div className="grid lg:grid-cols-[1fr_320px] gap-6">
          {/* Player */}
          <div>
            <Card className="overflow-hidden">
              <div className="aspect-video bg-black grid place-items-center text-white">
                {loadingVideo ? (
                  <div className="text-sm opacity-70">{isAr ? "جاري التحميل..." : "Loading..."}</div>
                ) : accessError ? (
                  <div className="text-center p-6">
                    <Lock className="h-10 w-10 mx-auto mb-2 opacity-70" />
                    <p className="text-sm mb-3">{accessError}</p>
                    <Button size="sm" variant="secondary" asChild>
                      <Link to="/learn/plans">{isAr ? "ترقية الخطة" : "Upgrade plan"}</Link>
                    </Button>
                  </div>
                ) : embedUrl ? (
                  <div className="relative w-full h-full">
                    <iframe
                      key={embedUrl}
                      src={embedUrl}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; camera; microphone; fullscreen; display-capture"
                      allowFullScreen
                      title={active?.title_en ?? "Lesson"}
                    />
                    {provider === "zoom" && videoUrl && (
                      <a
                        href={videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute bottom-3 end-3 text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded-md shadow-md hover:opacity-90"
                      >
                        {isAr ? "افتح في تطبيق Zoom" : "Open in Zoom app"}
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="text-sm opacity-70">{isAr ? "اختر درساً للبدء" : "Select a lesson to start"}</div>
                )}
              </div>
              {active && (
                <div className="p-5 space-y-3">
                  <h2 className="font-bold">{isAr ? active.title_ar : active.title_en}</h2>
                  {(active.description_en || active.description_ar) && (
                    <p className="text-sm text-foreground/70">{isAr ? active.description_ar : active.description_en}</p>
                  )}
                  {!accessError && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-muted-foreground">
                          {isAr ? "تقدم هذا الدرس" : "Lesson progress"}
                        </span>
                        <span className="font-semibold">
                          {activeProgress?.completed_at
                            ? (isAr ? "مكتمل ✓" : "Completed ✓")
                            : `${activeProgress?.watch_percentage ?? 0}%`}
                        </span>
                      </div>
                      <Progress value={activeProgress?.completed_at ? 100 : (activeProgress?.watch_percentage ?? 0)} />
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>

          {/* Lessons sidebar */}
          <Card className="p-4 h-fit">
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold">{isAr ? "تقدم الكورس" : "Course progress"}</span>
                <span>{completedCount}/{lessons.length} · {totalPct}%</span>
              </div>
              <Progress value={totalPct} />
            </div>
            {allDone && (
              <Button onClick={issueCertificate} disabled={certifying} className="w-full mb-3">
                <Award className="h-4 w-4 me-2" />
                {certifying ? (isAr ? "..." : "...") : isAr ? "احصل على الشهادة" : "Get certificate"}
              </Button>
            )}
            <div className="space-y-1 max-h-[60vh] overflow-y-auto">
              {lessons.map((l, i) => {
                const p = progressMap[l.id];
                const isDone = !!p?.completed_at;
                const isActive = activeId === l.id;
                return (
                  <button
                    key={l.id}
                    onClick={() => loadLesson(l.id)}
                    className={cn(
                      "w-full text-start p-3 rounded-lg flex items-start gap-3 transition-colors",
                      isActive ? "bg-primary/10 border border-primary/30" : "hover:bg-muted",
                    )}
                  >
                    <div className="mt-0.5">
                      {isDone ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <PlayCircle className="h-4 w-4 text-muted-foreground" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{i + 1}. {isAr ? l.title_ar : l.title_en}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {l.is_free_preview && <Badge variant="secondary" className="text-[10px] py-0 px-1.5">{isAr ? "مجاني" : "Free"}</Badge>}
                        {l.duration_seconds && (
                          <span className="text-[11px] text-muted-foreground">
                            {Math.ceil(l.duration_seconds / 60)} {isAr ? "د" : "min"}
                          </span>
                        )}
                        {p && p.watch_percentage > 0 && !isDone && (
                          <span className="text-[11px] text-primary">{p.watch_percentage}%</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default CoursePlayer;
