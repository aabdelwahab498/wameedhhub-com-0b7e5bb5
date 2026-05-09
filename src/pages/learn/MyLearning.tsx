import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { BookOpen, Clock, GraduationCap, PlayCircle, RefreshCw, X, Award, Clock3 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

type Course = {
  id: string;
  title_en: string;
  title_ar: string;
  cover_image_url: string | null;
  total_lessons: number;
  duration_hours: number | null;
};

type Sub = {
  id: string;
  status: string;
  expires_at: string | null;
  billing_period: string;
  created_at?: string;
  locked_price_cents?: number;
  locked_currency?: string;
  payment_proof_url?: string | null;
  subscription_plans: { name_en: string; name_ar: string; tier: string; max_courses: number | null } | null;
};

type Cert = { id: string; course_id: string; certificate_number: string; metadata: any };

const MyLearning = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [certs, setCerts] = useState<Cert[]>([]);
  const [progressByCourse, setProgressByCourse] = useState<Record<string, { completed: number; total: number }>>({});
  const [pendingEnrollments, setPendingEnrollments] = useState<any[]>([]);
  const [enrollmentModeByCourse, setEnrollmentModeByCourse] = useState<Record<string, "live" | "recorded">>({});

  useEffect(() => {
    document.title = isAr ? "تعلّمي | وميض" : "My Learning | WAMEEDH";
  }, [isAr]);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) {
      navigate("/auth?redirect=/learn");
      return;
    }
    const uid = userData.user.id;

    const [sRes, eRes, lRes, pRes, cRes, paddleRes] = await Promise.all([
      supabase
        .from("student_subscriptions")
        .select("id, status, expires_at, billing_period, created_at, locked_price_cents, locked_currency, payment_proof_url, subscription_plans:plan_id(name_en, name_ar, tier, max_courses)")
        .eq("student_user_id", uid)
        .order("created_at", { ascending: false }),
      supabase
        .from("course_enrollments")
        .select("course_id, status, enrollment_mode, courses:course_id(id, title_en, title_ar, cover_image_url, live_starts_at, live_schedule_notes_en, live_schedule_notes_ar)")
        .eq("student_user_id", uid)
        .in("status", ["pending_payment", "active", "completed"]),
      supabase.from("courses").select("id, title_en, title_ar, cover_image_url, total_lessons, duration_hours").eq("status", "published"),
      supabase.from("lesson_progress").select("course_id, completed_at").eq("user_id", uid),
      supabase.from("course_certificates").select("id, course_id, certificate_number, metadata").eq("user_id", uid),
      supabase
        .from("subscriptions")
        .select("status, current_period_end, product_id, price_id, cancel_at_period_end, environment")
        .eq("user_id", uid)
        .like("product_id", "learn_%")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    const subsList = (sRes.data ?? []) as Sub[];
    setSubs(subsList);
    setCerts((cRes.data ?? []) as Cert[]);

    const paddleSub = paddleRes.data as
      | { status: string; current_period_end: string | null; product_id: string; price_id: string; cancel_at_period_end: boolean; environment: string }
      | null;
    const paddleActive =
      paddleSub &&
      ["active", "trialing", "past_due", "canceled"].includes(paddleSub.status) &&
      (!paddleSub.current_period_end || new Date(paddleSub.current_period_end) > new Date()) &&
      // canceled only counts inside grace period
      (paddleSub.status !== "canceled" || (paddleSub.current_period_end && new Date(paddleSub.current_period_end) > new Date()));

    const active = paddleActive
      ? subsList.find((s) => s.status === "active") ?? subsList[0] ?? null
      : subsList.find((s) => s.status === "active" && (!s.expires_at || new Date(s.expires_at) > new Date()));
    const enrollmentRows = (eRes.data ?? []) as any[];
    const enrolledIds = new Set(enrollmentRows.filter((e) => e.status === "active" || e.status === "completed").map((e) => e.course_id));
    const pendingCourseEnrollments = enrollmentRows.filter((e) => e.status === "pending_payment");
    setPendingEnrollments(pendingCourseEnrollments);
    const allCourses = (lRes.data ?? []) as Course[];

    let accessible: Course[] = [];
    if (paddleActive || active) {
      const maxCourses = active?.subscription_plans?.max_courses;
      if (maxCourses == null) accessible = allCourses;
      else accessible = allCourses.filter((c) => enrolledIds.has(c.id));
    } else {
      accessible = allCourses.filter((c) => enrolledIds.has(c.id));
    }
    // Tag mode for accessible courses
    const modeByCourse: Record<string, "live" | "recorded"> = {};
    for (const e of enrollmentRows) if (e.enrollment_mode) modeByCourse[e.course_id] = e.enrollment_mode;
    setEnrollmentModeByCourse(modeByCourse);
    setCourses(accessible);

    const byCourse: Record<string, { completed: number; total: number }> = {};
    for (const c of accessible) byCourse[c.id] = { completed: 0, total: c.total_lessons };
    for (const p of (pRes.data ?? []) as any[]) {
      if (byCourse[p.course_id] && p.completed_at) byCourse[p.course_id].completed += 1;
    }
    setProgressByCourse(byCourse);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [navigate]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
    toast({ title: isAr ? "تم تحديث الحالة" : "Status refreshed" });
  };

  const cancelPending = async (subId: string) => {
    if (!confirm(isAr ? "هل تريد إلغاء طلب الاشتراك؟" : "Cancel this pending subscription?")) return;
    const { error } = await supabase
      .from("student_subscriptions")
      .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
      .eq("id", subId);
    if (error) { toast({ title: error.message, variant: "destructive" }); return; }
    toast({ title: isAr ? "تم الإلغاء" : "Cancelled" });
    load(true);
  };

  const activeSub = subs.find((s) => s.status === "active" && (!s.expires_at || new Date(s.expires_at) > new Date()));
  const pendingSubs = subs.filter((s) => s.status === "pending_payment");

  // Auto-redirect to plans page if user has no access at all (no active sub + no enrolled courses)
  useEffect(() => {
    if (loading) return;
    if (!activeSub && pendingSubs.length === 0 && courses.length === 0) {
      const t = setTimeout(() => navigate("/learn/plans"), 2500);
      return () => clearTimeout(t);
    }
  }, [loading, activeSub, pendingSubs.length, courses.length, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">{isAr ? "تعلّمي" : "My Learning"}</h1>
            <p className="text-muted-foreground text-sm">
              {isAr ? "تابع تقدمك في الكورسات" : "Track your progress across courses"}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild><Link to="/learn/plans">{isAr ? "خطط الاشتراك" : "Plans"}</Link></Button>
            <Button asChild><Link to="/courses">{isAr ? "تصفح الكورسات" : "Browse courses"}</Link></Button>
          </div>
        </div>

        {/* Subscription status */}
        <Card className="p-5 mb-6">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-3">
              <GraduationCap className="h-5 w-5 text-primary" />
              <h2 className="font-bold">{isAr ? "حالة الاشتراك" : "Subscription Status"}</h2>
            </div>
            <Button size="sm" variant="ghost" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw className={`h-4 w-4 me-1 ${refreshing ? "animate-spin" : ""}`} />
              {isAr ? "تحديث" : "Refresh"}
            </Button>
          </div>
          {activeSub ? (
            <div className="flex flex-wrap items-center gap-3">
              <Badge>{isAr ? activeSub.subscription_plans?.name_ar : activeSub.subscription_plans?.name_en}</Badge>
              <Badge variant="secondary">{activeSub.subscription_plans?.tier?.toUpperCase()}</Badge>
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
                {isAr ? "نشط" : "Active"}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {isAr ? "ينتهي في" : "Expires"}: {activeSub.expires_at ? new Date(activeSub.expires_at).toLocaleDateString(isAr ? "ar-EG" : "en-US") : "—"}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-muted-foreground">{isAr ? "لا يوجد اشتراك نشط." : "No active subscription."}</span>
              <Button size="sm" asChild><Link to="/learn/plans">{isAr ? "اشترك الآن" : "Subscribe"}</Link></Button>
            </div>
          )}
        </Card>

        {/* Pending payment subscriptions */}
        {pendingSubs.length > 0 && (
          <Card className="p-5 mb-6 border-amber-500/40 bg-amber-500/5">
            <div className="flex items-center gap-3 mb-3">
              <Clock3 className="h-5 w-5 text-amber-600" />
              <h2 className="font-bold">{isAr ? "بانتظار تأكيد الدفع" : "Pending Payment Confirmation"}</h2>
            </div>
            <div className="space-y-3">
              {pendingSubs.map((s) => (
                <div key={s.id} className="rounded-lg border border-border bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge>{isAr ? s.subscription_plans?.name_ar : s.subscription_plans?.name_en}</Badge>
                      <Badge variant="outline">{s.billing_period}</Badge>
                      {s.locked_price_cents != null && (
                        <span className="text-sm font-semibold">
                          {(s.locked_price_cents / 100).toFixed(0)} {s.locked_currency}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={handleRefresh}>
                        <RefreshCw className={`h-3.5 w-3.5 me-1 ${refreshing ? "animate-spin" : ""}`} />
                        {isAr ? "تحديث الحالة" : "Refresh"}
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => cancelPending(s.id)}>
                        <X className="h-3.5 w-3.5 me-1" />
                        {isAr ? "إلغاء" : "Cancel"}
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mb-2">
                    {isAr
                      ? "تم إنشاء الطلب. أرسل إثبات الدفع عبر واتساب أو من خلال صفحة الخطط لتفعيل اشتراكك."
                      : "Order created. Send your payment proof via WhatsApp or from the plans page to activate your subscription."}
                  </p>
                  {s.payment_proof_url ? (
                    <a href={s.payment_proof_url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">
                      {isAr ? "عرض إثبات الدفع المرفق" : "View attached proof"}
                    </a>
                  ) : (
                    <Button size="sm" variant="link" className="px-0 h-auto" asChild>
                      <Link to="/learn/plans">{isAr ? "متابعة الدفع / إرسال إثبات" : "Continue payment / send proof"}</Link>
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Pending course enrollments (live or recorded awaiting confirmation) */}
        {pendingEnrollments.length > 0 && (
          <Card className="p-5 mb-6 border-amber-500/40 bg-amber-500/5">
            <div className="flex items-center gap-3 mb-3">
              <Clock3 className="h-5 w-5 text-amber-600" />
              <h2 className="font-bold">{isAr ? "كورسات بانتظار تأكيد الدفع" : "Courses awaiting payment confirmation"}</h2>
            </div>
            <div className="space-y-2">
              {pendingEnrollments.map((e) => (
                <div key={e.course_id + e.enrollment_mode} className="rounded-lg border border-border bg-background p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{isAr ? e.courses?.title_ar : e.courses?.title_en}</div>
                    <div className="text-xs text-muted-foreground">
                      {e.enrollment_mode === "live"
                        ? (isAr ? "🔴 أونلاين مباشر — هنتواصل معاك بميعاد المحاضرات" : "🔴 Live online — we'll contact you with the schedule")
                        : (isAr ? "🎬 كورس مسجّل — هيتفعّل بعد تأكيد الدفع" : "🎬 Recorded — activates after payment confirmation")}
                    </div>
                  </div>
                  <Badge variant="outline">{isAr ? "قيد المراجعة" : "Pending"}</Badge>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Certificates */}
        {certs.length > 0 && (
          <Card className="p-5 mb-6">
            <div className="flex items-center gap-3 mb-3">
              <Award className="h-5 w-5 text-primary" />
              <h2 className="font-bold">{isAr ? "شهاداتي" : "My Certificates"}</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {certs.map((c) => (
                <Link key={c.id} to={`/learn/certificate/${c.id}`} className="rounded-lg border border-border p-3 hover:border-primary transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 grid place-items-center">
                      <Award className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate text-sm">
                        {isAr ? c.metadata?.course_title_ar : c.metadata?.course_title_en}
                      </div>
                      <div className="text-xs font-mono text-muted-foreground">{c.certificate_number}</div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        )}

        {loading ? (
          <div className="text-center text-muted-foreground py-12">{isAr ? "جاري التحميل..." : "Loading..."}</div>
        ) : courses.length === 0 ? (
          <Card className="p-10 text-center">
            <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-foreground/70 mb-4">
              {isAr ? "لا توجد كورسات متاحة بعد. اشترك في خطة أو سجّل في كورس." : "No accessible courses yet. Subscribe to a plan or enroll in a course."}
            </p>
            <Button asChild><Link to="/learn/plans">{isAr ? "تصفح الخطط" : "Browse plans"}</Link></Button>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map((c) => {
              const p = progressByCourse[c.id] ?? { completed: 0, total: c.total_lessons };
              const pct = p.total > 0 ? Math.round((p.completed / p.total) * 100) : 0;
              return (
                <Card key={c.id} className="overflow-hidden flex flex-col">
                  {c.cover_image_url ? (
                    <img src={c.cover_image_url} alt={isAr ? c.title_ar : c.title_en} className="w-full h-40 object-cover" />
                  ) : (
                    <div className="w-full h-40 bg-muted grid place-items-center"><BookOpen className="h-8 w-8 text-muted-foreground" /></div>
                  )}
                  <div className="p-4 flex flex-col gap-3 flex-1">
                    <h3 className="font-bold leading-tight">{isAr ? c.title_ar : c.title_en}</h3>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><BookOpen className="h-3.5 w-3.5" />{c.total_lessons}</span>
                      {c.duration_hours && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{c.duration_hours}h</span>}
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span>{isAr ? "التقدم" : "Progress"}</span>
                        <span className="font-semibold">{pct}%</span>
                      </div>
                      <Progress value={pct} />
                    </div>
                    <Button asChild className="mt-auto">
                      <Link to={`/learn/courses/${c.id}`}>
                        <PlayCircle className="h-4 w-4 me-1" />
                        {pct > 0 ? (isAr ? "أكمل المشاهدة" : "Continue") : isAr ? "ابدأ الآن" : "Start"}
                      </Link>
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default MyLearning;
