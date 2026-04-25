import { useI18n } from "@/lib/i18n";
import { Twitter, Instagram, Facebook } from "lucide-react";

export const Footer = () => {
  const { t } = useI18n();
  return (
    <footer className="py-10 mt-8">
      <div className="container">
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-6 pb-6 border-b border-border">
          <div className="font-extrabold tracking-[0.2em] text-foreground/80">
            {t("brand.name")}
          </div>
          <nav className="flex justify-center gap-8 text-sm text-muted-foreground">
            <a href="#about" className="hover:text-foreground transition-colors">{t("footer.about")}</a>
            <a href="#services" className="hover:text-foreground transition-colors">{t("footer.services")}</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">{t("footer.resources")}</a>
          </nav>
          <div className="flex md:justify-end justify-center gap-4 text-foreground/70">
            <a href="#" aria-label="Twitter" className="hover:text-foreground"><Twitter className="h-5 w-5" /></a>
            <a href="#" aria-label="Instagram" className="hover:text-foreground"><Instagram className="h-5 w-5" /></a>
            <a href="#" aria-label="Facebook" className="hover:text-foreground"><Facebook className="h-5 w-5" /></a>
          </div>
        </div>
        <div className="pt-5 text-xs text-muted-foreground text-center">
          {t("footer.rights")}
        </div>
      </div>
    </footer>
  );
};
