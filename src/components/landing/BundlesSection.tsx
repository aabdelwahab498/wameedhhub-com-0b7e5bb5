import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bot,
  Check,
  Circle,
  CircleDot,
  Cog,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Lock,
  type LucideIcon,
  Megaphone,
  Plus,
  Smartphone,
  Sparkles,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { toast } from "@/hooks/use-toast";
import { useBundlesData, getLink, getBundlePrice, type Bundle, type BundleService } from "@/hooks/use-bundles-data";
import { usePricingData } from "@/hooks/use-pricing-data";
import { useGeoMarket, getStoredMarket, setStoredMarket, type MarketCode } from "@/hooks/use-geo-market";
import { BundleUpgradeDialog } from "./BundleUpgradeDialog";

// 🌍 Regional pricing multipliers — applied on top of a single canonical base price.
// Egypt = 0.5x, GCC = 1.5x, Global = 2.0x. Egypt's stored DB price is treated as the
// reference (i.e. base = EG_price / 0.5), which keeps EG numbers visually unchanged
// while scaling GCC and International proportionally.
const REGION_MULTIPLIER: Record<string, number> = { eg: 0.5, gcc: 1.5, intl: 2 };
const EG_BASE_MULTIPLIER = 0.5;
const EGP_PER_USD = 50; // matches the wizard's display rate

const ICONS: Record<string, LucideIcon> = {
  Globe,
  Bot,
  Megaphone,
  LayoutDashboard,
  Smartphone,
  Cog,
  GraduationCap,
};

const MARKET_CODE_MAP: Record<MarketCode, string> = {
  egypt: "eg",
  gcc: "gcc",
  international: "intl",
};

// Service codes considered "core systems" — user picks ONE in Growth (and a base in Enterprise).
const SYSTEM_CODES = new Set(["mobile_app", "web_app", "erp"]);

