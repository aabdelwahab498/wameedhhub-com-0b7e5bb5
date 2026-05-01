import { useMemo } from "react";
import { Check, Sparkles, Star } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  usePricingData,
  findPrice,
  planFeatures,
  type PricingPlan,
} from "@/hooks/use-pricing-data";

export type SummaryServiceType = "website" | "web_app" | "mobile_app" | "dashboard_erp";
export type SummaryTier = "starter" | "growth" | "enterprise";

interface PlanFeaturesSummaryProps {
  /** DB service_type to filter plans by */
  serviceType: SummaryServiceType;
  /** Plan code (starter / growth / enterprise) */
  tier: SummaryTier;
  /** Market code (eg / gcc / intl). If absent, falls back to first market. */
  marketCode?: string;
  /** Display style — `card` for inline panels, `compact` for sidebars */
  variant?: "card" | "compact";
  /** Optional title override */
  title?: string;
}

/**
 * A reusable summary panel that shows the key features included in the
 * selected plan + the live price for the selected market. Pulled from the
 * same `pricing_*` tables used by the public Pricing section, so admins
 * editing prices/features see the changes everywhere immediately.
 */
export const PlanFeaturesSummary = ({
  serviceType,
  tier,
  marketCode,
  variant = "card",
  title,
}: PlanFeaturesSummaryProps) => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const { loading, plans, prices, features, markets } = usePricingData();

  const market = useMemo(() => {
    if (marketCode) return markets.find((m) => m.code === marketCode) ?? markets[0];
    return markets[0];
  }, [markets, marketCode]);

  const plan: PricingPlan | undefined = useMemo(
    () =>
      plans.find(
        (p) =>
          (p.service_type ?? "website") === serviceType &&
          // tier maps directly to a plan code suffix (starter/growth/enterprise)
          (p.code === tier ||
            p.code.endsWith(`_${tier}`) ||
            p.code.endsWith(tier)),
      ),
    [plans, serviceType, tier],
  );

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 text-sm text-foreground/60">
        {isAr ? "جاري تحميل تفاصيل الباقة…" : "Loading plan details…"}
      </div>
    );
  }

  if (!plan || !market) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 text-sm text-foreground/60">
        {isAr ? "لم يتم العثور على تفاصيل الباقة." : "Plan details not found."}
      </div>
    );
  }

  const price = findPrice(prices, plan.id, market.id);
  const setupCents = price?.setup_amount_cents ?? 0;
  const monthlyCents = price?.monthly_amount_cents ?? 0;
  const planName = isAr ? plan.name_ar : plan.name_en;
  const planTagline = isAr ? plan.tagline_ar : plan.tagline_en;
  const feats = planFeatures(features, plan.id);
  const isPopular = plan.is_recommended;
  const isCustom = plan.is_custom_pricing;

  const formatAmount = (cents: number) => {
    const v = cents / 100;
    const isUsd = market.currency === "USD";
    const symbol = isAr ? market.currency_symbol : market.currency;
    return isUsd ? `$${v.toLocaleString()}` : `${v.toLocaleString()} ${symbol}`;
  };

  const headerTitle =
    title ??
    (isAr
      ? `ملخص الباقة المختارة`
      : `Your selected plan`);

  return (
    <div
      className={`relative rounded-2xl border ${
        isPopular
          ? "border-primary/40 bg-gradient-to-b from-pastel-violet/40 to-card ring-1 ring-primary/20"
          : "border-border bg-card"
      } shadow-card`}
    >
      <div className={variant === "compact" ? "p-4" : "p-5 sm:p-6"}>
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="text-xs font-bold uppercase tracking-wider opacity-70">
            {headerTitle}
          </span>
          {isPopular && (
            <span className="ms-auto inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
              <Star className="h-2.5 w-2.5 fill-current" />
              {isAr ? "موصى به" : "Recommended"}
            </span>
          )}
        </div>

        {/* Plan name + tagline */}
        <h3 className={variant === "compact" ? "text-lg font-bold" : "text-xl sm:text-2xl font-bold"}>
          {planName}
        </h3>
        {planTagline && (
          <p className="text-xs font-semibold text-primary mt-0.5 mb-3">{planTagline}</p>
        )}

        {/* Price */}
        <div className="rounded-xl bg-muted/40 border border-border/50 p-3 mb-4">
          <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-0.5">
            {isAr ? "الإعداد لمرة واحدة" : "One-Time Setup"}
          </div>
          <div className="flex items-baseline gap-1">
            {isCustom ? (
              <span className="text-xl font-bold">{isAr ? "حسب الطلب" : "Custom"}</span>
            ) : (
              <>
                <span className="text-[11px] opacity-60">{isAr ? "يبدأ من" : "From"}</span>
                <span className="text-xl sm:text-2xl font-bold">{formatAmount(setupCents)}</span>
              </>
            )}
          </div>
          {monthlyCents > 0 && !isCustom && (
            <div className="mt-2 pt-2 border-t border-border/40 flex items-baseline gap-1">
              <span className="text-[11px] opacity-60">{isAr ? "شهري:" : "Monthly:"}</span>
              <span className="text-sm font-semibold">{formatAmount(monthlyCents)}</span>
              <span className="text-[10px] opacity-60">{isAr ? "/شهر" : "/mo"}</span>
            </div>
          )}
        </div>

        {/* Features */}
        <div className="text-[10px] font-bold uppercase tracking-wider opacity-70 mb-2">
          {isAr ? "أهم الميزات" : "Key features"}
        </div>
        <ul className="space-y-1.5">
          {feats.length === 0 && (
            <li className="text-xs text-foreground/60">
              {isAr ? "لا توجد ميزات مدرجة بعد." : "No features listed yet."}
            </li>
          )}
          {feats.map((f) => (
            <li key={f.id} className="flex items-start gap-2 text-sm">
              <Check className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
              <span className={f.included ? "" : "opacity-50 line-through"}>
                {isAr ? f.label_ar : f.label_en}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
