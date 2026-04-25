import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { XCircle } from "lucide-react";

const Cancelled = () => {
  const { t } = useI18n();
  return (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="text-center max-w-lg">
        <div className="grid h-20 w-20 mx-auto place-items-center rounded-full bg-muted text-muted-foreground mb-6">
          <XCircle className="h-10 w-10" />
        </div>
        <h1 className="text-4xl font-bold mb-3">{t("checkout.cancel.title")}</h1>
        <p className="text-lg text-muted-foreground mb-8">{t("checkout.cancel.subtitle")}</p>
        <Link to="/#pricing">
          <Button variant="hero" size="lg">{t("checkout.cancel.cta")}</Button>
        </Link>
      </div>
    </div>
  );
};

export default Cancelled;
