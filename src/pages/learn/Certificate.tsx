import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Award, Download, Share2, ShieldCheck, ChevronLeft } from "lucide-react";
import { toast } from "@/hooks/use-toast";

type Cert = {
  id: string;
  user_full_name: string;
  user_email: string;
  certificate_number: string;
  verification_code: string;
  issued_at: string;
  pdf_url: string | null;
  course_id: string;
  metadata: { course_title_en?: string; course_title_ar?: string; lessons_total?: number } | null;
};

const Certificate = () => {
  const { certId } = useParams<{ certId: string }>();
  const [params] = useSearchParams();
  const courseIdParam = params.get("courseId");
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [cert, setCert] = useState<Cert | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    document.title = isAr ? "شهادة الإتمام | وميض" : "Certificate | WAMEEDH";
  }, [isAr]);

  useEffect(() => {
    (async () => {
      let q = supabase.from("course_certificates").select("*").limit(1);
      if (certId) q = q.eq("id", certId);
      else if (courseIdParam) {
        const { data: u } = await supabase.auth.getUser();
        if (!u?.user) { setNotFound(true); setLoading(false); return; }
        q = q.eq("course_id", courseIdParam).eq("user_id", u.user.id);
      }
      const { data } = await q.maybeSingle();
      if (!data) setNotFound(true);
      else setCert(data as Cert);
      setLoading(false);
    })();
  }, [certId, courseIdParam]);

  const verifyUrl = cert ? `${window.location.origin}/verify/${cert.verification_code}` : "";

  const handleShare = async () => {
    if (!verifyUrl) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: isAr ? "شهادتي" : "My Certificate", url: verifyUrl });
      } else {
        await navigator.clipboard.writeText(verifyUrl);
        toast({ title: isAr ? "تم نسخ الرابط" : "Link copied" });
      }
    } catch { /* user cancelled */ }
  };

  if (loading) return <div className="min-h-screen grid place-items-center text-muted-foreground">{isAr ? "جاري التحميل..." : "Loading..."}</div>;

  if (notFound || !cert) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-16 text-center">
          <Award className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <h1 className="text-2xl font-bold mb-2">{isAr ? "الشهادة غير موجودة" : "Certificate not found"}</h1>
          <p className="text-muted-foreground mb-6">
            {isAr ? "تأكد من إكمال الكورس أو الرجوع للوحة التعلم." : "Make sure you completed the course or return to your learning dashboard."}
          </p>
          <Button asChild><Link to="/learn">{isAr ? "تعلّمي" : "My Learning"}</Link></Button>
        </main>
      </div>
    );
  }

  const courseTitle = isAr ? cert.metadata?.course_title_ar : cert.metadata?.course_title_en;
  const issuedDate = new Date(cert.issued_at).toLocaleDateString(isAr ? "ar-EG" : "en-US", { year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="min-h-screen bg-background">
      <div className="print:hidden"><Header /></div>
      <main className="container py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-6 print:hidden">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/learn"><ChevronLeft className="h-4 w-4 me-1" />{isAr ? "تعلّمي" : "My Learning"}</Link>
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleShare}><Share2 className="h-4 w-4 me-1" />{isAr ? "مشاركة" : "Share"}</Button>
            <Button size="sm" onClick={() => window.print()}><Download className="h-4 w-4 me-1" />{isAr ? "تنزيل / طباعة" : "Download / Print"}</Button>
          </div>
        </div>

        {/* Certificate */}
        <Card className="p-8 sm:p-12 border-4 border-primary/40 bg-gradient-to-br from-background via-secondary/20 to-background relative overflow-hidden">
          <div className="absolute -top-10 -end-10 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute -bottom-10 -start-10 h-40 w-40 rounded-full bg-accent/10 blur-3xl" />

          <div className="relative text-center">
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-primary/15 text-primary mb-4">
              <Award className="h-8 w-8" />
            </div>
            <p className="uppercase tracking-[0.3em] text-xs text-muted-foreground mb-2">
              {isAr ? "شهادة إتمام" : "Certificate of Completion"}
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold mb-6 text-primary">
              {isAr ? "أكاديمية وميض" : "WAMEEDH Academy"}
            </h1>

            <p className="text-muted-foreground mb-1">{isAr ? "تُمنح هذه الشهادة إلى" : "This certificate is awarded to"}</p>
            <p className="text-2xl sm:text-3xl font-bold mb-6 border-b border-dashed border-foreground/20 pb-3 mx-auto max-w-md">
              {cert.user_full_name}
            </p>

            <p className="text-muted-foreground mb-1">{isAr ? "لإتمامه بنجاح كورس" : "for successfully completing"}</p>
            <h2 className="text-xl sm:text-2xl font-bold mb-8">
              {courseTitle ?? (isAr ? "الكورس" : "the course")}
            </h2>

            <div className="grid sm:grid-cols-3 gap-4 text-sm mt-10 pt-6 border-t border-border/60">
              <div>
                <div className="text-xs text-muted-foreground mb-1">{isAr ? "تاريخ الإصدار" : "Issued on"}</div>
                <div className="font-semibold">{issuedDate}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">{isAr ? "رقم الشهادة" : "Certificate №"}</div>
                <div className="font-mono font-semibold">{cert.certificate_number}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">{isAr ? "كود التحقق" : "Verification Code"}</div>
                <div className="font-mono font-semibold">{cert.verification_code}</div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5 mt-6 print:hidden">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-primary mt-0.5" />
            <div className="flex-1 text-sm">
              <p className="font-semibold mb-1">{isAr ? "تحقّق من صحة الشهادة" : "Verify this certificate"}</p>
              <p className="text-muted-foreground mb-2">
                {isAr
                  ? "أي شخص يمكنه التحقق من صحة هذه الشهادة عبر الرابط:"
                  : "Anyone can verify this certificate via:"}
              </p>
              <code className="block bg-muted px-3 py-2 rounded text-xs break-all">{verifyUrl}</code>
            </div>
          </div>
        </Card>
      </main>

      <style>{`
        @media print {
          body { background: white; }
          @page { size: A4 landscape; margin: 1cm; }
        }
      `}</style>
    </div>
  );
};

export default Certificate;
