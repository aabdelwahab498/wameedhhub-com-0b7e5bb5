import { useI18n } from "@/lib/i18n";

export const Footer = () => {
  const { t } = useI18n();
  return (
    <footer className="py-10 mt-8">
      <div className="container">
        <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-6 pb-6 border-b border-border">
          <div className="font-extrabold tracking-[0.2em] text-foreground/80">
            {t("brand.name")}
          </div>
          <nav className="flex md:justify-end justify-center gap-8 text-sm text-muted-foreground">
            <a href="#about" className="hover:text-foreground transition-colors">{t("footer.about")}</a>
            <a href="#services" className="hover:text-foreground transition-colors">{t("footer.services")}</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">{t("footer.resources")}</a>
          </nav>
        </div>
        <div className="pt-5 text-xs text-muted-foreground text-center">
          {t("footer.rights")}
        </div>
      </div>
    </footer>
  );
};
