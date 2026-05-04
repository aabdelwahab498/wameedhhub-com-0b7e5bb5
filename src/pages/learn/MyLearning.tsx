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

  useEffect(() => {
    document.title = isAr ? "تعلّمي | ومضة" : "My Learning | WAMEEDH";
  }, [isAr]);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) {
      navigate("/auth?redirect=/learn");
      return;
    }
    const uid = userData.user.id;

    const [sRes, eRes, lRes, pRes, cRes] = await Promise.all([
      supabase
        .from("student_subscriptions")
        .select("id, status, expires_at, billing_period, created_at, locked_price_cents, locked_currency, payment_proof_url, subscription_plans:plan_id(name_en, name_ar, tier, max_courses)")
        .eq("student_user_id", uid)
        .order("created_at", { ascending: false }),
      supabase
        .from("course_enrollments")
        .select("course_id")
        .eq("student_user_id", uid)
        .in("status", ["active", "completed"]),
      supabase.from("courses").select("id, title_en, title_ar, cover_image_url, total_lessons, duration_hours").eq("status", "published"),
      supabase.from("lesson_progress").select("course_id, completed_at").eq("user_id", uid),
      supabase.from("course_certificates").select("id, course_id, certificate_number, metadata").eq("user_id", uid),
    ]);

    const subsList = (sRes.data ?? []) as Sub[];
    setSubs(subsList);
    setCerts((cRes.data ?? []) as Cert[]);

    const active = subsList.find((s) => s.status === "active" && (!s.expires_at || new Date(s.expires_at) > new Date()));
    const enrolledIds = new Set((eRes.data ?? []).map((e: any) => e.course_id));
    const allCourses = (lRes.data ?? []) as Course[];

    let accessible: Course[] = [];
    if (active) {
      const maxCourses = active.subscription_plans?.max_courses;
      if (maxCourses == null) accessible = allCourses;
      else accessible = allCourses.filter((c) => enrolledIds.has(c.id));
    } else {
      accessible = allCourses.filter((c) => enrolledIds.has(c.id));
    }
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
        <Card className="p-5 mb-8">
          <div className="flex items-center gap-3 mb-3">
            <GraduationCap className="h-5 w-5 text-primary" />
            <h2 className="font-bold">{isAr ? "حالة الاشتراك" : "Subscription Status"}</h2>
          </div>
          {activeSub ? (
            <div className="flex flex-wrap items-center gap-3">
              <Badge>{isAr ? activeSub.subscription_plans?.name_ar : activeSub.subscription_plans?.name_en}</Badge>
              <Badge variant="secondary">{activeSub.subscription_plans?.tier?.toUpperCase()}</Badge>
              <span className="text-sm text-muted-foreground">
                {isAr ? "ينتهي في" : "Expires"}: {activeSub.expires_at ? new Date(activeSub.expires_at).toLocaleDateString() : "—"}
              </span>
            </div>
          ) : subs.some((s) => s.status === "pending_payment") ? (
            <div className="text-sm text-foreground/80">
              {isAr ? "اشتراكك بانتظار تأكيد الدفع من الإدارة." : "Your subscription is pending payment confirmation."}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-muted-foreground">{isAr ? "لا يوجد اشتراك نشط." : "No active subscription."}</span>
              <Button size="sm" asChild><Link to="/learn/plans">{isAr ? "اشترك الآن" : "Subscribe"}</Link></Button>
            </div>
          )}
        </Card>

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