export const BundlesSection = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const navigate = useNavigate();
  const { loading, bundles, services, links, prices } = useBundlesData();
  const { markets } = usePricingData();
  const geo = useGeoMarket();

  const [marketId, setMarketId] = useState<string>("");
  const [activeBundleId, setActiveBundleId] = useState<string>("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<Set<string>>(new Set());
  // Map of bundleId -> chosen base system serviceId (for Growth: required pick; for Enterprise: primary)
  const [pickedSystemByBundle, setPickedSystemByBundle] = useState<Record<string, string>>({});
  // Map of bundleId -> set of additional system serviceIds (Enterprise only — extra add-ons)
  const [extraSystemsByBundle, setExtraSystemsByBundle] = useState<Record<string, Set<string>>>({});

  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [triggerService, setTriggerService] = useState<BundleService | null>(null);

  // pick market
  useEffect(() => {
    if (marketId || markets.length === 0) return;
    const stored = getStoredMarket();
    const code = stored ? MARKET_CODE_MAP[stored] : !geo.loading ? MARKET_CODE_MAP[geo.market] : null;
    const m = (code && markets.find((x) => x.code === code)) || markets[0];
    if (m) setMarketId(m.id);
  }, [markets, geo.loading, geo.market, marketId]);

  // pick recommended bundle by default
  useEffect(() => {
    if (activeBundleId || bundles.length === 0) return;
    const rec = bundles.find((b) => b.is_recommended) ?? bundles[0];
    setActiveBundleId(rec.id);
  }, [bundles, activeBundleId]);

  const activeBundle = useMemo(
    () => bundles.find((b) => b.id === activeBundleId) ?? null,
    [bundles, activeBundleId],
  );
  const market = useMemo(() => markets.find((m) => m.id === marketId), [markets, marketId]);
  const currencySymbol = market ? (isAr ? market.currency_symbol : market.currency) : "";

  // Smart recommendation — based on selected services
  const smartRecommendation = useMemo<Bundle | null>(() => {
    if (selectedServiceIds.size === 0 || bundles.length === 0) return null;
    // Find lowest tier bundle that has all selected services as included or optional
    const sorted = [...bundles].sort((a, b) => a.tier_rank - b.tier_rank);
    for (const b of sorted) {
      const ok = Array.from(selectedServiceIds).every((sid) => {
        const link = getLink(links, b.id, sid);
        return link && link.inclusion_type !== "locked";
      });
      if (ok) return b;
    }
    return sorted[sorted.length - 1] ?? null;
  }, [selectedServiceIds, bundles, links]);

  const fmt = (cents: number) => {
    const v = Math.round(cents / 100).toLocaleString();
    return isAr ? `${v} ${currencySymbol}` : `${currencySymbol} ${v}`;
  };

  // Derive a region-adjusted price by treating Egypt's DB row as the canonical reference.
  // base_cents (in EGP cents) = EG_cents / 0.5. Then for the active market we apply
  // its multiplier and convert to USD when needed.
  const derivePrice = (bundleId: string) => {
    const egMarket = markets.find((m) => m.code === "eg");
    if (!egMarket || !market) return null;
    const egPrice = getBundlePrice(prices, bundleId, egMarket.id);
    if (!egPrice) return null;
    const mult = REGION_MULTIPLIER[market.code] ?? 1;
    const inEgp = (egpCents: number) => Math.round((egpCents / EG_BASE_MULTIPLIER) * mult);
    const inMarketCurrency = (egpCents: number) => {
      const adjustedEgp = inEgp(egpCents);
      // Egypt stays in EGP; GCC + International display in USD.
      if (market.currency === "EGP") return adjustedEgp;
      return Math.round(adjustedEgp / EGP_PER_USD);
    };
    return {
      min_price_cents: inMarketCurrency(egPrice.min_price_cents),
      max_price_cents: inMarketCurrency(egPrice.max_price_cents),
      monthly_price_cents: inMarketCurrency(egPrice.monthly_price_cents),
    };
  };

  // Region selector chips — Egypt / Gulf / Global with currency badge.
  const REGION_LABELS: Record<string, { ar: string; en: string; flag: string; storedAs: MarketCode }> = {
    eg: { ar: "مصر", en: "Egypt", flag: "🇪🇬", storedAs: "egypt" },
    gcc: { ar: "الخليج", en: "Gulf", flag: "🌙", storedAs: "gcc" },
    intl: { ar: "دولي", en: "Global", flag: "🌍", storedAs: "international" },
  };

  const handleMarketSelect = (m: typeof markets[number]) => {
    setMarketId(m.id);
    const stored = REGION_LABELS[m.code]?.storedAs;
    if (stored) setStoredMarket(stored);
  };

  // Adjusted prices for the active market — used by the upgrade dialog so its
  // comparison reflects the same regional multipliers as the main cards.
  const adjustedPrices = useMemo(() => {
    if (!market) return prices;
    return bundles
      .map((b) => {
        const d = derivePrice(b.id);
        if (!d) return null;
        return {
          id: `derived-${b.id}-${market.id}`,
          bundle_id: b.id,
          market_id: market.id,
          ...d,
        };
      })
      .filter(Boolean) as typeof prices;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundles, prices, markets, market?.id]);



  const handleServiceClick = (svc: BundleService) => {
    if (!activeBundle) return;
    const link = getLink(links, activeBundle.id, svc.id);
    if (!link || link.inclusion_type === "locked") {
      // Open upgrade comparison modal
      setTriggerService(svc);
      setUpgradeOpen(true);
      return;
    }
    if (link.inclusion_type === "included") return; // included-by-default, not toggleable

    const isSystem = SYSTEM_CODES.has(svc.code);
    const bundleCode = activeBundle.code;

    if (isSystem) {
      const currentPicked = pickedSystemByBundle[activeBundle.id];
      if (bundleCode === "growth") {
        // Growth = exactly ONE system. Click toggles or replaces.
        setPickedSystemByBundle((prev) => ({
          ...prev,
          [activeBundle.id]: prev[activeBundle.id] === svc.id ? "" : svc.id,
        }));
        return;
      }
      if (bundleCode === "enterprise") {
        // Enterprise: first system click = base; further system clicks toggle as extras.
        if (!currentPicked) {
          setPickedSystemByBundle((prev) => ({ ...prev, [activeBundle.id]: svc.id }));
          return;
        }
        if (currentPicked === svc.id) {
          // Unpicking the base — promote first extra to base if any
          const extras = extraSystemsByBundle[activeBundle.id] ?? new Set<string>();
          const first = extras.values().next().value as string | undefined;
          setPickedSystemByBundle((prev) => ({ ...prev, [activeBundle.id]: first ?? "" }));
          if (first) {
            setExtraSystemsByBundle((prev) => {
              const next = { ...prev };
              const s = new Set<string>(next[activeBundle.id] ?? []);
              s.delete(first);
              next[activeBundle.id] = s;
              return next;
            });
          }
          return;
        }
        // Toggle extra
        setExtraSystemsByBundle((prev) => {
          const next = { ...prev };
          const s = new Set<string>(next[activeBundle.id] ?? []);
          if (s.has(svc.id)) s.delete(svc.id);
          else s.add(svc.id);
          next[activeBundle.id] = s;
          return next;
        });
        return;
      }
    }

    // Non-system optional (e.g., courses) — simple multi-select
    setSelectedServiceIds((prev) => {
      const next = new Set(prev);
      if (next.has(svc.id)) next.delete(svc.id);
      else next.add(svc.id);
      return next;
    });
  };

  // Map bundle service code → wizard ServiceKey
  const SERVICE_CODE_TO_WIZARD: Record<string, string> = {
    website: "website",
    chatbot: "chatbot",
    ads: "ads",
    mobile_app: "mobileapp",
    web_app: "webapp",
    erp: "custom",
    courses: "courses",
  };

  const handleProceed = () => {
    if (!activeBundle) return;
    const planMap: Record<string, string> = {
      starter: "starter",
      growth: "growth",
      enterprise: "enterprise",
    };
    const planCode = planMap[activeBundle.code] ?? "growth";
    const marketCode = market?.code ?? "eg";

    // Build the services list from what the user actually configured in this bundle.
    const includedSvcCodes = links
      .filter((l) => l.bundle_id === activeBundle.id && l.inclusion_type === "included")
      .map((l) => services.find((s) => s.id === l.service_id)?.code)
      .filter(Boolean) as string[];

    const pickedSysId = pickedSystemByBundle[activeBundle.id];
    const pickedSysCode = pickedSysId ? services.find((s) => s.id === pickedSysId)?.code : undefined;

    const extras = extraSystemsByBundle[activeBundle.id] ?? new Set<string>();
    const extraCodes = Array.from(extras)
      .map((id) => services.find((s) => s.id === id)?.code)
      .filter(Boolean) as string[];

    const optionalCodes = Array.from(selectedServiceIds)
      .map((id) => services.find((s) => s.id === id)?.code)
      .filter(Boolean) as string[];

    const allCodes = [
      ...includedSvcCodes,
      ...(pickedSysCode ? [pickedSysCode] : []),
      ...extraCodes,
      ...optionalCodes,
    ];
    const wizardKeys = Array.from(
      new Set(allCodes.map((c) => SERVICE_CODE_TO_WIZARD[c]).filter(Boolean)),
    );

    const requiredWizardKeys = Array.from(
      new Set(includedSvcCodes.map((c) => SERVICE_CODE_TO_WIZARD[c]).filter(Boolean)),
    );

    const params = new URLSearchParams({
      plan: planCode,
      market: marketCode,
      bundle: activeBundle.code,
    });
    if (wizardKeys.length) params.set("services", wizardKeys.join(","));
    if (requiredWizardKeys.length) params.set("required", requiredWizardKeys.join(","));
    navigate(`/request?${params.toString()}`);
  };

  if (loading) {
    return (
      <section id="bundles" className="py-12 sm:py-20">
        <div className="container text-center text-foreground/60">
          {isAr ? "جاري تحميل الباقات..." : "Loading bundles..."}
        </div>
      </section>
    );
  }

  if (bundles.length === 0) return null;

  return (
    <section id="bundles" className="py-12 sm:py-20 lg:py-28">
      <div className="container">
        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
          <Badge className="bg-primary/10 text-primary hover:bg-primary/15 mb-3 gap-1">
            <Sparkles className="h-3 w-3" />
            {isAr ? "جديد" : "New"}
          </Badge>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl mb-3">
            {isAr ? "باقات شاملة بأسعار ذكية" : "Smart bundled packages"}
          </h2>
          <p className="text-foreground/70 text-sm sm:text-base">
            {isAr
              ? "اختر باقة تجمع كل الخدمات اللي محتاجها في حزمة واحدة بسعر أوفر."
              : "Pick one bundle that combines everything you need at a better price."}
          </p>
        </div>

        {/* 🌍 Region/market selector — matches the wizard chip design */}
        <div className="mb-6 sm:mb-8 mx-auto max-w-3xl flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-border bg-card/60 px-4 py-3">
          <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background p-1 order-2 sm:order-1">
            {markets
              .filter((m) => REGION_LABELS[m.code])
              .map((m) => {
                const active = m.id === marketId;
                const label = REGION_LABELS[m.code];
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleMarketSelect(m)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                      active
                        ? "bg-primary text-primary-foreground shadow-glow"
                        : "text-foreground/70 hover:text-foreground"
                    }`}
                  >
                    <span>{label.flag}</span>
                    <span>{isAr ? label.ar : label.en}</span>
                    <span className={`text-[10px] ${active ? "opacity-90" : "opacity-60"}`}>
                      {m.currency}
                    </span>
                  </button>
                );
              })}
          </div>
          <div className="text-xs text-foreground/70 flex items-center gap-2 order-1 sm:order-2">
            <span>🌍</span>
            <span>
              {isAr
                ? "اختر سوقك لعرض الأسعار بعملتك:"
                : "Pick your region to see prices in your currency:"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-8">
          {bundles.map((b) => {
            const active = b.id === activeBundleId;
            return (
              <button
                key={b.id}
                onClick={() => setActiveBundleId(b.id)}
                className={`relative px-4 sm:px-5 py-2 sm:py-2.5 rounded-full text-sm font-bold transition-all ${
                  active
                    ? "bg-primary text-primary-foreground shadow-elevate"
                    : "bg-card border border-border hover:border-primary/40"
                }`}
              >
                {isAr ? b.name_ar : b.name_en}
                {b.is_recommended && (
                  <span className="absolute -top-2 -end-2 bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                    🔥
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bundle cards grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {bundles.map((bundle) => {
            const price = derivePrice(bundle.id);
            const isActive = bundle.id === activeBundleId;
            const bundleLinks = links
              .filter((l) => l.bundle_id === bundle.id)
              .sort((a, b) => a.position - b.position);

            return (
              <article
                key={bundle.id}
                className={`relative rounded-3xl border p-5 sm:p-6 flex flex-col transition-all ${
                  isActive
                    ? "border-primary bg-gradient-to-b from-pastel-violet/40 to-card ring-2 ring-primary/30 shadow-elevate"
                    : "border-border bg-card hover:border-primary/30"
                }`}
              >
                {/* Badge */}
                {bundle.badge_en && (
                  <div className="absolute -top-3 start-1/2 -translate-x-1/2 rtl:translate-x-1/2">
                    <Badge
                      className={
                        bundle.is_recommended
                          ? "bg-amber-500 text-white shadow-md"
                          : "bg-primary/10 text-primary border border-primary/30"
                      }
                    >
                      {bundle.is_recommended && <Star className="h-3 w-3 me-1 fill-current" />}
                      {isAr ? bundle.badge_ar : bundle.badge_en}
                    </Badge>
                  </div>
                )}

                <h3 className="text-xl sm:text-2xl font-bold mt-2">{isAr ? bundle.name_ar : bundle.name_en}</h3>
                {bundle.tagline_en && (
                  <p className="text-xs font-semibold text-primary mt-1">
                    {isAr ? bundle.tagline_ar : bundle.tagline_en}
                  </p>
                )}
                {bundle.description_en && (
                  <p className="text-sm text-foreground/70 mt-2">
                    {isAr ? bundle.description_ar : bundle.description_en}
                  </p>
                )}

                {/* Price */}
                {price && (
                  <div className="my-4 rounded-xl bg-muted/40 border border-border/50 p-3">
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                      {isAr ? "نطاق السعر" : "Price range"}
                    </div>
                    <div className="text-lg sm:text-xl font-bold mt-0.5">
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

                {/* Services list */}
                <ul className="space-y-2 flex-1">
                  {bundleLinks.map((link) => {
                    const svc = services.find((s) => s.id === link.service_id);
                    if (!svc) return null;
                    const Icon = ICONS[svc.icon ?? "Globe"] ?? Globe;
                    const isLocked = link.inclusion_type === "locked";
                    const isOptional = link.inclusion_type === "optional";
                    const isIncluded = link.inclusion_type === "included";
                    const isSystem = SYSTEM_CODES.has(svc.code);
                    const pickedSystem = pickedSystemByBundle[bundle.id];
                    const extras = extraSystemsByBundle[bundle.id] ?? new Set<string>();

                    // Determine selection state for visual feedback
                    let isSelected = false;
                    let systemBadge: "base" | "extra" | null = null;
                    if (isActive) {
                      if (isSystem) {
                        if (pickedSystem === svc.id) {
                          isSelected = true;
                          systemBadge = "base";
                        } else if (extras.has(svc.id)) {
                          isSelected = true;
                          systemBadge = "extra";
                        }
                      } else if (selectedServiceIds.has(svc.id)) {
                        isSelected = true;
                      }
                    }

                    const clickable = isActive && !isIncluded;

                    // Choose left-icon
                    let leftIcon: JSX.Element;
                    if (isLocked) {
                      leftIcon = <Lock className="h-4 w-4 text-foreground/40" />;
                    } else if (isOptional && isSystem) {
                      leftIcon = isSelected ? (
                        <CircleDot className="h-4 w-4 text-primary" />
                      ) : (
                        <Circle className="h-4 w-4 text-foreground/40" />
                      );
                    } else if (isOptional) {
                      leftIcon = <Plus className="h-4 w-4 text-amber-600" />;
                    } else {
                      leftIcon = <Check className="h-4 w-4 text-primary" />;
                    }

                    return (
                      <li
                        key={link.id}
                        onClick={() => clickable && handleServiceClick(svc)}
                        className={`group flex items-start gap-2 rounded-lg p-2 text-sm transition-colors ${
                          clickable ? "cursor-pointer" : ""
                        } ${
                          isLocked
                            ? "opacity-60 hover:bg-destructive/5"
                            : isOptional
                              ? "hover:bg-amber-500/5"
                              : ""
                        } ${isSelected ? "bg-primary/10 ring-1 ring-primary/40" : ""}`}
                      >
                        <span className="shrink-0 mt-0.5">{leftIcon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Icon className="h-3.5 w-3.5 opacity-60" />
                            <span className={`font-semibold ${isLocked ? "line-through" : ""}`}>
                              {isAr ? svc.name_ar : svc.name_en}
                            </span>
                            {isOptional && isSystem && bundle.code === "growth" && !isSelected && (
                              <span className="text-[10px] font-bold text-primary bg-primary/10 rounded px-1.5 py-0.5">
                                {isAr ? "اختر واحد" : "Pick one"}
                              </span>
                            )}
                            {systemBadge === "base" && (
                              <span className="text-[10px] font-bold text-primary bg-primary/15 rounded px-1.5 py-0.5">
                                {isAr ? "أساسي" : "Base"}
                              </span>
                            )}
                            {systemBadge === "extra" && (
                              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-500/15 rounded px-1.5 py-0.5">
                                {isAr ? "إضافة" : "Add-on"}
                              </span>
                            )}
                            {isOptional && !isSystem && !isSelected && (
                              <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-500/15 rounded px-1.5 py-0.5">
                                {isAr ? "اختياري" : "Optional"}
                              </span>
                            )}
                            {isLocked && (
                              <span className="text-[10px] font-bold text-destructive bg-destructive/10 rounded px-1.5 py-0.5">
                                {isAr ? "🔒 مقفول" : "🔒 Locked"}
                              </span>
                            )}
                          </div>
                          {(link.notes_en || link.notes_ar) && (
                            <p className="text-[11px] opacity-70 mt-0.5">
                              {isAr ? link.notes_ar : link.notes_en}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Starter upsell hint */}
                {isActive && bundle.code === "starter" && (
                  <div className="mt-3 rounded-lg bg-amber-500/10 border border-amber-500/30 p-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      {isAr
                        ? "محتاج تطبيق موبايل أو ويب أو داشبورد؟ شوف الباقة الاحترافية."
                        : "Need a Mobile App, Web App, or Dashboard? Check out the Pro bundle."}
                    </span>
                  </div>
                )}

                {/* Growth required-pick hint */}
                {isActive && bundle.code === "growth" && !pickedSystemByBundle[bundle.id] && (
                  <div className="mt-3 rounded-lg bg-primary/10 border border-primary/30 p-2.5 text-xs text-primary flex items-start gap-2">
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>
                      {isAr
                        ? "اختر نظامك الأساسي: تطبيق موبايل، تطبيق ويب، أو داشبورد."
                        : "Pick your core system: Mobile App, Web App, or Dashboard."}
                    </span>
                  </div>
                )}

                {/* CTA */}
                <Button
                  onClick={() => {
                    setActiveBundleId(bundle.id);
                    if (isActive) handleProceed();
                  }}
                  disabled={isActive && bundle.code === "growth" && !pickedSystemByBundle[bundle.id]}
                  className="mt-5 w-full"
                  variant={isActive ? "default" : "outline"}
                >
                  {isActive
                    ? isAr
                      ? "احجز هذه الباقة"
                      : "Choose this bundle"
                    : isAr
                      ? "اختر هذه الباقة"
                      : "Select this bundle"}
                </Button>
              </article>
            );
          })}
        </div>

        {/* Smart recommendation */}
        {smartRecommendation && activeBundle && smartRecommendation.id !== activeBundle.id && (
          <div className="mt-8 max-w-2xl mx-auto rounded-2xl bg-gradient-to-r from-primary/15 to-primary/5 border border-primary/30 p-4 sm:p-5 flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-bold">
                {isAr
                  ? `بناءً على اختياراتك، ${smartRecommendation.name_ar} هي الأنسب لك`
                  : `Based on your selections, ${smartRecommendation.name_en} is the best fit for you`}
              </p>
              <p className="text-xs opacity-70 mt-1">
                {isAr
                  ? "تشمل كل الخدمات اللي اخترتها بسعر أوفر."
                  : "Includes all the services you selected at a better price."}
              </p>
            </div>
            <Button size="sm" onClick={() => setActiveBundleId(smartRecommendation.id)}>
              {isAr ? "اعرض" : "View"}
            </Button>
          </div>
        )}
      </div>

      <BundleUpgradeDialog
        open={upgradeOpen}
        onOpenChange={setUpgradeOpen}
        currentBundle={activeBundle}
        triggerService={triggerService}
        bundles={bundles}
        services={services}
        links={links}
        prices={adjustedPrices}
        marketId={marketId}
        currencySymbol={currencySymbol}
        onUpgrade={(b) => {
          setActiveBundleId(b.id);
          toast({
            title: isAr ? "تم تحديث الباقة" : "Bundle upgraded",
            description: isAr ? `${b.name_ar} مفعّلة الآن.` : `${b.name_en} is now active.`,
          });
        }}
      />
    </section>
  );
};
