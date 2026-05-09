import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ShieldAlert, ArrowLeft, LogOut } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { getDefaultAppRoute, type AppRoute } from "@/lib/user-access";

export default function Unauthorized() {
  const { lang, dir } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();
  const [home, setHome] = useState<AppRoute | "/">("/");

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return setHome("/");
      try {
        setHome(await getDefaultAppRoute(data.session.user.id));
      } catch {
        setHome("/client");
      }
    })();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth", { replace: true });
  };

  return (
    <div dir={dir} className="min-h-screen grid place-items-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 sm:p-8 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-destructive/10 text-destructive mb-4">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold">{ar ? "غير مسموح" : "Access denied"}</h1>
        <p className="text-sm text-muted-foreground mt-2">
          {ar
            ? "ليس لديك صلاحية للوصول إلى هذه الصفحة. تواصل مع المسؤول إذا كنت تعتقد أن ذلك خطأ."
            : "You don't have permission to view this page. Contact the administrator if you believe this is an error."}
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-2">
          <Button asChild className="flex-1">
            <Link to={home}>
              <ArrowLeft className="h-4 w-4" />
              {ar ? "عودة للوحة التحكم" : "Back to dashboard"}
            </Link>
          </Button>
          <Button variant="outline" className="flex-1" onClick={signOut}>
            <LogOut className="h-4 w-4" />
            {ar ? "تسجيل الخروج" : "Sign out"}
          </Button>
        </div>
      </div>
    </div>
  );
}
