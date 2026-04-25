import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { CheckCircle2, ArrowRight } from "lucide-react";

const ThankYou = () => {
  const { t, dir } = useI18n();
  return (
    <div className="min-h-screen grid place-items-center px-4 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 h-96 w-[600px] rounded-full bg-accent/20 blur-[120px]" />
      </div>
      <div className="text-center max-w-lg animate-scale-in">
        <div className="grid h-20 w-20 mx-auto place-items-center rounded-full bg-accent/15 text-accent mb-6 shadow-glow">
          <CheckCircle2 className="h-10 w-10" />
        </div>
        <h1 className="text-4xl font-bold mb-3">{t("checkout.thanks.title")}</h1>
        <p className="text-lg text-muted-foreground mb-8">{t("checkout.thanks.subtitle")}</p>
        <Link to="/">
          <Button variant="hero" size="lg">
            {t("checkout.thanks.cta")}
            <ArrowRight className={dir === "rtl" ? "rotate-180" : ""} />
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default ThankYou;
