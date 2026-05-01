import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Check, Sparkles, Globe, X, Star, Globe2, LayoutDashboard, Smartphone, Database } from "lucide-react";
import { usePricingData, findPrice, planFeatures } from "@/hooks/use-pricing-data";
import { EnterpriseCalculator } from "./EnterpriseCalculator";
import {
  useGeoMarket,
  setStoredMarket,
  getStoredMarket,
  type MarketCode,
} from "@/hooks/use-geo-market";

type Billing = "monthly" | "yearly";

const MARKET_CODE_MAP: Record<MarketCode, string> = {
  egypt: "eg",
  gcc: "gcc",
  international: "intl",
};

const REVERSE_MARKET_CODE_MAP: Record<string, MarketCode> = {
  eg: "egypt",
  gcc: "gcc",
  intl: "international",
};

export const Pricing = () => {
  const navigate = useNavigate();
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const { loading: pricingLoading, markets, plans, prices, features } = usePricingData();
  const [marketId, setMarketId] = useState<string>("");
  const [billing, setBilling] = useState<Billing>("monthly");
  const [serviceType, setServiceType] = useState<"website" | "web_app" | "mobile_app" | "dashboard_erp">("website");
  const [calcOpen, setCalcOpen] = useState(false);
  const geo = useGeoMarket();

  // Auto-select market based on stored choice or geo detection
  useEffect(() => {
    if (marketId || markets.length === 0) return;
    const stored = getStoredMarket();
    const targetMarketCode = stored
      ? MARKET_CODE_MAP[stored]
      : !geo.loading
        ? MARKET_CODE_MAP[geo.market]
        : null;
    if (!targetMarketCode) return;
    const match = markets.find((m) => m.code === targetMarketCode);
    if (match) setMarketId(match.id);
  }, [markets, geo.loading, geo.market, marketId]);

  // Listen to manual region changes from popup / other components
  useEffect(() => {
    const handler = () => {
      const stored = getStoredMarket();
      if (!stored) return;
      const code = MARKET_CODE_MAP[stored];
      const match = markets.find((m) => m.code === code);
      if (match) setMarketId(match.id);
    };
    window.addEventListener("storage", handler);
    window.addEventListener("wamdah:market-change", handler);
    return () => {
      window.removeEventListener("storage", handler);
      window.removeEventListener("wamdah:market-change", handler);
    };
  }, [markets]);

  const handleMarketSelect = (id: string) => {
    setMarketId(id);
    const m = markets.find((x) => x.id === id);
    if (m && REVERSE_MARKET_CODE_MAP[m.code]) {
      setStoredMarket(REVERSE_MARKET_CODE_MAP[m.code]);
    }
  };

  // Default-select the first enabled market once data loads
  const activeMarketId = marketId || markets[0]?.id || "";
  const currentMarket = markets.find((m) => m.id === activeMarketId);

  const formatAmount = (cents: number, applyYearly = false) => {
    if (!currentMarket) return "—";
    const price = cents / 100;
    const final = applyYearly && billing === "yearly" ? Math.round(price * 0.8) : price;
    const isUsd = currentMarket.currency === "USD";
    // In English, show ISO currency code (e.g. EGP) instead of localized symbol (ج.م)
    const symbol = isAr ? currentMarket.currency_symbol : currentMarket.currency;
    return isUsd
      ? `$${final.toLocaleString()}`
      : `${final.toLocaleString()} ${symbol}`;
  };

  const orderedPlans = useMemo(
    () =>
      [...plans]
        .filter((p) => (p.service_type ?? "website") === serviceType)
        .sort((a, b) => a.position - b.position),
    [plans, serviceType],
  );

  const handleCheckout = (
    planCode: string,
    _planName: string,
    monthlyCents: number,
    isCustom: boolean,
  ) => {
    if (isCustom) {
      setCalcOpen(true);
      return;
    }
    if (monthlyCents === 0) {
      const el = document.getElementById("contact");
      if (el) el.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const params = new URLSearchParams();
    if (currentMarket?.code) params.set("market", currentMarket.code);
    params.set("billing", billing);
    navigate(`/checkout/${planCode}?${params.toString()}`);
  };

  return (
    <section id="pricing" className="py-12 sm:py-20 lg:py-28 relative">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 h-60 sm:h-80 w-[90%] sm:w-[600px] rounded-full bg-secondary/30 blur-[120px]" />
      </div>

      <div className="container">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-10 max-w-2xl mx-auto">
          <div className="inline-flex items-center rounded-full bg-secondary px-4 sm:px-5 py-1.5 text-xs sm:text-sm font-semibold text-primary mb-4 sm:mb-5">
            {isAr ? "الأسعار" : "Pricing"}
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl mb-3 sm:mb-4">
            {isAr ? "باقات تدعم رحلتك" : "Plans built to support your journey"}
          </h2>
          <p className="text-base sm:text-lg text-foreground/70">
            {isAr
              ? "اختر نوع الخدمة، ثم سوقك وطريقة الدفع."
              : "Pick your service type, then your market and billing."}
          </p>
        </div>

        {/* Service type tabs */}
        <div className="flex justify-center mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-card flex-wrap justify-center">
            {([
              { key: "website", icon: Globe2, ar: "مواقع", en: "Websites" },
              { key: "web_app", icon: LayoutDashboard, ar: "أنظمة ويب", en: "Web Apps" },
              { key: "mobile_app", icon: Smartphone, ar: "تطبيقات موبايل", en: "Mobile Apps" },
              { key: "dashboard_erp", icon: Database, ar: "Dashboard / ERP", en: "Dashboard / ERP" },
            ] as const).map((s) => {
              const Icon = s.icon;
              const active = serviceType === s.key;
              return (
                <button
                  key={s.key}
                  onClick={() => setServiceType(s.key)}
                  className={`px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 ${
                    active
                      ? "bg-primary text-primary-foreground shadow-glow"
                      : "text-foreground/70 hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {isAr ? s.ar : s.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Market + Billing toggles */}
        {markets.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-center justify-center mb-10">
            <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-card flex-wrap justify-center">
              {markets.map((m) => (
                <button
                  key={m.id}
                  onClick={() => handleMarketSelect(m.id)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                    activeMarketId === m.id
                      ? "bg-primary text-primary-foreground shadow-glow"
                      : "text-foreground/70 hover:text-foreground"
                  }`}
                >
                  {isAr ? m.name_ar : m.name_en}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-card">
              <button
                onClick={() => setBilling("monthly")}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  billing === "monthly"
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "text-foreground/70 hover:text-foreground"
                }`}
              >
                {isAr ? "شهري" : "Monthly"}
              </button>
              <button
                onClick={() => setBilling("yearly")}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 ${
                  billing === "yearly"
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "text-foreground/70 hover:text-foreground"
                }`}
              >
                {isAr ? "سنوي" : "Yearly"}
                <span className="text-[10px] bg-accent text-accent-foreground px-1.5 py-0.5 rounded-full font-bold">
                  -20%
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Pricing cards */}
        {pricingLoading ? (
          <div className="text-center text-foreground/60 py-12">{isAr ? "جاري التحميل..." : "Loading..."}</div>
        ) : (
          <div className="grid md:grid-cols-3 gap-5 sm:gap-6 max-w-6xl mx-auto items-stretch">
            {orderedPlans.map((p) => {
              const price = findPrice(prices, p.id, activeMarketId);
              const feats = planFeatures(features, p.id);
              const isPopular = p.is_recommended;
              const isCustom = p.is_custom_pricing;
              const setupCents = price?.setup_amount_cents ?? 0;
              const monthlyCents = price?.monthly_amount_cents ?? 0;
              const planName = isAr ? p.name_ar : p.name_en;
              const planTagline = isAr ? p.tagline_ar : p.tagline_en;

              return (
                <div
                  key={p.id}
                  className={`relative flex flex-col rounded-3xl border transition-all duration-300 hover:-translate-y-1 ${
                    isPopular
                      ? "md:scale-105 md:-my-2 border-primary/40 shadow-elevate bg-gradient-to-b from-pastel-violet to-card ring-2 ring-primary/30"
                      : "border-border bg-card shadow-card hover:shadow-elevate"
                  }`}
                >
                  {isPopular && (
                    <div className="absolute -top-3 start-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-1 text-xs font-bold text-primary-foreground shadow-glow whitespace-nowrap">
                      <Star className="h-3 w-3 fill-current" />
                      {isAr ? "موصى به" : "Recommended"}
                    </div>
                  )}

                  <div className="p-6 sm:p-7 flex flex-col h-full">
                    <h3 className="text-xl sm:text-2xl">{planName}</h3>
                    {planTagline && <p className="text-xs font-semibold text-primary mt-1">{planTagline}</p>}

                    {/* Setup */}
                    <div className="rounded-2xl bg-muted/50 border border-border/50 p-4 mb-3 mt-5">
                      <div className="text-[11px] font-bold uppercase tracking-wider opacity-60 mb-1">
                        {isAr ? "الإعداد لمرة واحدة" : "One-Time Setup"}
                      </div>
                      <div className="flex items-baseline gap-1">
                        {isCustom ? (
                          <span className="text-2xl font-bold">{isAr ? "حسب الطلب" : "Custom"}</span>
                        ) : (
                          <>
                            <span className="text-xs opacity-60">{isAr ? "يبدأ من" : "Starting from"}</span>
                            <span className="text-2xl font-bold">{formatAmount(setupCents, false)}</span>
                          </>
                        )}
                      </div>
                      <div className="text-[11px] opacity-60 mt-1">
                        {isAr ? "بناء النظام كاملاً" : "Full system build"}
                      </div>
                    </div>

                    {/* Monthly (hidden when monthly is 0 and not custom) */}
                    {(isCustom || monthlyCents > 0) && (
                      <div className={`rounded-2xl p-4 mb-5 border ${isPopular ? "bg-primary/10 border-primary/30" : "bg-secondary/40 border-border/50"}`}>
                        <div className="text-[11px] font-bold uppercase tracking-wider opacity-60 mb-1">
                          {isAr ? "الإدارة الشهرية" : "Monthly Management"}
                        </div>
                        <div className="flex items-baseline gap-1">
                          {isCustom ? (
                            <span className="text-3xl sm:text-4xl font-bold">{isAr ? "حسب الطلب" : "Custom"}</span>
                          ) : (
                            <>
                              <span className="text-3xl sm:text-4xl font-bold">{formatAmount(monthlyCents, true)}</span>
                              <span className="opacity-70 text-sm">{isAr ? "/شهر" : "/month"}</span>
                            </>
                          )}
                        </div>
                        <div className="text-[11px] opacity-60 mt-1">
                          {isAr ? "تشغيل + تحسين + دعم" : "Operation + optimization + support"}
                        </div>
                      </div>
                    )}

                    {/* Features */}
                    <ul className="space-y-2 mb-6 flex-1">
                      {feats.map((f) => (
                        <li key={f.id} className="flex items-start gap-2 text-sm">
                          {f.included ? (
                            <Check className={`h-4 w-4 shrink-0 mt-0.5 ${isPopular ? "text-primary" : "text-primary/70"}`} />
                          ) : (
                            <X className="h-4 w-4 shrink-0 mt-0.5 text-foreground/30" />
                          )}
                          <span className={f.included ? "" : "opacity-50 line-through"}>
                            {isAr ? f.label_ar : f.label_en}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-col gap-2 mt-auto">
                      <Button
                        variant={isPopular ? "hero" : "glow"}
                        size="lg"
                        className="w-full"
                        onClick={() => {
                          const params = new URLSearchParams();
                          params.set("plan", p.code);
                          if (currentMarket?.code) params.set("market", currentMarket.code);
                          params.set("billing", billing);
                          navigate(`/request?${params.toString()}`);
                        }}
                      >
                        {isAr ? "اطلب الباقة وحدّد تفاصيلك" : "Request & customize"}
                      </Button>
                      {!isCustom && monthlyCents > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full"
                          onClick={() => handleCheckout(p.code, planName, monthlyCents, isCustom)}
                        >
                          {isAr
                            ? `أو ادفع مباشرة (${p.cta_label_ar || "اشترك"})`
                            : `Or pay directly (${p.cta_label_en || "Subscribe"})`}
                        </Button>
                      )}
                      {isCustom && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full"
                          onClick={() => setCalcOpen(true)}
                        >
                          {isAr ? "احسب السعر التقديري" : "Calculate estimate"}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Important notes */}
        <div className="mt-10 max-w-3xl mx-auto rounded-2xl border border-border bg-muted/30 p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-4 w-4 text-primary" />
            <h4 className="font-bold">{isAr ? "ملاحظات مهمة" : "Important Notes"}</h4>
          </div>
          <ul className="space-y-2 text-sm opacity-80">
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              <span>{isAr ? "ميزانية الإعلانات غير متضمنة في الأسعار." : "Ad spend is not included in pricing."}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              <span>{isAr ? "السعر النهائي يعتمد على حجم العمل ومتطلباته." : "Final pricing depends on business size and requirements."}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              <span>{isAr ? "جميع الأنظمة قابلة للتوسع وفقًا لنموك." : "All systems are scalable as you grow."}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-1">•</span>
              <span>
                <Globe className="inline h-3.5 w-3.5 me-1" />
                {isAr ? "الأسعار تتغير حسب السوق المختار من الأعلى." : "Prices update based on the selected market above."}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <EnterpriseCalculator open={calcOpen} onOpenChange={setCalcOpen} />
    </section>
  );
};
