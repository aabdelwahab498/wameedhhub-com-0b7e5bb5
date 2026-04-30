import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { X, Globe, Check } from "lucide-react";
import {
  useGeoMarket,
  isMarketConfirmed,
  confirmMarket,
  setStoredMarket,
  getCountryLabel,
  type MarketCode,
} from "@/hooks/use-geo-market";

interface Props {
  onSelect?: (market: MarketCode) => void;
}

export const RegionPopup = ({ onSelect }: Props) => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const geo = useGeoMarket();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (geo.loading) return;
    if (isMarketConfirmed()) return;
    if (geo.source === "stored") return;
    // small delay so it doesn't slam in on page load
    const t = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(t);
  }, [geo.loading, geo.source]);

  if (!open) return null;

  const country = getCountryLabel(geo.country, isAr ? "ar" : "en");
  const marketLabel = (m: MarketCode) =>
    m === "egypt"
      ? isAr ? "مصر 🇪🇬" : "Egypt 🇪🇬"
      : m === "gcc"
        ? isAr ? "الخليج 🇸🇦🇦🇪" : "GCC 🇸🇦🇦🇪"
        : isAr ? "دولي 🌍" : "International 🌍";

  const accept = () => {
    setStoredMarket(geo.market);
    confirmMarket();
    window.dispatchEvent(new Event("wamdah:market-change"));
    onSelect?.(geo.market);
    setOpen(false);
  };

  const choose = (m: MarketCode) => {
    setStoredMarket(m);
    confirmMarket();
    window.dispatchEvent(new Event("wamdah:market-change"));
    onSelect?.(m);
    setOpen(false);
  };

  const dismiss = () => {
    confirmMarket();
    setOpen(false);
  };

  return (
    <div
      className="fixed bottom-20 sm:bottom-4 inset-x-3 sm:inset-x-auto sm:end-4 sm:max-w-sm z-[60] animate-in fade-in slide-in-from-bottom-4"
      style={{ bottom: "calc(max(env(safe-area-inset-bottom), 0.75rem) + 4.5rem)" }}
    >
      <Card className="p-4 shadow-elevate border-primary/30 bg-card/95 backdrop-blur">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
            <Globe className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h4 className="font-bold text-sm">
                {isAr ? "اكتشفنا منطقتك" : "We detected your region"}
              </h4>
              <button
                onClick={dismiss}
                className="text-muted-foreground hover:text-foreground"
                aria-label="close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {isAr
                ? `يبدو إنك من ${country.name} ${country.flag}. تحب نعرضلك أسعار ${marketLabel(geo.market)}؟`
                : `Looks like you're in ${country.name} ${country.flag}. Show pricing for ${marketLabel(geo.market)}?`}
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              <Button size="sm" onClick={accept} className="gap-1">
                <Check className="h-3.5 w-3.5" />
                {isAr ? "نعم" : "Yes"}
              </Button>
              <div className="inline-flex rounded-md border border-border overflow-hidden text-xs">
                {(["egypt", "gcc", "international"] as MarketCode[])
                  .filter((m) => m !== geo.market)
                  .map((m) => (
                    <button
                      key={m}
                      onClick={() => choose(m)}
                      className="px-2.5 py-1.5 hover:bg-muted transition-colors"
                    >
                      {marketLabel(m)}
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
