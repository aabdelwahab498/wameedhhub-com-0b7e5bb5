import { useI18n } from "@/lib/i18n";
import { Facebook, Instagram, Youtube } from "lucide-react";

export const Footer = () => {
  const { t } = useI18n();
  return (
    <footer className="py-8 sm:py-10 mt-6 sm:mt-8">
      <div className="container">
        <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-4 sm:gap-6 pb-5 sm:pb-6 border-b border-border">
          <div className="font-extrabold tracking-[0.2em] text-foreground/80 text-center md:text-start text-sm sm:text-base">
            {t("brand.name")}
          </div>
          <div className="flex md:justify-end justify-center items-center gap-3 text-foreground/60">
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:text-foreground transition-colors"><Facebook className="h-4 w-4" /></a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-foreground transition-colors"><Instagram className="h-4 w-4" /></a>
            <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="X" className="hover:text-foreground transition-colors">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
            </a>
            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="hover:text-foreground transition-colors"><Youtube className="h-4 w-4" /></a>
            <a href="https://snapchat.com" target="_blank" rel="noopener noreferrer" aria-label="Snapchat" className="hover:text-foreground transition-colors">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M12.166 2c.51 0 2.747.143 3.838 2.59.367.823.276 2.222.203 3.346l-.004.07c-.01.146-.02.286-.027.422.064.038.187.082.408.063.327-.03.71-.137 1.135-.317.135-.054.281-.083.43-.083.166 0 .333.033.482.094l.014.006c.398.146.665.434.671.726.008.371-.328.696-1.001.962-.083.033-.187.067-.297.103-.398.13-1 .328-1.16.71-.083.198-.05.456.105.768l.007.013c.05.107 1.245 2.633 3.745 3.05.196.033.337.21.323.408a.628.628 0 0 1-.038.18c-.207.488-1.116.846-2.78 1.094-.054.075-.11.353-.146.516-.034.157-.07.32-.123.49-.063.211-.214.314-.477.314h-.024c-.117 0-.286-.022-.5-.064-.42-.084-.91-.124-1.5-.124-.32 0-.654.014-.99.04-.654.054-1.222.46-1.873.93-.94.674-2.01 1.44-3.65 1.44-.07 0-.137-.003-.207-.008h-.114c-1.64 0-2.71-.766-3.65-1.44-.65-.47-1.214-.876-1.872-.93-.337-.026-.67-.04-.99-.04-.65 0-1.12.057-1.5.137-.197.04-.367.063-.51.063-.346 0-.477-.207-.527-.327-.054-.16-.09-.32-.123-.483-.037-.166-.094-.443-.146-.516-1.667-.252-2.575-.61-2.78-1.094a.585.585 0 0 1-.038-.183.355.355 0 0 1 .323-.408C5.27 14.57 6.466 12.04 6.512 11.93l.007-.014c.16-.31.193-.567.114-.764-.16-.382-.762-.58-1.16-.71-.11-.037-.21-.067-.297-.104-.86-.34-1.04-.71-1.005-.985.04-.296.342-.534.706-.667a.812.812 0 0 1 .482-.094c.149 0 .295.029.43.083.425.18.808.287 1.135.317.221.02.344-.025.408-.063a26.5 26.5 0 0 0-.027-.422l-.004-.07c-.073-1.124-.164-2.523.203-3.346 1.09-2.447 3.328-2.59 3.838-2.59h.234z"/>
              </svg>
            </a>
          </div>
        </div>
        <div className="pt-4 sm:pt-5 flex flex-col items-center gap-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            <a href="/terms" className="hover:text-foreground transition-colors">Terms & Conditions</a>
            <a href="/refund" className="hover:text-foreground transition-colors">Refund Policy</a>
            <a href="/privacy" className="hover:text-foreground transition-colors">Privacy Notice</a>
          </div>
          <div>{t("footer.rights")}</div>
        </div>
      </div>
    </footer>
  );
};

