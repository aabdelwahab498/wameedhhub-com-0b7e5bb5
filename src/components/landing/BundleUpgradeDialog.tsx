import { useMemo } from "react";
import { ArrowUpCircle, Check, Lock, Sparkles, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import {
  type Bundle,
  type BundleService,
  type BundleServiceLink,
  type BundleMarketPrice,
  getLink,
  getBundlePrice,
} from "@/hooks/use-bundles-data";

interface BundleUpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The bundle the user is currently in */
  currentBundle: Bundle | null;
  /** The service they tried to pick (which is locked in current bundle) */
  triggerService: BundleService | null;
  /** All bundles (used to find the recommended upgrade target) */
  bundles: Bundle[];
  services: BundleService[];
  links: BundleServiceLink[];
  prices: BundleMarketPrice[];
  marketId: string;
  currencySymbol: string;
  /** Called when user accepts the upgrade — pass the new bundle */
  onUpgrade: (newBundle: Bundle) => void;
}

export const BundleUpgradeDialog = ({
  open,
  onOpenChange,
  currentBundle,
  triggerService,
  bundles,
  services,
  links,
  prices,
  marketId,
  currencySymbol,
  onUpgrade,
}: BundleUpgradeDialogProps) => {
  const { lang } = useI18n();
  const isAr = lang === "ar";

  // Find the lowest-tier bundle that has the trigger service as included or optional
  const targetBundle = useMemo<Bundle | null>(() => {
    if (!triggerService || !currentBundle) return null;
    const candidates = bundles
      .filter((b) => b.tier_rank > currentBundle.tier_rank)
      .sort((a, b) => a.tier_rank - b.tier_rank);
    for (const b of candidates) {
      const link = getLink(links, b.id, triggerService.id);
      if (link && link.inclusion_type !== "locked") return b;
    }
    return candidates[candidates.length - 1] ?? null;
  }, [bundles, currentBundle, triggerService, links]);

  if (!currentBundle || !triggerService || !targetBundle) return null;

  const fmt = (cents: number) => {
    const v = Math.round(cents / 100).toLocaleString();
    return isAr ? `${v} ${currencySymbol}` : `${currencySymbol} ${v}`;
  };

  const renderBundleCol = (bundle: Bundle, highlight: boolean) => {
    const price = getBundlePrice(prices, bundle.id, marketId);
    const bundleLinks = links
      .filter((l) => l.bundle_id === bundle.id)
      .sort((a, b) => a.position - b.position);
    const triggerLink = getLink(links, bundle.id, triggerService.id);

    return (
      <div
        className={`rounded-2xl border p-4 sm:p-5 flex flex-col ${
          highlight
            ? "border-primary/60 bg-gradient-to-b from-pastel-violet/30 to-card ring-2 ring-primary/30"
            : "border-border bg-card"
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg sm:text-xl font-bold">{isAr ? bundle.name_ar : bundle.name_en}</h3>
          {highlight && (
            <Badge className="bg-primary text-primary-foreground gap-1">
              <Sparkles className="h-3 w-3" />
              {isAr ? "ترقية" : "Upgrade"}
            </Badge>
          )}
        </div>

        {price && (
          <div className="mb-3">
            <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">
              {isAr ? "نطاق السعر" : "Price range"}
            </div>
            <div className="text-base sm:text-lg font-bold">
              {fmt(price.min_price_cents)}{" "}
              <span className="opacity-60 text-sm font-normal">—</span> {fmt(price.max_price_cents)}
            </div>
            {price.monthly_price_cents > 0 && (
              <div className="text-xs opacity-70 mt-0.5">
                + {fmt(price.monthly_price_cents)} {isAr ? "/شهر" : "/mo"}
              </div>
            )}
          </div>
        )}

        {/* Status of the trigger service in this bundle */}
        <div
          className={`rounded-lg p-2 text-xs mb-3 ${
            triggerLink?.inclusion_type === "included"
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : triggerLink?.inclusion_type === "optional"
                ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                : "bg-destructive/10 text-destructive"
          }`}
        >
          <span className="font-bold">{isAr ? triggerService.name_ar : triggerService.name_en}: </span>
          {triggerLink?.inclusion_type === "included" && (isAr ? "✓ مدمجة" : "✓ Included")}
          {triggerLink?.inclusion_type === "optional" && (isAr ? "+ إضافة اختيارية" : "+ Optional add-on")}
          {(!triggerLink || triggerLink.inclusion_type === "locked") && (isAr ? "🔒 مقفولة" : "🔒 Locked")}
        </div>

        <ul className="space-y-1.5 text-sm flex-1">
          {bundleLinks.slice(0, 7).map((l) => {
            const svc = services.find((s) => s.id === l.service_id);
            if (!svc) return null;
            const isTrigger = svc.id === triggerService.id;
            return (
              <li
                key={l.id}
                className={`flex items-start gap-2 ${
                  isTrigger ? "font-bold" : ""
                } ${l.inclusion_type === "locked" ? "opacity-50" : ""}`}
              >
                {l.inclusion_type === "included" && <Check className="h-4 w-4 shrink-0 mt-0.5 text-primary" />}
                {l.inclusion_type === "optional" && (
                  <span className="text-amber-600 shrink-0 mt-0.5">+</span>
                )}
                {l.inclusion_type === "locked" && <Lock className="h-3.5 w-3.5 shrink-0 mt-1 text-foreground/40" />}
                <span>{isAr ? svc.name_ar : svc.name_en}</span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <Lock className="h-5 w-5 text-primary" />
            {isAr ? "ترقية الباقة لفتح هذه الخدمة" : "Upgrade to unlock this service"}
          </DialogTitle>
          <DialogDescription className="text-sm">
            {isAr
              ? `خدمة "${triggerService.name_ar}" غير متاحة في باقتك الحالية. قارن وارقِ بسهولة.`
              : `"${triggerService.name_en}" isn't included in your current bundle. Compare and upgrade in one click.`}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-2">
          {renderBundleCol(currentBundle, false)}
          {renderBundleCol(targetBundle, true)}
        </div>

        {/* Price difference banner */}
        {(() => {
          const cur = getBundlePrice(prices, currentBundle.id, marketId);
          const tgt = getBundlePrice(prices, targetBundle.id, marketId);
          if (!cur || !tgt) return null;
          const diff = tgt.min_price_cents - cur.min_price_cents;
          if (diff <= 0) return null;
          return (
            <div className="mt-3 rounded-xl bg-primary/10 border border-primary/30 p-3 text-sm flex items-center gap-2">
              <ArrowUpCircle className="h-4 w-4 text-primary shrink-0" />
              <span>
                {isAr ? "الفرق في السعر يبدأ من" : "Price difference starts at"}{" "}
                <strong className="text-primary">{fmt(diff)}</strong>
              </span>
            </div>
          );
        })()}

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X className="h-4 w-4 me-1" />
            {isAr ? "إلغاء" : "Cancel"}
          </Button>
          <Button
            onClick={() => {
              onUpgrade(targetBundle);
              onOpenChange(false);
            }}
            className="gap-2"
          >
            <ArrowUpCircle className="h-4 w-4" />
            {isAr
              ? `ترقية إلى ${targetBundle.name_ar}`
              : `Upgrade to ${targetBundle.name_en}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
