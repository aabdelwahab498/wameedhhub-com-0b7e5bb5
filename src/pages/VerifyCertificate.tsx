import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShieldCheck, ShieldX, Award } from "lucide-react";

const VerifyCertificate = () => {
  const { code } = useParams<{ code: string }>();
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [loading, setLoading] = useState(true);
  const [cert, setCert] = useState<any>(null);

  useEffect(() => {
    document.title = isAr ? "تحقق من الشهادة | وميض" : "Verify Certificate | WAMEEDH";
  }, [isAr]);

  useEffect(() => {
    (async () => {
      if (!code) { setLoading(false); return; }
      const { data } = await supabase
        .from("course_certificates")
        .select("user_full_name, certificate_number, issued_at, metadata, verification_code")
        .eq("verification_code", code)
        .maybeSingle();
      setCert(data);
      setLoading(false);
    })();
  }, [code]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="container py-12 flex-1">
        <div className="max-w-xl mx-auto">
          {loading ? (
            <Card className="p-10 text-center text-muted-foreground">{isAr ? "جاري التحقق..." : "Verifying..."}</Card>
          ) : cert ? (
            <Card className="p-8 text-center border-2 border-primary/40">
              <div className="inline-flex items-center justify-center h-14 w-14 rounded-full bg-primary/15 text-primary mb-3">
                <ShieldCheck className="h-7 w-7" />
              </div>
              <h1 className="text-2xl font-bold mb-1 text-primary">{isAr ? "شهادة موثّقة ✓" : "Verified Certificate ✓"}</h1>
              <p className="text-sm text-muted-foreground mb-6">{isAr ? "هذه الشهادة صادرة من أكاديمية وميض" : "Issued by WAMEEDH Academy"}</p>

              <div className="space-y-3 text-start bg-muted/40 rounded-lg p-5">
                <Row label={isAr ? "اسم الطالب" : "Student"} value={cert.user_full_name} />
                <Row label={isAr ? "الكورس" : "Course"} value={isAr ? cert.metadata?.course_title_ar : cert.metadata?.course_title_en} />
                <Row label={isAr ? "رقم الشهادة" : "Certificate №"} value={cert.certificate_number} mono />
                <Row label={isAr ? "تاريخ الإصدار" : "Issued"} value={new Date(cert.issued_at).toLocaleDateString(isAr ? "ar-EG" : "en-US")} />
                <Row label={isAr ? "كود التحقق" : "Verification"} value={cert.verification_code} mono />
              </div>
            </Card>
          ) : (
            <Card className="p-10 text-center">
              <ShieldX className="h-12 w-12 text-destructive mx-auto mb-3" />
              <h1 className="text-xl font-bold mb-1">{isAr ? "شهادة غير صالحة" : "Invalid certificate"}</h1>
              <p className="text-muted-foreground mb-4">
                {isAr ? "لا توجد شهادة بهذا الرمز في سجلاتنا." : "No certificate matches this code."}
              </p>
              <Button asChild variant="outline"><Link to="/"><Award className="h-4 w-4 me-1" />{isAr ? "العودة للرئيسية" : "Back home"}</Link></Button>
            </Card>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

const Row = ({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) => (
  <div className="flex items-start justify-between gap-3 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className={mono ? "font-mono font-semibold" : "font-semibold"}>{value ?? "—"}</span>
  </div>
);

export default VerifyCertificate;
