import { useI18n } from "@/lib/i18n";
import { Sparkles } from "lucide-react";

export const Footer = () => {
  const { t } = useI18n();
  return (
    <footer className="border-t border-border bg-muted/20 py-12 mt-12">
      <div className="container">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 font-bold text-lg mb-3">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-primary shadow-glow">
                <Sparkles className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="gradient-text">FunnelForge</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-sm">{t("footer.tagline")}</p>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-sm">{t("footer.product")}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="#services" className="hover:text-foreground">{t("nav.features")}</a></li>
              <li><a href="#pricing" className="hover:text-foreground">{t("nav.pricing")}</a></li>
              <li><a href="#testimonials" className="hover:text-foreground">{t("nav.testimonials")}</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-3 text-sm">{t("footer.company")}</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="#contact" className="hover:text-foreground">{t("nav.contact")}</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border pt-6 text-xs text-muted-foreground text-center">
          © {new Date().getFullYear()} FunnelForge. {t("footer.rights")}
        </div>
      </div>
    </footer>
  );
};
