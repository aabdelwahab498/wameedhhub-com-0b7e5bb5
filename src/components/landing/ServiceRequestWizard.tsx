import * as React from "react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { useI18n } from "@/lib/i18n";
import {
  useGeoMarket,
  setStoredMarket,
  getStoredMarket,
  type MarketCode,
} from "@/hooks/use-geo-market";
import { usePricingData, findPrice } from "@/hooks/use-pricing-data";
import { PlanFeaturesSummary } from "@/components/landing/PlanFeaturesSummary";
import {
  Megaphone,
  Bot,
  Globe,
  Smartphone,
  Cog,
  GraduationCap,
  Check,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CreditCard,
  PartyPopper,
  Target,
  Package as PackageIcon,
  Palette,
  Settings2,
  Clock,
  MessageCircle,
  Gift,
  Briefcase,
  LayoutDashboard,
  Lock,
  ArrowUpCircle,
  Users,
} from "lucide-react";

type ServiceKey = "ads" | "chatbot" | "website" | "webapp" | "mobileapp" | "custom" | "courses";
type Lang = "en" | "ar";
type TierKey = "basic" | "pro" | "premium";

// Plan codes used as a single source of truth (matches `pricing_plans.code` in DB).
type PlanCode = "starter" | "growth" | "enterprise";

// Maps the wizard's tier keys to the DB plan codes so we can pull live prices
// from `pricing_market_prices` instead of hard-coding them.
const TIER_TO_PLAN_CODE: Record<TierKey, PlanCode> = {
  basic: "starter",
  pro: "growth",
  premium: "enterprise",
};

interface ServiceDef {
  key: ServiceKey;
  title: { en: string; ar: string };
  desc: { en: string; ar: string };
  icon: React.ComponentType<{ className?: string }>;
  basePrice: number; // USD — fallback for ad-hoc services that don't map to a plan
  // When true, this service uses the live plan pricing from the DB
  // (Starter / Growth / Enterprise) instead of the basePrice × multiplier formula.
  usesPlanPricing?: boolean;
  // Optional DB pricing_plans.service_type filter so we pick the right Starter/Growth/Enterprise
  // (e.g. website vs web_app vs mobile_app — they all share the same tier codes).
  planServiceType?: "website" | "web_app" | "mobile_app" | "dashboard_erp";
}

const SERVICES: ServiceDef[] = [
  {
    key: "ads",
    title: { en: "Ads (Facebook / Instagram)", ar: "إعلانات (فيسبوك / إنستجرام)" },
    desc: { en: "Performance campaigns that bring real customers.", ar: "حملات إعلانية تجيب عملاء حقيقيين." },
    icon: Megaphone,
    basePrice: 350,
  },
  {
    key: "chatbot",
    title: { en: "Chatbot", ar: "شات بوت" },
    desc: { en: "Automated conversations that qualify and convert.", ar: "محادثات أوتوماتيكية بتأهّل العملاء وتحوّلهم لمبيعات." },
    icon: Bot,
    basePrice: 450,
  },
  {
    key: "website",
    title: { en: "Website Development", ar: "تصميم وتطوير المواقع" },
    desc: { en: "Modern, fast, conversion-focused websites.", ar: "مواقع حديثة وسريعة ومُعدّة للتحويل." },
    icon: Globe,
    basePrice: 800,
    usesPlanPricing: true,
    planServiceType: "website",
  },
  {
    key: "webapp",
    title: { en: "Web Application", ar: "تطبيق ويب" },
    desc: { en: "Dashboards, SaaS & internal tools that scale with you.", ar: "أنظمة ويب ولوحات تحكم وSaaS بتكبر مع نشاطك." },
    icon: LayoutDashboard,
    basePrice: 1500,
    usesPlanPricing: true,
    planServiceType: "web_app",
  },
  {
    key: "mobileapp",
    title: { en: "Mobile Application", ar: "تطبيق موبايل" },
    desc: { en: "Native-quality iOS & Android apps built for growth.", ar: "تطبيقات iOS و Android باحترافية عالية ومُعدّة للنمو." },
    icon: Smartphone,
    basePrice: 2000,
    usesPlanPricing: true,
    planServiceType: "mobile_app",
  },
  {
    key: "custom",
    title: { en: "Custom Systems / Dashboard / ERP", ar: "أنظمة مخصصة / داشبورد / ERP" },
    desc: { en: "Internal dashboards, ERP & tailored tools for HR, sales & finance.", ar: "لوحات تحكم داخلية وأنظمة ERP وأدوات مخصصة لإدارة الموارد والمبيعات والمالية." },
    icon: Cog,
    basePrice: 1500,
    usesPlanPricing: true,
    planServiceType: "dashboard_erp",
  },
  {
    key: "courses",
    title: { en: "Courses", ar: "كورسات" },
    desc: { en: "Structured learning to master a skill end-to-end.", ar: "تعلّم منظّم يخليك تتقن مهارة من الصفر للاحتراف." },
    icon: GraduationCap,
    basePrice: 199,
  },
];

interface PackageDef {
  key: "basic" | "pro" | "premium";
  name: { en: string; ar: string };
  multiplier: number;
  features: { en: string; ar: string }[];
  highlight?: boolean;
}

const PACKAGES: PackageDef[] = [
  {
    key: "basic",
    name: { en: "Basic", ar: "أساسي" },
    multiplier: 1,
    features: [
      { en: "Core delivery", ar: "تسليم أساسي" },
      { en: "Email support", ar: "دعم عبر الإيميل" },
      { en: "1 revision", ar: "تعديل واحد" },
    ],
  },
  {
    key: "pro",
    name: { en: "Pro", ar: "احترافي" },
    multiplier: 1.8,
    features: [
      { en: "Everything in Basic", ar: "كل مزايا الأساسي" },
      { en: "Priority support", ar: "دعم بأولوية" },
      { en: "3 revisions", ar: "٣ تعديلات" },
      { en: "Strategy call", ar: "جلسة استراتيجية" },
    ],
    highlight: true,
  },
  {
    key: "premium",
    name: { en: "Premium", ar: "بريميوم" },
    multiplier: 3,
    features: [
      { en: "Everything in Pro", ar: "كل مزايا الاحترافي" },
      { en: "Dedicated manager", ar: "مدير حساب مخصص" },
      { en: "Unlimited revisions", ar: "تعديلات غير محدودة" },
      { en: "Performance reporting", ar: "تقارير أداء" },
    ],
  },
];

// Market-based pricing: base prices are in USD, then converted per market.
interface MarketDef {
  code: MarketCode;
  name: { en: string; ar: string };
  flag: string;
  currency: string;
  symbol: string;
  rate: number; // multiplier applied to base USD price
}
const MARKETS: MarketDef[] = [
  { code: "egypt",         name: { en: "Egypt",         ar: "مصر" },     flag: "🇪🇬", currency: "EGP", symbol: "ج.م", rate: 50 },
  { code: "gcc",           name: { en: "GCC",           ar: "الخليج" },  flag: "🌙", currency: "USD", symbol: "$",   rate: 1 },
  { code: "international", name: { en: "International", ar: "دولي" },    flag: "🌍", currency: "USD", symbol: "$",   rate: 1.3 },
];

const userInfoSchema = z.object({
  name: z.string().trim().min(2).max(200),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(5).max(40),
  whatsapp: z.string().trim().min(5).max(40),
});

type DynamicAnswers = Record<string, string>;

const COLOR_PALETTE: { name: { en: string; ar: string }; value: string }[] = [
  { name: { en: "Royal Blue", ar: "أزرق ملكي" }, value: "#1E40AF" },
  { name: { en: "Sky Blue", ar: "أزرق سماوي" }, value: "#0EA5E9" },
  { name: { en: "Teal", ar: "تركوازي" }, value: "#0D9488" },
  { name: { en: "Emerald", ar: "أخضر زمردي" }, value: "#059669" },
  { name: { en: "Lime", ar: "أخضر ليموني" }, value: "#65A30D" },
  { name: { en: "Amber", ar: "كهرماني" }, value: "#D97706" },
  { name: { en: "Orange", ar: "برتقالي" }, value: "#EA580C" },
  { name: { en: "Red", ar: "أحمر" }, value: "#DC2626" },
  { name: { en: "Rose", ar: "وردي" }, value: "#E11D48" },
  { name: { en: "Pink", ar: "زهري" }, value: "#DB2777" },
  { name: { en: "Fuchsia", ar: "فوشيا" }, value: "#C026D3" },
  { name: { en: "Purple", ar: "بنفسجي" }, value: "#7C3AED" },
  { name: { en: "Indigo", ar: "نيلي" }, value: "#4F46E5" },
  { name: { en: "Slate", ar: "رمادي مزرق" }, value: "#475569" },
  { name: { en: "Stone", ar: "حجري" }, value: "#78716C" },
  { name: { en: "Black", ar: "أسود" }, value: "#111827" },
  { name: { en: "Gold", ar: "ذهبي" }, value: "#CA8A04" },
  { name: { en: "Bronze", ar: "برونزي" }, value: "#92400E" },
];

function ColorPaletteField({ value, onChange, lang }: { value: string; onChange: (v: string) => void; lang: string }) {
  const [custom, setCustom] = React.useState(value && !COLOR_PALETTE.some((c) => c.value === value) ? value : "");
  const isCustom = !!custom && value === custom;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
        {COLOR_PALETTE.map((c) => {
          const selected = value === c.value;
          return (
            <button
              key={c.value}
              type="button"
              onClick={() => { onChange(c.value); setCustom(""); }}
              title={lang === "ar" ? c.name.ar : c.name.en}
              aria-label={lang === "ar" ? c.name.ar : c.name.en}
              className={`relative h-10 w-full rounded-lg border-2 transition-all hover:scale-105 ${selected ? "border-foreground ring-2 ring-primary ring-offset-2 ring-offset-background" : "border-border/50"}`}
              style={{ backgroundColor: c.value }}
            />
          );
        })}
      </div>
      <div className="flex items-center gap-3 pt-1">
        <Label htmlFor="customColor" className="text-xs text-foreground/60 whitespace-nowrap">
          {lang === "ar" ? "أو لون مخصص:" : "Or custom color:"}
        </Label>
        <input
          id="customColor"
          type="color"
          value={custom || "#000000"}
          onChange={(e) => { setCustom(e.target.value); onChange(e.target.value); }}
          className="h-9 w-14 rounded cursor-pointer border border-border bg-background"
        />
        {isCustom && (
          <span className="text-xs font-mono text-foreground/70">{custom}</span>
        )}
        {value && (
          <span className="text-xs text-foreground/60 ms-auto">
            {lang === "ar" ? "المختار:" : "Selected:"} <span className="font-mono">{value}</span>
          </span>
        )}
      </div>
    </div>
  );
}


interface DynamicFieldOption {
  en: string;
  ar: string;
  /** Minimum required plan (starter < growth < enterprise) to enable this option. */
  minTier?: PlanCode;
}

interface DynamicField {
  id: string;
  label: { en: string; ar: string };
  type: "text" | "number" | "email" | "tel" | "select" | "textarea" | "colorPalette" | "notice";
  placeholder?: { en: string; ar: string };
  options?: DynamicFieldOption[];
  required?: boolean;
  showIf?: { field: string; equals: string };
  /** When set, this whole field requires the given plan tier to be enabled. */
  minTier?: PlanCode;
}

// Plan tier ranking — used to determine which options/features are unlocked.
const PLAN_RANK: Record<PlanCode, number> = { starter: 0, growth: 1, enterprise: 2 };
const PLAN_LABEL: Record<PlanCode, { en: string; ar: string }> = {
  starter: { en: "Starter", ar: "Starter" },
  growth: { en: "Growth", ar: "Growth" },
  enterprise: { en: "Enterprise", ar: "Enterprise" },
};
const isOptionUnlocked = (currentTier: PlanCode, minTier?: PlanCode) =>
  !minTier || PLAN_RANK[currentTier] >= PLAN_RANK[minTier];

interface FieldSection {
  title: { en: string; ar: string };
  icon: React.ComponentType<{ className?: string }>;
  fields: DynamicField[];
}

const STEPS = [
  { key: "service", label: { en: "Service", ar: "الخدمة" } },
  { key: "details", label: { en: "Details", ar: "التفاصيل" } },
  { key: "info", label: { en: "Your Info", ar: "بياناتك" } },
  { key: "pricing", label: { en: "Pricing", ar: "الأسعار" } },
  { key: "done", label: { en: "Done", ar: "تم" } },
] as const;

export const ServiceRequestWizard = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const tr = (s: { en: string; ar: string }) => (isAr ? s.ar : s.en);
  const ui = isAr
    ? {
        badge: "طلب خدمة",
        heroTitle: "قلنا محتاج إيه",
        heroDesc: "جاوب على شوية أسئلة سريعة واحصل على عرض سعر مبدئي.",
        pickService: "اختر خدمة أو أكثر",
        from: "ابتداءً من",
        detailsTitleA: "شوية تفاصيل عن",
        detailsDesc: "ساعدنا نفصّل لك أنسب حل.",
        selectOption: "اختر…",
        contactInfo: "بياناتك للتواصل",
        fullName: "الاسم بالكامل",
        emailLabel: "الإيميل (يفضل Gmail)",
        phoneLabel: "رقم الموبايل",
        whatsappLabel: "رقم الواتساب",
        whatsappNote: "هنتواصل معاك على الواتساب خلال 24 ساعة.",
        choosePackage: "اختر الباقة",
        estimatedFor: "السعر التقديري لـ",
        popular: "الأكثر طلبًا",
        estimatedTotal: "الإجمالي التقديري",
        depositToStart: "العربون للبدء (30%)",
        payDeposit: (amt: string) => `ادفع العربون (${amt}) للبدء`,
        submitting: "جاري الإرسال…",
        requestReceived: "استلمنا طلبك!",
        thankYou: (name: string, service: string, email: string) =>
          `شكرًا ${name}! استلمنا طلبك لخدمة ${service}. هنتواصل معاك خلال 24 ساعة على ${email}.`,
        back: "رجوع",
        continue: "التالي",
        pleaseSelect: "اختر خدمة من فضلك",
        pleaseFill: (label: string) => `من فضلك املأ: ${label}`,
        invalidInfo: "بياناتك غير صحيحة، راجعها من فضلك",
        success: "تم إرسال الطلب بنجاح!",
        somethingWrong: "حصل خطأ، حاول تاني",
      }
    : {
        badge: "Service Request",
        heroTitle: "Tell us what you need",
        heroDesc: "Answer a few quick questions and get an instant estimate.",
        pickService: "Pick one or more services",
        from: "From",
        detailsTitleA: "A few details about your",
        detailsDesc: "Help us tailor the perfect solution for you.",
        selectOption: "Select an option…",
        contactInfo: "Your contact info",
        fullName: "Full name",
        emailLabel: "Email (Gmail preferred)",
        phoneLabel: "Phone",
        whatsappLabel: "WhatsApp number",
        whatsappNote: "We'll reach out on WhatsApp within 24 hours.",
        choosePackage: "Choose your package",
        estimatedFor: "Estimated for",
        popular: "POPULAR",
        estimatedTotal: "Estimated total",
        depositToStart: "Deposit to start (30%)",
        payDeposit: (amt: string) => `Pay Deposit (${amt}) to Start`,
        submitting: "Submitting…",
        requestReceived: "Request received!",
        thankYou: (name: string, service: string, email: string) =>
          `Thanks ${name}! We received your request for ${service}. Our team will reach out within 24 hours at ${email}.`,
        back: "Back",
        continue: "Continue",
        pleaseSelect: "Please select a service",
        pleaseFill: (label: string) => `Please fill: ${label}`,
        invalidInfo: "Invalid info, please check your details",
        success: "Request submitted successfully!",
        somethingWrong: "Something went wrong",
      };
  const [step, setStep] = useState(0);
  // Multi-service selection: each selected service has its own tier
  const [selectedServices, setSelectedServices] = useState<ServiceKey[]>([]);
  const [serviceTiers, setServiceTiers] = useState<Record<ServiceKey, PackageDef["key"]>>({} as Record<ServiceKey, PackageDef["key"]>);
  const [answers, setAnswers] = useState<DynamicAnswers>({});
  const [user, setUser] = useState({ name: "", email: "", phone: "", whatsapp: "" });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  // Sub-step within the "details" step: which selected service we're filling now (0-based)
  const [detailsSubIndex, setDetailsSubIndex] = useState(0);
  // Services that came from a Bundle as "included" — user CANNOT deselect them.
  const [requiredServices, setRequiredServices] = useState<Set<ServiceKey>>(new Set());

  // Pre-fill from URL params (e.g. arriving from Pricing or EnterpriseCalculator)
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [planContext, setPlanContext] = useState<{
    code: "starter" | "growth" | "enterprise";
    enterpriseFeatureIds?: string[];
    setupRange?: { low: number; high: number };
    monthlyRange?: { low: number; high: number };
  } | null>(null);

  // Market (currency / region). Defaults to stored choice → geo detection → international.
  const geo = useGeoMarket();
  const [marketCode, setMarketCode] = useState<MarketCode>(() => getStoredMarket() ?? "international");
  useEffect(() => {
    const stored = getStoredMarket();
    if (stored) return;
    if (!geo.loading) setMarketCode(geo.market);
  }, [geo.loading, geo.market]);
  useEffect(() => {
    const handler = () => {
      const s = getStoredMarket();
      if (s) setMarketCode(s);
    };
    window.addEventListener("wamdah:market-change", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("wamdah:market-change", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);
  const market = useMemo(
    () => MARKETS.find((m) => m.code === marketCode) ?? MARKETS[2],
    [marketCode],
  );
  const handleMarketChange = (code: MarketCode) => {
    setMarketCode(code);
    setStoredMarket(code);
    window.dispatchEvent(new Event("wamdah:market-change"));
  };

  // ────────────────────────────────────────────────────────────────────────────
  // SINGLE SOURCE OF TRUTH: live pricing from the database (`pricing_market_prices`).
  // The wizard maps its 3 tiers (basic/pro/premium) → 3 plan codes (starter/growth/enterprise)
  // and reads setup amounts per market directly from the same data the public Pricing
  // section uses. This guarantees calculator ↔ landing ↔ checkout always show identical
  // numbers; admins editing prices in /admin/pricing see changes everywhere.
  // ────────────────────────────────────────────────────────────────────────────
  const { plans: dbPlans, markets: dbMarkets, prices: dbPrices } = usePricingData();

  const dbMarketCodeMap: Record<MarketCode, string> = { egypt: "eg", gcc: "gcc", international: "intl" };

  // Returns the live local-currency setup amount for a plan in the active market, if known.
  // Optional `serviceType` narrows the lookup to plans of that DB service_type
  // (website / web_app / mobile_app) so Starter/Growth/Enterprise resolve to the right row.
  const livePlanSetup = React.useCallback(
    (planCode: PlanCode, serviceType?: "website" | "web_app" | "mobile_app" | "dashboard_erp"): number | null => {
      const plan = dbPlans.find(
        (p) => p.code === planCode && (!serviceType || (p.service_type ?? "website") === serviceType),
      );
      const dbMarket = dbMarkets.find((m) => m.code === dbMarketCodeMap[market.code]);
      if (!plan || !dbMarket) return null;
      const price = findPrice(dbPrices, plan.id, dbMarket.id);
      if (!price) return null;
      return price.setup_amount_cents / 100;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dbPlans, dbMarkets, dbPrices, market.code],
  );

  // Effective USD rate for the active market — derived from the GCC (USD) baseline plan
  // when DB data is available, otherwise falls back to the static rate. This way ALL
  // service estimates track the live FX rate the admin keeps in the DB.
  const effectiveRate = useMemo(() => {
    const localStarter = livePlanSetup("starter");
    const gccPlan = dbPlans.find((p) => p.code === "starter");
    const gccMarket = dbMarkets.find((m) => m.code === "gcc");
    if (localStarter && gccPlan && gccMarket) {
      const gccPrice = findPrice(dbPrices, gccPlan.id, gccMarket.id);
      const usdSetup = gccPrice ? gccPrice.setup_amount_cents / 100 : null;
      if (usdSetup && usdSetup > 0) return localStarter / usdSetup;
    }
    return market.rate;
  }, [livePlanSetup, dbPlans, dbMarkets, dbPrices, market.rate]);

  // Read pricing-page params (plan, market, features, ranges) ONCE on mount.
  useEffect(() => {
    const plan = searchParams.get("plan");
    const mkt = searchParams.get("market") as MarketCode | null;
    if (mkt && (mkt === "egypt" || mkt === "gcc" || mkt === "international")) {
      setMarketCode(mkt);
      setStoredMarket(mkt);
    }
    if (!plan) return;

    // Map plan code → suggested services + tier
    const planMap: Record<string, { services: ServiceKey[]; tier: PackageDef["key"]; code: "starter" | "growth" | "enterprise" }> = {
      starter: { services: ["website"], tier: "basic", code: "starter" },
      growth: { services: ["website", "ads", "chatbot"], tier: "pro", code: "growth" },
      enterprise: { services: ["webapp", "custom"], tier: "premium", code: "enterprise" },
    };
    const cfg = planMap[plan.toLowerCase()];
    if (!cfg) return;

    // If a `services` param was provided (from the Bundles section), it overrides
    // the plan-based default service list so the wizard reflects what the user picked.
    const servicesParam = searchParams.get("services");
    const validKeys: ServiceKey[] = ["ads", "chatbot", "website", "webapp", "mobileapp", "custom", "courses"];
    const overrideSvcs = servicesParam
      ? (servicesParam.split(",").filter((k) => validKeys.includes(k as ServiceKey)) as ServiceKey[])
      : null;
    const finalSvcs = overrideSvcs && overrideSvcs.length ? overrideSvcs : cfg.services;

    setSelectedServices(finalSvcs);
    const tiers: Record<string, PackageDef["key"]> = {};
    finalSvcs.forEach((s) => (tiers[s] = cfg.tier));
    setServiceTiers(tiers as Record<ServiceKey, PackageDef["key"]>);

    // Required services from the bundle — locked, cannot be deselected.
    const requiredParam = searchParams.get("required");
    if (requiredParam) {
      const reqKeys = requiredParam
        .split(",")
        .filter((k) => validKeys.includes(k as ServiceKey)) as ServiceKey[];
      setRequiredServices(new Set(reqKeys));
    }

    const ctx: typeof planContext = { code: cfg.code };
    const featuresParam = searchParams.get("features");
    if (featuresParam) ctx.enterpriseFeatureIds = featuresParam.split(",").filter(Boolean);
    const sl = Number(searchParams.get("setupLow"));
    const sh = Number(searchParams.get("setupHigh"));
    const ml = Number(searchParams.get("monthlyLow"));
    const mh = Number(searchParams.get("monthlyHigh"));
    if (sl && sh) ctx.setupRange = { low: sl, high: sh };
    if (ml && mh) ctx.monthlyRange = { low: ml, high: mh };
    setPlanContext(ctx);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Use localized currency symbol: EGP in English, ج.م in Arabic
  const displaySymbol = market.code === "egypt" && !isAr ? "EGP" : market.symbol;

  const fmt = (usd: number) => {
    const v = Math.round(usd * effectiveRate);
    return market.currency === "USD"
      ? `${displaySymbol}${v.toLocaleString()}`
      : `${v.toLocaleString()} ${displaySymbol}`;
  };

  // Format a value that is ALREADY in the active market's local currency.
  const fmtLocal = (localAmount: number) => {
    const v = Math.round(localAmount);
    return market.currency === "USD"
      ? `${displaySymbol}${v.toLocaleString()}`
      : `${v.toLocaleString()} ${displaySymbol}`;
  };

  // Returns the LOCAL-currency price for a given service + tier in the active market.
  // For plan-pricing services (e.g. website) → reads live amount from the DB.
  // For ad-hoc services → applies basePrice × tier multiplier × effective FX rate.
  const localTierPrice = (svc: ServiceDef, tier: TierKey): number => {
    if (svc.usesPlanPricing) {
      const live = livePlanSetup(TIER_TO_PLAN_CODE[tier], svc.planServiceType);
      if (live !== null) return live;
    }
    const p = PACKAGES.find((x) => x.key === tier);
    if (!p) return 0;
    return Math.round(svc.basePrice * p.multiplier * effectiveRate);
  };

  // Local-currency price for a service's "starting from" (basic tier).
  const localBasePrice = (svc: ServiceDef): number => localTierPrice(svc, "basic");

  // Primary service drives the dynamic-questions section logic (first selected)
  const service: ServiceKey | null = selectedServices[0] ?? null;
  const selectedService = useMemo(() => SERVICES.find((s) => s.key === service) || null, [service]);
  const selectedServiceDefs = useMemo(
    () => selectedServices.map((k) => SERVICES.find((s) => s.key === k)!).filter(Boolean),
    [selectedServices],
  );
  const tierOf = (key: ServiceKey): PackageDef["key"] => serviceTiers[key] ?? "pro";
  // Returns the price in BASE USD (used for sums + order/automation payloads).
  const priceOf = (key: ServiceKey): number => {
    const svc = SERVICES.find((s) => s.key === key);
    const p = PACKAGES.find((x) => x.key === tierOf(key));
    if (!svc || !p) return 0;
    if (svc.usesPlanPricing) {
      const local = localTierPrice(svc, tierOf(key));
      return effectiveRate > 0 ? Math.round(local / effectiveRate) : local;
    }
    return Math.round(svc.basePrice * p.multiplier);
  };
  const estimatedPrice = useMemo(
    () => selectedServices.reduce((sum, k) => sum + priceOf(k), 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedServices, serviceTiers, marketCode, dbPrices],
  );
  const depositAmount = useMemo(() => Math.round(estimatedPrice * 0.3), [estimatedPrice]);


  const toggleService = (key: ServiceKey) => {
    setSelectedServices((prev) => {
      if (prev.includes(key)) {
        if (requiredServices.has(key)) {
          toast.error(
            isAr
              ? "هذه الخدمة مضمنة في باقتك ولا يمكن إلغاؤها."
              : "This service is included in your bundle and can't be removed.",
          );
          return prev;
        }
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
    setServiceTiers((prev) => (prev[key] ? prev : { ...prev, [key]: "pro" }));
  };
  // Map plan code → minimum allowed tier (rank). Higher rank = bigger tier.
  const TIER_RANK: Record<TierKey, number> = { basic: 1, pro: 2, premium: 3 };
  const planMinTier = (): TierKey | null => {
    if (!planContext) return null;
    if (planContext.code === "enterprise") return "premium";
    if (planContext.code === "growth") return "pro";
    return null; // starter — no restriction
  };
  const planLabel = (code: "starter" | "growth" | "enterprise") =>
    code === "starter"
      ? isAr ? "الباقة المبدئية" : "Starter plan"
      : code === "growth"
        ? isAr ? "باقة النمو" : "Growth plan"
        : isAr ? "باقة المؤسسات" : "Enterprise plan";

  const setTierFor = (key: ServiceKey, tier: PackageDef["key"]) => {
    const min = planMinTier();
    if (min && TIER_RANK[tier] < TIER_RANK[min] && planContext) {
      toast.error(
        isAr
          ? `عفواً، أنت في ${planLabel(planContext.code)}. لو محتاج باقة أقل، ارجع للصفحة الرئيسية واختر الباقة المناسبة.`
          : `Sorry, you're on the ${planLabel(planContext.code)}. If you need a smaller package, please go back to the home page and choose a different plan.`,
        {
          duration: 6000,
          action: {
            label: isAr ? "الرئيسية" : "Home",
            onClick: () => navigate("/#pricing"),
          },
        },
      );
      return;
    }
    setServiceTiers((prev) => ({ ...prev, [key]: tier }));
  };

  const progress = ((step + 1) / STEPS.length) * 100;

  const sectionsForService = (svcKey: ServiceKey | null): FieldSection[] => {
    switch (svcKey) {
      case "website":
        return [
          {
            title: { en: "Project understanding", ar: "فهم المشروع" },
            icon: Target,
            fields: [
              { id: "websiteType", label: { en: "Website type", ar: "نوع الموقع" }, type: "select", options: [
                { en: "Business website", ar: "موقع شركة" },
                { en: "E-commerce store", ar: "متجر إلكتروني" },
                { en: "Landing page", ar: "صفحة هبوط" },
                { en: "Portfolio", ar: "بورتفوليو" },
                { en: "Web app / SaaS", ar: "تطبيق ويب / SaaS" },
              ], required: true },
              { id: "portfolioType", label: { en: "Portfolio type", ar: "نوع البورتفوليو" }, type: "select", options: [
                { en: "Personal CV / Resume", ar: "شخصي (صحيفة أعمال / CV)" },
                { en: "Company portfolio", ar: "بورتفوليو شركة" },
              ], required: true, showIf: { field: "websiteType", equals: "Portfolio" } },
              { id: "profession", label: { en: "Your profession / industry", ar: "مهنتك / مجال نشاطك" }, type: "select", options: [
                { en: "Doctor / Clinic", ar: "طبيب / عيادة" },
                { en: "Dentist", ar: "طبيب أسنان" },
                { en: "Lawyer / Legal firm", ar: "محامي / مكتب قانوني" },
                { en: "Engineer / Engineering office", ar: "مهندس / مكتب هندسي" },
                { en: "Architect / Interior designer", ar: "معماري / مصمم داخلي" },
                { en: "Accountant / Financial consultant", ar: "محاسب / مستشار مالي" },
                { en: "Real estate agent / Broker", ar: "وسيط عقاري" },
                { en: "Restaurant / Cafe", ar: "مطعم / كافيه" },
                { en: "Hotel / Resort", ar: "فندق / منتجع" },
                { en: "Travel agency / Tourism", ar: "وكالة سفر / سياحة" },
                { en: "Beauty salon / Spa", ar: "صالون تجميل / سبا" },
                { en: "Fitness coach / Gym", ar: "مدرب لياقة / جيم" },
                { en: "Photographer / Videographer", ar: "مصور فوتوغرافي / فيديو" },
                { en: "Designer (Graphic / UI)", ar: "مصمم (جرافيك / UI)" },
                { en: "Developer / Software engineer", ar: "مطور / مهندس برمجيات" },
                { en: "Marketing agency", ar: "وكالة تسويق" },
                { en: "Business consultant", ar: "مستشار أعمال" },
                { en: "Trainer / Coach / Educator", ar: "مدرب / مدرس" },
                { en: "Online course creator", ar: "صانع كورسات أونلاين" },
                { en: "Content creator / Influencer", ar: "صانع محتوى / مؤثر" },
                { en: "Writer / Author / Journalist", ar: "كاتب / مؤلف / صحفي" },
                { en: "Artist / Musician", ar: "فنان / موسيقي" },
                { en: "Retail store / Shop", ar: "متجر تجزئة" },
                { en: "Wholesale / Distribution", ar: "جملة / توزيع" },
                { en: "Manufacturing / Factory", ar: "تصنيع / مصنع" },
                { en: "Construction / Contracting", ar: "مقاولات / إنشاءات" },
                { en: "Logistics / Shipping", ar: "شحن / لوجستيات" },
                { en: "Car dealership / Auto services", ar: "معرض سيارات / خدمات سيارات" },
                { en: "Event planner", ar: "منظم فعاليات" },
                { en: "Wedding services", ar: "خدمات أفراح" },
                { en: "School / Academy / Institute", ar: "مدرسة / أكاديمية / معهد" },
                { en: "Non-profit / Charity", ar: "منظمة غير ربحية / خيرية" },
                { en: "Religious / Mosque / Church", ar: "ديني / مسجد / كنيسة" },
                { en: "Tech startup / SaaS", ar: "ستارت أب تقني / SaaS" },
                { en: "E-commerce brand", ar: "براند تجارة إلكترونية" },
                { en: "Freelancer (general)", ar: "فريلانسر (عام)" },
                { en: "Other", ar: "أخرى" },
              ], required: true },
              { id: "professionOther", label: { en: "Specify your profession / industry", ar: "حدد مهنتك / مجالك" }, type: "text", placeholder: { en: "Describe your business or profession", ar: "اكتب نشاطك أو مهنتك" }, required: true, showIf: { field: "profession", equals: "Other" } },
              { id: "mainGoal", label: { en: "Main goal", ar: "الهدف الأساسي" }, type: "select", options: [
                // أهداف وظيفية
                { en: "Sales / Revenue", ar: "مبيعات / تحقيق إيرادات" },
                { en: "Lead generation", ar: "جمع عملاء محتملين" },
                { en: "Showcase services / products", ar: "عرض الخدمات / المنتجات" },
                { en: "Bookings / Reservations", ar: "حجوزات / مواعيد" },
                { en: "Brand awareness", ar: "التعريف بالعلامة التجارية" },
                { en: "Build credibility / Trust", ar: "بناء المصداقية والثقة" },
                { en: "Personal branding", ar: "علامة شخصية" },
                { en: "Showcase portfolio / work", ar: "عرض أعمال / بورتفوليو" },
                { en: "Education / Courses", ar: "تعليم / كورسات" },
                { en: "Community / Membership", ar: "مجتمع / عضويات" },
                { en: "Content publishing / Blog", ar: "نشر محتوى / مدونة" },
                { en: "News / Magazine", ar: "أخبار / مجلة" },
                { en: "Customer support / Help center", ar: "دعم العملاء / مركز مساعدة" },
                { en: "Internal tool / Dashboard", ar: "أداة داخلية / لوحة تحكم" },
                { en: "Donations / Non-profit", ar: "تبرعات / منظمة غير ربحية" },
                { en: "Event promotion", ar: "ترويج فعالية" },
                { en: "App download / Promotion", ar: "تحميل تطبيق / ترويج له" },
                { en: "Marketplace / Multi-vendor", ar: "سوق متعدد البائعين" },
                // أهداف حسب المهنة / النشاط
                { en: "Website for my clinic / medical practice", ar: "موقع لعيادتي / ممارستي الطبية" },
                { en: "Website for my dental clinic", ar: "موقع لعيادة أسناني" },
                { en: "Website for my law firm", ar: "موقع لمكتبي القانوني" },
                { en: "Website for my engineering office", ar: "موقع لمكتبي الهندسي" },
                { en: "Website for my architecture studio", ar: "موقع لاستوديو العمارة" },
                { en: "Website for my accounting firm", ar: "موقع لمكتبي المحاسبي" },
                { en: "Website for my real estate business", ar: "موقع لنشاطي العقاري" },
                { en: "Website for my restaurant / cafe", ar: "موقع لمطعمي / كافيهي" },
                { en: "Website for my hotel / resort", ar: "موقع لفندقي / منتجعي" },
                { en: "Website for my travel agency", ar: "موقع لوكالة السفر" },
                { en: "Website for my beauty salon / spa", ar: "موقع لصالون التجميل / السبا" },
                { en: "Website for my gym / fitness business", ar: "موقع للجيم / نشاط اللياقة" },
                { en: "Website as a teacher / educator", ar: "موقع كمدرس / مربي" },
                { en: "Website as a trainer / coach", ar: "موقع كمدرب / كوتش" },
                { en: "Website as a freelancer / consultant", ar: "موقع كفريلانسر / مستشار" },
                { en: "Website as a doctor (personal)", ar: "موقع شخصي كطبيب" },
                { en: "Website as an engineer (personal)", ar: "موقع شخصي كمهندس" },
                { en: "Website as a lawyer (personal)", ar: "موقع شخصي كمحامي" },
                { en: "Website as a content creator / influencer", ar: "موقع كصانع محتوى / مؤثر" },
                { en: "Website for my school / academy", ar: "موقع لمدرستي / أكاديميتي" },
                { en: "Website for my factory / manufacturing", ar: "موقع لمصنعي / نشاط التصنيع" },
                { en: "Website for my construction company", ar: "موقع لشركة المقاولات" },
                { en: "Website for my retail shop / store", ar: "موقع لمحلي / متجري" },
                { en: "Other", ar: "أخرى" },
              ], required: true },
              { id: "mainGoalOther", label: { en: "Specify your goal", ar: "حدد هدفك" }, type: "text", placeholder: { en: "Describe your main goal or your business", ar: "اكتب هدفك الأساسي أو نشاطك" }, required: true, showIf: { field: "mainGoal", equals: "Other" } },
            ],
          },
          {
            title: { en: "Project scope", ar: "نطاق المشروع" },
            icon: PackageIcon,
            fields: [
              { id: "pages", label: { en: "Number of pages", ar: "عدد الصفحات" }, type: "select", options: [
                { en: "1 - 5 pages", ar: "1 - 5 صفحات", minTier: "starter" },
                { en: "5 - 10 pages", ar: "5 - 10 صفحات", minTier: "growth" },
                { en: "10 - 20 pages", ar: "10 - 20 صفحة", minTier: "enterprise" },
                { en: "20+ pages", ar: "أكثر من 20 صفحة", minTier: "enterprise" },
              ], required: true },
              { id: "contentReady", label: { en: "Do you have content ready? (texts / images)", ar: "هل عندك محتوى جاهز؟ (نصوص / صور)" }, type: "select", options: [
                { en: "Yes, fully ready", ar: "نعم، جاهز بالكامل" },
                { en: "Partially ready", ar: "جزء منه جاهز" },
                { en: "No, I need help", ar: "لا، محتاج مساعدة" },
              ], required: true },
            ],
          },
          {
            title: { en: "Website features (plan-based)", ar: "ميزات الموقع (حسب الباقة)" },
            icon: Sparkles,
            fields: [
              { id: "designLevel", label: { en: "Design level", ar: "مستوى التصميم" }, type: "select", options: [
                { en: "Basic template design", ar: "تصميم قالب أساسي", minTier: "starter" },
                { en: "Customized design", ar: "تصميم مخصص", minTier: "growth" },
                { en: "Fully custom UI/UX", ar: "تصميم UI/UX مخصص بالكامل", minTier: "enterprise" },
              ], required: true },
              { id: "cmsLevel", label: { en: "Content Management (CMS)", ar: "نظام إدارة المحتوى (CMS)" }, type: "select", options: [
                { en: "No CMS (static site)", ar: "بدون CMS (موقع ثابت)", minTier: "starter" },
                { en: "Basic CMS (edit content)", ar: "CMS أساسي (تعديل المحتوى)", minTier: "growth" },
                { en: "Advanced CMS (blog / dynamic sections)", ar: "CMS متقدم (مدونة / أقسام ديناميكية)", minTier: "growth" },
                { en: "Headless / Custom CMS", ar: "Headless / CMS مخصص", minTier: "enterprise" },
              ], required: true },
              { id: "seoLevel", label: { en: "SEO level", ar: "مستوى SEO" }, type: "select", options: [
                { en: "Basic SEO", ar: "SEO أساسي", minTier: "starter" },
                { en: "On-page SEO optimization", ar: "تحسين SEO داخلي للصفحات", minTier: "growth" },
                { en: "Advanced SEO (Schema / Performance / Structure)", ar: "SEO متقدم (Schema / أداء / هيكلة)", minTier: "enterprise" },
              ], required: true },
              { id: "performanceLevel", label: { en: "Performance level", ar: "مستوى الأداء" }, type: "select", options: [
                { en: "Standard speed", ar: "سرعة عادية", minTier: "starter" },
                { en: "Optimized performance", ar: "أداء محسّن", minTier: "growth" },
                { en: "High performance + Core Web Vitals", ar: "أداء عالي + Core Web Vitals", minTier: "enterprise" },
              ], required: true },
              { id: "siteIntegrations", label: { en: "Integrations needed", ar: "التكاملات المطلوبة" }, type: "select", options: [
                { en: "Social media links", ar: "روابط السوشيال ميديا", minTier: "starter" },
                { en: "Contact forms", ar: "نماذج تواصل", minTier: "starter" },
                { en: "Email integration", ar: "تكامل الإيميل", minTier: "starter" },
                { en: "WhatsApp chat", ar: "دردشة واتساب", minTier: "growth" },
                { en: "External APIs", ar: "ربط APIs خارجية", minTier: "growth" },
                { en: "Payment gateway", ar: "بوابة دفع", minTier: "enterprise" },
                { en: "CRM integration", ar: "تكامل مع CRM", minTier: "enterprise" },
              ], required: true },
              { id: "siteLanguages", label: { en: "Languages", ar: "اللغات" }, type: "select", options: [
                { en: "Single language", ar: "لغة واحدة", minTier: "starter" },
                { en: "Two languages", ar: "لغتان", minTier: "growth" },
                { en: "Multi-language (3+)", ar: "متعدد اللغات (3+)", minTier: "enterprise" },
              ], required: true },
              { id: "blogLevel", label: { en: "Blog / content", ar: "المدونة / المحتوى" }, type: "select", options: [
                { en: "No blog", ar: "بدون مدونة", minTier: "starter" },
                { en: "Basic blog", ar: "مدونة أساسية", minTier: "growth" },
                { en: "Advanced blog (categories / SEO structure)", ar: "مدونة متقدمة (تصنيفات / هيكل SEO)", minTier: "enterprise" },
              ], required: true },
              { id: "securityLevel", label: { en: "Security level", ar: "مستوى الأمان" }, type: "select", options: [
                { en: "Basic security (SSL)", ar: "أمان أساسي (SSL)", minTier: "starter" },
                { en: "Enhanced security", ar: "أمان معزّز", minTier: "growth" },
                { en: "Advanced security (WAF / protection layers)", ar: "أمان متقدم (WAF / طبقات حماية)", minTier: "enterprise" },
              ], required: true },
              { id: "hostingLevel", label: { en: "Hosting & deployment", ar: "الاستضافة والنشر" }, type: "select", options: [
                { en: "Basic deployment", ar: "نشر أساسي", minTier: "starter" },
                { en: "Managed hosting support", ar: "دعم استضافة مُدارة", minTier: "growth" },
                { en: "Scalable hosting / cloud setup", ar: "استضافة قابلة للتوسع / إعداد سحابي", minTier: "enterprise" },
              ], required: true },
            ],
          },
          {
            title: { en: "Design", ar: "التصميم" },
            icon: Palette,
            fields: [
              { id: "references", label: { en: "Any website example you like? (URLs)", ar: "هل عندك مثال موقع عاجبك؟ (روابط)" }, type: "textarea", placeholder: { en: "Paste 1-3 inspiration URLs", ar: "ضع 1-3 روابط مرجعية" }, required: false },
              { id: "brandIdentity", label: { en: "Do you have brand identity? (Logo / Colors)", ar: "هل عندك هوية بصرية؟ (لوجو / ألوان)" }, type: "select", options: [
                { en: "Yes, complete identity", ar: "نعم، هوية كاملة" },
                { en: "Logo only", ar: "لوجو فقط" },
                { en: "No, I need design", ar: "لا، محتاج تصميم" },
              ], required: true },
              { id: "designGiftNotice", label: { en: "", ar: "" }, type: "notice", required: false, showIf: { field: "brandIdentity", equals: "No, I need design" } },
              { id: "logoStyle", label: { en: "Preferred logo style", ar: "شكل اللوجو المفضل" }, type: "select", options: [
                { en: "Minimal / Modern", ar: "بسيط / عصري" },
                { en: "Classic / Elegant", ar: "كلاسيكي / أنيق" },
                { en: "Bold / Playful", ar: "جريء / مرح" },
                { en: "Luxury / Premium", ar: "فاخر / راقي" },
                { en: "Tech / Futuristic", ar: "تقني / مستقبلي" },
                { en: "Hand-drawn / Artistic", ar: "مرسوم يدوياً / فني" },
              ], required: true, showIf: { field: "brandIdentity", equals: "No, I need design" } },
              { id: "logoType", label: { en: "Logo type preference", ar: "نوع اللوجو المفضل" }, type: "select", options: [
                { en: "Wordmark (text only)", ar: "نصي (حروف فقط)" },
                { en: "Icon + Text", ar: "أيقونة + نص" },
                { en: "Symbol / Emblem", ar: "رمز / شعار" },
                { en: "Let designer decide", ar: "أترك القرار للمصمم" },
              ], required: true, showIf: { field: "brandIdentity", equals: "No, I need design" } },
              { id: "brandPersonality", label: { en: "Brand personality (3 words)", ar: "شخصية البراند (3 كلمات)" }, type: "text", placeholder: { en: "e.g. Trustworthy, Modern, Friendly", ar: "مثلاً: موثوق، عصري، ودود" }, required: false, showIf: { field: "brandIdentity", equals: "No, I need design" } },
              { id: "pageStyle", label: { en: "Preferred page style", ar: "شكل الصفحة المطلوب" }, type: "select", options: [
                { en: "Clean & spacious", ar: "نظيف وفسيح" },
                { en: "Rich & detailed", ar: "غني بالتفاصيل" },
                { en: "Dark & dramatic", ar: "داكن ومميز" },
                { en: "Light & airy", ar: "فاتح ومريح" },
                { en: "Colorful & energetic", ar: "ملون وحيوي" },
              ], required: true, showIf: { field: "brandIdentity", equals: "No, I need design" } },
              { id: "preferredColor", label: { en: "Preferred / closest brand color", ar: "اللون المفضل أو الأقرب لهويتك" }, type: "colorPalette", required: false },
            ],
          },
          {
            title: { en: "Technical", ar: "الجانب التقني" },
            icon: Settings2,
            fields: [
              { id: "needsDashboard", label: { en: "Do you need an admin dashboard?", ar: "هل تحتاج لوحة تحكم؟" }, type: "select", options: [
                { en: "Yes", ar: "نعم" }, { en: "No", ar: "لا" }, { en: "Not sure", ar: "مش متأكد" },
              ], required: true },
              { id: "needsPayment", label: { en: "Do you need online payment integration?", ar: "هل تحتاج ربط دفع أونلاين؟" }, type: "select", options: [
                { en: "Yes", ar: "نعم" }, { en: "No", ar: "لا" }, { en: "Maybe later", ar: "ربما لاحقاً" },
              ], required: true },
              { id: "hasDomain", label: { en: "Do you already have a domain?", ar: "هل لديك دومين بالفعل؟" }, type: "select", options: [
                { en: "Yes, I own a domain", ar: "نعم، أمتلك دومين" },
                { en: "No, I need to buy one", ar: "لا، أحتاج شراء واحد" },
                { en: "I need help choosing", ar: "أحتاج مساعدة في الاختيار" },
              ], required: true },
              { id: "domainName", label: { en: "Your domain name", ar: "اسم الدومين الخاص بك" }, type: "text", placeholder: { en: "example.com", ar: "example.com" }, required: false, showIf: { field: "hasDomain", equals: "Yes, I own a domain" } },
              { id: "needsHosting", label: { en: "Do you need hosting?", ar: "هل تحتاج استضافة (هوستنج)؟" }, type: "select", options: [
                { en: "Yes, I need hosting", ar: "نعم، أحتاج استضافة" },
                { en: "No, I have hosting already", ar: "لا، عندي استضافة بالفعل" },
                { en: "Not sure / Need recommendation", ar: "مش متأكد / أحتاج توصية" },
              ], required: true },
              { id: "expectedTraffic", label: { en: "Expected monthly visitors", ar: "عدد الزوار الشهري المتوقع" }, type: "select", options: [
                { en: "Less than 1,000", ar: "أقل من 1,000" },
                { en: "1,000 - 10,000", ar: "1,000 - 10,000" },
                { en: "10,000 - 50,000", ar: "10,000 - 50,000" },
                { en: "50,000 - 100,000", ar: "50,000 - 100,000" },
                { en: "100,000 - 500,000", ar: "100,000 - 500,000" },
                { en: "More than 500,000", ar: "أكثر من 500,000" },
                { en: "Not sure yet", ar: "مش متأكد لسه" },
              ], required: true },
            ],
          },
          {
            title: { en: "Marketing & Ads", ar: "التسويق والإعلانات" },
            icon: Megaphone,
            fields: [
              { id: "hasAdsCampaign", label: { en: "Do you currently run an ads campaign?", ar: "هل لديك حملة إعلانية حالياً؟" }, type: "select", options: [
                { en: "Yes, currently running", ar: "نعم، شغالة حالياً" },
                { en: "Ran ads before, stopped now", ar: "شغلت قبل كده ووقفت" },
                { en: "No, never ran ads", ar: "لا، لم أشغل إعلانات أبداً" },
                { en: "Planning to start soon", ar: "أخطط للبدء قريباً" },
              ], required: true },
              { id: "adsPlatforms", label: { en: "Which platforms?", ar: "على أي منصات؟" }, type: "select", options: [
                { en: "Facebook / Instagram", ar: "فيسبوك / انستجرام" },
                { en: "Google Ads", ar: "جوجل" },
                { en: "TikTok Ads", ar: "تيك توك" },
                { en: "Snapchat", ar: "سناب شات" },
                { en: "Multiple platforms", ar: "أكثر من منصة" },
                { en: "Other", ar: "أخرى" },
              ], required: false, showIf: { field: "hasAdsCampaign", equals: "Yes, currently running" } },
              { id: "adsExecution", label: { en: "How are ads being executed?", ar: "كيف يتم تنفيذ الإعلانات؟" }, type: "select", options: [
                { en: "By myself", ar: "بنفسي" },
                { en: "In-house marketing team", ar: "فريق تسويق داخلي" },
                { en: "Freelancer / Specialist", ar: "فريلانسر / متخصص" },
                { en: "Marketing agency", ar: "وكالة تسويق" },
                { en: "Not yet decided", ar: "لم أقرر بعد" },
              ], required: false, showIf: { field: "hasAdsCampaign", equals: "Yes, currently running" } },
              { id: "linkAdsToSite", label: { en: "Do you want to link your ads to the new website?", ar: "هل تود ربط إعلاناتك بالموقع الجديد؟" }, type: "select", options: [
                { en: "Yes, redirect ads to the new site", ar: "نعم، توجيه الإعلانات للموقع الجديد" },
                { en: "Yes, build dedicated landing pages", ar: "نعم، إنشاء صفحات هبوط مخصصة" },
                { en: "Yes, with conversion tracking (Pixel/GA)", ar: "نعم، مع تتبع التحويلات (بكسل/جوجل أناليتكس)" },
                { en: "No, keep them separate", ar: "لا، أريدها منفصلة" },
                { en: "Not sure, advise me", ar: "مش متأكد، انصحوني" },
              ], required: false },
              { id: "growthPlanNotice", label: { en: "", ar: "" }, type: "notice", required: false, showIf: { field: "hasAdsCampaign", equals: "No, never ran ads" } },
              { id: "wantsGrowthPlan", label: { en: "Would you like us to prepare a growth plan to launch your business?", ar: "هل تود أن نجهز لك خطة نمو لإطلاق عملك؟" }, type: "select", options: [
                { en: "Yes, full marketing & ads plan", ar: "نعم، خطة تسويق وإعلانات متكاملة" },
                { en: "Yes, basic launch plan only", ar: "نعم، خطة إطلاق أساسية فقط" },
                { en: "Maybe later, focus on the site now", ar: "ربما لاحقاً، نركز على الموقع حالياً" },
                { en: "No, thanks", ar: "لا، شكراً" },
              ], required: true, showIf: { field: "hasAdsCampaign", equals: "No, never ran ads" } },
              { id: "marketingBudget", label: { en: "Estimated monthly marketing budget", ar: "الميزانية الشهرية التقديرية للتسويق" }, type: "select", options: [
                { en: "Less than $300", ar: "أقل من 300$" },
                { en: "$300 - $1,000", ar: "300$ - 1,000$" },
                { en: "$1,000 - $5,000", ar: "1,000$ - 5,000$" },
                { en: "$5,000 - $20,000", ar: "5,000$ - 20,000$" },
                { en: "More than $20,000", ar: "أكثر من 20,000$" },
                { en: "Not sure yet", ar: "مش محدد لسه" },
              ], required: false },
            ],
          },
          {
            title: { en: "Timeline", ar: "الموعد" },
            icon: Clock,
            fields: [
              { id: "deadline", label: { en: "When do you want it delivered?", ar: "متى تريد التسليم؟" }, type: "select", options: [
                { en: "ASAP (within 2 weeks)", ar: "في أسرع وقت (خلال أسبوعين)" },
                { en: "1 month", ar: "شهر" },
                { en: "2-3 months", ar: "2-3 شهور" },
                { en: "Flexible", ar: "مرن" },
              ], required: true },
            ],
          },
        ];
      case "webapp":
        return [
          {
            title: { en: "System basics", ar: "أساسيات النظام" },
            icon: Target,
            fields: [
              { id: "systemType", label: { en: "System type", ar: "نوع النظام" }, type: "select", options: [
                { en: "Simple Admin Dashboard", ar: "لوحة تحكم بسيطة", minTier: "starter" },
                { en: "Dashboard + Backend API", ar: "لوحة تحكم + Backend API", minTier: "starter" },
                { en: "Multi-module System", ar: "نظام متعدد الوحدات", minTier: "growth" },
                { en: "Full Business System", ar: "نظام أعمال كامل", minTier: "growth" },
                { en: "ERP System", ar: "نظام ERP", minTier: "enterprise" },
                { en: "SaaS Platform", ar: "منصة SaaS", minTier: "enterprise" },
              ], required: true },
              { id: "appIdea", label: { en: "Describe your system idea", ar: "اشرح فكرة النظام" }, type: "textarea", required: true, placeholder: { en: "What does the system do? Who will use it?", ar: "النظام بيعمل إيه؟ مين هيستخدمه؟" } },
              { id: "userCount", label: { en: "Expected users in first 6 months", ar: "عدد المستخدمين المتوقع في 6 شهور" }, type: "select", options: [
                { en: "Under 1,000", ar: "أقل من 1,000" },
                { en: "1,000 - 10,000", ar: "1,000 - 10,000" },
                { en: "10,000 - 100,000", ar: "10,000 - 100,000" },
                { en: "100,000+", ar: "أكتر من 100,000" },
              ] },
            ],
          },
          {
            title: { en: "Users & Roles", ar: "المستخدمون والصلاحيات" },
            icon: Settings2,
            fields: [
              { id: "userModel", label: { en: "Users model", ar: "نموذج المستخدمين" }, type: "select", options: [
                { en: "Single Admin", ar: "أدمن واحد", minTier: "starter" },
                { en: "Multi Users", ar: "متعدد المستخدمين", minTier: "growth" },
                { en: "Roles & Permissions", ar: "أدوار وصلاحيات", minTier: "growth" },
                { en: "Multi-branch / Multi-department", ar: "متعدد الفروع / الأقسام", minTier: "enterprise" },
                { en: "Multi-tenant", ar: "Multi-tenant" , minTier: "enterprise" },
              ], required: true },
            ],
          },
          {
            title: { en: "Modules & Features", ar: "الوحدات والمميزات" },
            icon: Settings2,
            fields: [
              { id: "modules", label: { en: "Core modules", ar: "الوحدات الأساسية" }, type: "select", options: [
                { en: "Basic CRUD", ar: "CRUD أساسي", minTier: "starter" },
                { en: "Multiple Modules", ar: "وحدات متعددة", minTier: "growth" },
                { en: "Advanced Modules (HR / Sales / Inventory)", ar: "وحدات متقدمة (HR / مبيعات / مخزون)", minTier: "growth" },
                { en: "Fully Custom Modules", ar: "وحدات مخصصة بالكامل", minTier: "enterprise" },
              ], required: true },
              { id: "extraFeatures", label: { en: "Other features you need", ar: "ميزات إضافية تحتاجها" }, type: "textarea", placeholder: { en: "List any additional features...", ar: "اكتب أي ميزات إضافية..." } },
            ],
          },
          {
            title: { en: "Reports & Analytics", ar: "التقارير والتحليلات" },
            icon: Settings2,
            fields: [
              { id: "reports", label: { en: "Reports level", ar: "مستوى التقارير" }, type: "select", options: [
                { en: "Basic Tables", ar: "جداول أساسية", minTier: "starter" },
                { en: "Charts & Reports", ar: "رسوم بيانية وتقارير", minTier: "growth" },
                { en: "Export (PDF / Excel)", ar: "تصدير (PDF / Excel)", minTier: "growth" },
                { en: "Advanced Analytics", ar: "تحليلات متقدمة", minTier: "enterprise" },
                { en: "Real-time Data", ar: "بيانات لحظية", minTier: "enterprise" },
              ], required: true },
            ],
          },
          {
            title: { en: "Integrations", ar: "التكاملات" },
            icon: Settings2,
            fields: [
              { id: "integrations", label: { en: "Integrations needed", ar: "التكاملات المطلوبة" }, type: "select", options: [
                { en: "Email Notifications", ar: "إشعارات إيميل", minTier: "starter" },
                { en: "SMS Notifications", ar: "إشعارات SMS", minTier: "growth" },
                { en: "External APIs", ar: "ربط APIs خارجية", minTier: "growth" },
                { en: "Payment Gateway", ar: "بوابة دفع", minTier: "enterprise" },
                { en: "Third-party Systems Integration", ar: "ربط أنظمة خارجية", minTier: "enterprise" },
              ], required: true },
            ],
          },
          {
            title: { en: "Automation", ar: "الأتمتة" },
            icon: Settings2,
            fields: [
              { id: "automation", label: { en: "Automation level", ar: "مستوى الأتمتة" }, type: "select", options: [
                { en: "Manual Actions", ar: "إجراءات يدوية", minTier: "starter" },
                { en: "Basic Automation (Triggers)", ar: "أتمتة أساسية (Triggers)", minTier: "growth" },
                { en: "Workflow Automation", ar: "أتمتة سير العمل", minTier: "enterprise" },
                { en: "AI-powered Automation", ar: "أتمتة بالذكاء الاصطناعي", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "Notifications", ar: "الإشعارات" },
            icon: Settings2,
            fields: [
              { id: "notifications", label: { en: "Notifications type", ar: "نوع الإشعارات" }, type: "select", options: [
                { en: "Email Notifications", ar: "إشعارات إيميل", minTier: "starter" },
                { en: "In-app Notifications", ar: "إشعارات داخل التطبيق", minTier: "growth" },
                { en: "Push Notifications", ar: "إشعارات Push", minTier: "growth" },
                { en: "Real-time Notifications", ar: "إشعارات لحظية", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "Security", ar: "الأمان" },
            icon: Settings2,
            fields: [
              { id: "security", label: { en: "Security level", ar: "مستوى الأمان" }, type: "select", options: [
                { en: "Basic Authentication", ar: "تسجيل دخول أساسي", minTier: "starter" },
                { en: "Role-based Security", ar: "حماية حسب الدور", minTier: "growth" },
                { en: "Advanced Security (JWT / Protection Layers)", ar: "حماية متقدمة (JWT / طبقات حماية)", minTier: "growth" },
                { en: "Audit Logs", ar: "سجلات التدقيق", minTier: "enterprise" },
                { en: "Compliance / Enterprise-grade Security", ar: "حماية على مستوى المؤسسات", minTier: "enterprise" },
              ], required: true },
            ],
          },
          {
            title: { en: "Performance & Scalability", ar: "الأداء والتوسع" },
            icon: Settings2,
            fields: [
              { id: "performance", label: { en: "Performance level", ar: "مستوى الأداء" }, type: "select", options: [
                { en: "Standard Performance", ar: "أداء عادي", minTier: "starter" },
                { en: "Optimized Performance", ar: "أداء محسّن", minTier: "growth" },
                { en: "High Performance (Caching / Optimization)", ar: "أداء عالي (Caching / تحسين)", minTier: "growth" },
                { en: "Scalable Architecture (Cloud / Load balancing)", ar: "بنية قابلة للتوسع (Cloud / Load balancing)", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "API & Architecture", ar: "الـ API والمعمارية" },
            icon: Settings2,
            fields: [
              { id: "apiArchitecture", label: { en: "API & architecture", ar: "الـ API والمعمارية" }, type: "select", options: [
                { en: "Basic API", ar: "API أساسي", minTier: "starter" },
                { en: "REST API Full", ar: "REST API كامل", minTier: "growth" },
                { en: "API Documentation", ar: "توثيق API", minTier: "growth" },
                { en: "Microservices Architecture", ar: "معمارية Microservices", minTier: "enterprise" },
                { en: "API Gateway / Advanced Architecture", ar: "API Gateway / معمارية متقدمة", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "Timeline", ar: "الموعد" },
            icon: Clock,
            fields: [
              { id: "deadline", label: { en: "When do you want it launched?", ar: "متى تريد الإطلاق؟" }, type: "select", options: [
                { en: "ASAP (within 1 month)", ar: "في أسرع وقت (خلال شهر)" },
                { en: "2-3 months", ar: "2-3 شهور" },
                { en: "3-6 months", ar: "3-6 شهور" },
                { en: "Flexible", ar: "مرن" },
              ], required: true },
            ],
          },
        ];
      case "mobileapp":
        return [
          {
            title: { en: "App basics", ar: "أساسيات التطبيق" },
            icon: Target,
            fields: [
              { id: "appIdea", label: { en: "Describe your app idea", ar: "اشرح فكرة التطبيق" }, type: "textarea", required: true, placeholder: { en: "What does the app do? Who is it for?", ar: "التطبيق بيعمل إيه؟ مين جمهوره؟" } },
              { id: "appType", label: { en: "App type", ar: "نوع التطبيق" }, type: "select", required: true, options: [
                { en: "Simple App (Static / Content-based)", ar: "تطبيق بسيط (محتوى ثابت)", minTier: "starter" },
                { en: "App with Backend API", ar: "تطبيق مع Backend API", minTier: "starter" },
                { en: "Business App (Users + Features)", ar: "تطبيق أعمال (مستخدمين + ميزات)", minTier: "growth" },
                { en: "Marketplace / Booking App", ar: "تطبيق ماركت بليس / حجوزات", minTier: "growth" },
                { en: "Advanced Platform App", ar: "منصة متقدمة", minTier: "enterprise" },
              ] },
              { id: "platforms", label: { en: "Target platforms", ar: "المنصات المستهدفة" }, type: "select", required: true, options: [
                { en: "Android only", ar: "أندرويد فقط", minTier: "starter" },
                { en: "iOS only", ar: "iOS فقط", minTier: "starter" },
                { en: "Android + iOS", ar: "أندرويد + iOS", minTier: "growth" },
                { en: "Cross-platform optimized", ar: "Cross-platform مُحسّن", minTier: "growth" },
                { en: "Multi-platform (Mobile + Tablet + Web)", ar: "متعدد المنصات (موبايل + تابلت + ويب)", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "Users & accounts", ar: "المستخدمون والحسابات" },
            icon: Users,
            fields: [
              { id: "auth", label: { en: "Authentication", ar: "تسجيل الدخول" }, type: "select", required: true, options: [
                { en: "No login", ar: "بدون تسجيل دخول", minTier: "starter" },
                { en: "Basic login (Email / Password)", ar: "تسجيل دخول أساسي (إيميل / كلمة سر)", minTier: "starter" },
                { en: "Social login", ar: "تسجيل دخول اجتماعي", minTier: "growth" },
                { en: "Multi-user system", ar: "نظام متعدد المستخدمين", minTier: "growth" },
                { en: "Role-based system", ar: "نظام أدوار وصلاحيات", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "Core features", ar: "الميزات الأساسية" },
            icon: Settings2,
            fields: [
              { id: "coreFeatures", label: { en: "Core features", ar: "الميزات الأساسية" }, type: "select", required: true, options: [
                { en: "Static content", ar: "محتوى ثابت", minTier: "starter" },
                { en: "CRUD via API", ar: "CRUD عبر API", minTier: "starter" },
                { en: "Advanced features (Search / Filters)", ar: "ميزات متقدمة (بحث / فلاتر)", minTier: "growth" },
                { en: "Complex features (Booking / Orders / Tracking)", ar: "ميزات معقدة (حجوزات / طلبات / تتبع)", minTier: "growth" },
                { en: "Fully custom features", ar: "ميزات مخصصة بالكامل", minTier: "enterprise" },
              ] },
              { id: "extraFeatures", label: { en: "Other features you need", ar: "ميزات إضافية تحتاجها" }, type: "textarea", placeholder: { en: "List any additional features...", ar: "اكتب أي ميزات إضافية..." } },
            ],
          },
          {
            title: { en: "Notifications", ar: "الإشعارات" },
            icon: Sparkles,
            fields: [
              { id: "notifications", label: { en: "Notifications", ar: "الإشعارات" }, type: "select", required: true, options: [
                { en: "No notifications", ar: "بدون إشعارات", minTier: "starter" },
                { en: "Push notifications (Basic)", ar: "إشعارات Push أساسية", minTier: "growth" },
                { en: "Scheduled notifications", ar: "إشعارات مجدولة", minTier: "growth" },
                { en: "Real-time notifications", ar: "إشعارات لحظية (Real-time)", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "Integrations", ar: "التكاملات" },
            icon: Settings2,
            fields: [
              { id: "integrations", label: { en: "Integrations", ar: "التكاملات" }, type: "select", required: true, options: [
                { en: "Contact / Email", ar: "تواصل / إيميل", minTier: "starter" },
                { en: "Maps integration", ar: "تكامل الخرائط", minTier: "growth" },
                { en: "Payment gateway", ar: "بوابة دفع", minTier: "growth" },
                { en: "External APIs", ar: "ربط APIs خارجية", minTier: "growth" },
                { en: "Advanced integrations (ERP / CRM / AI)", ar: "تكاملات متقدمة (ERP / CRM / AI)", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "UI/UX design", ar: "تصميم UI/UX" },
            icon: Palette,
            fields: [
              { id: "uiux", label: { en: "UI/UX design", ar: "تصميم UI/UX" }, type: "select", required: true, options: [
                { en: "Basic UI (Template-based)", ar: "تصميم أساسي (قوالب)", minTier: "starter" },
                { en: "Custom UI", ar: "تصميم مخصص", minTier: "growth" },
                { en: "Advanced UX (Animations / Experience design)", ar: "UX متقدم (أنيميشن / تجربة مصممة)", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "Performance", ar: "الأداء" },
            icon: Sparkles,
            fields: [
              { id: "performance", label: { en: "Performance", ar: "مستوى الأداء" }, type: "select", required: true, options: [
                { en: "Standard performance", ar: "أداء عادي", minTier: "starter" },
                { en: "Optimized performance", ar: "أداء مُحسّن", minTier: "growth" },
                { en: "High performance (Caching / Smooth UX)", ar: "أداء عالي (Caching / تجربة سلسة)", minTier: "growth" },
                { en: "Scalable performance (High load / Millions of users)", ar: "أداء قابل للتوسع (ملايين المستخدمين)", minTier: "enterprise" },
              ] },
              { id: "userCount", label: { en: "Expected users in first 6 months", ar: "عدد المستخدمين المتوقع في 6 شهور" }, type: "select", options: [
                { en: "Under 1,000", ar: "أقل من 1,000" },
                { en: "1,000 - 10,000", ar: "1,000 - 10,000" },
                { en: "10,000 - 100,000", ar: "10,000 - 100,000" },
                { en: "100,000+", ar: "أكتر من 100,000" },
              ] },
            ],
          },
          {
            title: { en: "Security", ar: "الأمان" },
            icon: Settings2,
            fields: [
              { id: "security", label: { en: "Security level", ar: "مستوى الأمان" }, type: "select", required: true, options: [
                { en: "Basic security", ar: "أمان أساسي", minTier: "starter" },
                { en: "Secure authentication", ar: "مصادقة آمنة", minTier: "growth" },
                { en: "Advanced security (Token / Encryption)", ar: "أمان متقدم (Token / تشفير)", minTier: "growth" },
                { en: "Enterprise-grade security", ar: "أمان بمستوى Enterprise", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "Admin dashboard", ar: "لوحة تحكم الأدمن" },
            icon: Settings2,
            fields: [
              { id: "adminDashboard", label: { en: "Admin dashboard (optional)", ar: "لوحة تحكم الأدمن (اختياري)" }, type: "select", options: [
                { en: "No dashboard", ar: "بدون لوحة تحكم", minTier: "starter" },
                { en: "Basic dashboard", ar: "لوحة تحكم أساسية", minTier: "growth" },
                { en: "Advanced dashboard", ar: "لوحة تحكم متقدمة", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "Deployment & stores", ar: "النشر والمتاجر" },
            icon: PackageIcon,
            fields: [
              { id: "deployment", label: { en: "Deployment & stores", ar: "النشر والمتاجر" }, type: "select", required: true, options: [
                { en: "APK delivery only", ar: "تسليم APK فقط", minTier: "starter" },
                { en: "App Store / Google Play submission", ar: "نشر على App Store / Google Play", minTier: "growth" },
                { en: "Store Optimization (ASO)", ar: "تحسين المتجر (ASO)", minTier: "growth" },
                { en: "Full publishing + monitoring", ar: "نشر كامل + مراقبة", minTier: "enterprise" },
              ] },
            ],
          },
          {
            title: { en: "Timeline", ar: "الموعد" },
            icon: Clock,
            fields: [
              { id: "deadline", label: { en: "When do you want it launched?", ar: "متى تريد الإطلاق؟" }, type: "select", required: true, options: [
                { en: "ASAP (within 1 month)", ar: "في أسرع وقت (خلال شهر)" },
                { en: "2-3 months", ar: "2-3 شهور" },
                { en: "3-6 months", ar: "3-6 شهور" },
                { en: "Flexible", ar: "مرن" },
              ] },
            ],
          },
        ];
      case "ads":
        return [
          {
            title: { en: "Campaign goal", ar: "هدف الحملة" },
            icon: Target,
            fields: [
              { id: "platform", label: { en: "Platform", ar: "المنصة الإعلانية" }, type: "select", options: [
                { en: "Facebook", ar: "فيسبوك" },
                { en: "Instagram", ar: "إنستجرام" },
                { en: "Both Facebook & Instagram", ar: "فيسبوك وإنستجرام معاً" },
                { en: "TikTok", ar: "تيك توك" },
                { en: "Google Ads", ar: "إعلانات جوجل" },
                { en: "Snapchat", ar: "سناب شات" },
                { en: "Multi-platform", ar: "أكثر من منصة" },
              ], required: true },
              { id: "goal", label: { en: "Campaign goal", ar: "هدف الحملة" }, type: "select", options: [
                { en: "Sales / Conversions", ar: "مبيعات / تحويلات" },
                { en: "Leads (form submissions)", ar: "Leads (نموذج تواصل)" },
                { en: "Messages (DMs / WhatsApp)", ar: "رسائل (DMs / واتساب)" },
                { en: "Brand awareness", ar: "الوعي بالعلامة التجارية" },
                { en: "Engagement (likes / comments)", ar: "تفاعل (لايكات / كومنتات)" },
                { en: "Website traffic", ar: "زيارات للموقع" },
                { en: "Video views", ar: "مشاهدات فيديو" },
                { en: "App installs", ar: "تنزيلات تطبيق" },
                { en: "Store visits / Footfall", ar: "زيارات للمحل" },
              ], required: true },
            ],
          },
          {
            title: { en: "Budget", ar: "الميزانية" },
            icon: PackageIcon,
            fields: [
              { id: "budgetRange", label: { en: "Monthly ad budget", ar: "الميزانية الإعلانية الشهرية" }, type: "select", options: [
                { en: "Less than $300", ar: "أقل من 300$" },
                { en: "$300 - $1,000", ar: "300$ - 1,000$" },
                { en: "$1,000 - $3,000", ar: "1,000$ - 3,000$" },
                { en: "$3,000 - $10,000", ar: "3,000$ - 10,000$" },
                { en: "$10,000 - $30,000", ar: "10,000$ - 30,000$" },
                { en: "More than $30,000", ar: "أكثر من 30,000$" },
                { en: "Need recommendation", ar: "أحتاج توصية" },
              ], required: true },
              { id: "budgetExact", label: { en: "Exact monthly budget (USD) — optional", ar: "ميزانية شهرية محددة (بالدولار) — اختياري" }, type: "number", placeholder: { en: "e.g. 1500", ar: "مثلاً 1500" }, required: false },
            ],
          },
          {
            title: { en: "Business", ar: "النشاط التجاري" },
            icon: Settings2,
            fields: [
              { id: "businessType", label: { en: "Business type", ar: "نوع البيزنس" }, type: "text", placeholder: { en: "e.g. E-commerce, Clinic, Restaurant, SaaS", ar: "مثلاً: تجارة إلكترونية، عيادة، مطعم، SaaS" }, required: true },
              { id: "hasOnlinePresence", label: { en: "Do you have a website or page?", ar: "هل عندك موقع أو صفحة؟" }, type: "select", options: [
                { en: "Yes, website + social pages", ar: "نعم، موقع + صفحات سوشيال" },
                { en: "Website only", ar: "موقع فقط" },
                { en: "Social pages only", ar: "صفحات سوشيال فقط" },
                { en: "Nothing yet", ar: "لا شيء حتى الآن" },
              ], required: true },
              { id: "presenceLink", label: { en: "Share your website / page link", ar: "شارك لينك الموقع / الصفحة" }, type: "text", placeholder: { en: "https://...", ar: "https://..." }, required: false },
              { id: "buildSiteNotice", label: { en: "", ar: "" }, type: "notice", required: false, showIf: { field: "hasOnlinePresence", equals: "Nothing yet" } },
              { id: "wantSiteBuilt", label: { en: "Would you like us to build a website / landing page for you?", ar: "هل تود أن ننشئ لك موقع / صفحة هبوط؟" }, type: "select", options: [
                { en: "Yes, build a full website", ar: "نعم، أنشئ موقع كامل" },
                { en: "Yes, just a landing page for ads", ar: "نعم، صفحة هبوط للإعلانات فقط" },
                { en: "Yes, build social media pages only", ar: "نعم، أنشئ صفحات سوشيال فقط" },
                { en: "Not now, run ads to a phone / WhatsApp only", ar: "ليس الآن، شغّل الإعلانات على هاتف / واتساب فقط" },
              ], required: true, showIf: { field: "hasOnlinePresence", equals: "Nothing yet" } },
              { id: "newSiteType", label: { en: "What type of site / page do you need?", ar: "ما نوع الموقع / الصفحة المطلوبة؟" }, type: "select", options: [
                { en: "E-commerce store", ar: "متجر إلكتروني" },
                { en: "Service business website", ar: "موقع خدمات / شركة" },
                { en: "Landing page for one offer", ar: "صفحة هبوط لعرض واحد" },
                { en: "Booking / Appointments site", ar: "موقع حجوزات / مواعيد" },
                { en: "Lead generation site", ar: "موقع لجمع leads" },
                { en: "Personal / Portfolio", ar: "شخصي / بورتفوليو" },
                { en: "Not sure, recommend for me", ar: "مش متأكد، أوصِ لي" },
              ], required: true, showIf: { field: "wantSiteBuilt", equals: "Yes, build a full website" } },
              { id: "newLandingGoal", label: { en: "What's the main offer for the landing page?", ar: "ما العرض الأساسي لصفحة الهبوط؟" }, type: "textarea", placeholder: { en: "e.g. Free consultation, 30% discount, free trial...", ar: "مثلاً: استشارة مجانية، خصم 30%، تجربة مجانية..." }, required: true, showIf: { field: "wantSiteBuilt", equals: "Yes, just a landing page for ads" } },
            ],
          },
          {
            title: { en: "Experience", ar: "الخبرة السابقة" },
            icon: Sparkles,
            fields: [
              { id: "ranAdsBefore", label: { en: "Have you run ads before?", ar: "هل شغلت إعلانات قبل كده؟" }, type: "select", options: [
                { en: "Yes, with good results", ar: "نعم، بنتائج جيدة" },
                { en: "Yes, but results were weak", ar: "نعم، لكن النتائج كانت ضعيفة" },
                { en: "Yes, mixed results", ar: "نعم، نتائج متفاوتة" },
                { en: "No, this is my first time", ar: "لا، هذه أول مرة" },
              ], required: true },
              { id: "previousResults", label: { en: "Briefly describe previous results (optional)", ar: "اوصف نتائج الإعلانات السابقة باختصار (اختياري)" }, type: "textarea", placeholder: { en: "e.g. Spent $500, got 30 leads at $16 each", ar: "مثلاً: صرفت 500$ وجبت 30 ليد بـ 16$ لكل واحد" }, required: false, showIf: undefined },
              { id: "hasAdAccount", label: { en: "Do you have an ad account ready?", ar: "هل عندك حساب إعلاني جاهز؟" }, type: "select", options: [
                { en: "Yes, Business Manager + Ad Account ready", ar: "نعم، Business Manager وحساب إعلاني جاهز" },
                { en: "Have page but no ad account", ar: "عندي صفحة بس مش عندي حساب إعلاني" },
                { en: "No, need full setup", ar: "لا، محتاج إعداد كامل" },
              ], required: true },
            ],
          },
          {
            title: { en: "Target audience", ar: "الجمهور المستهدف" },
            icon: Target,
            fields: [
              { id: "targetCountry", label: { en: "Target country / region", ar: "الدولة / المنطقة المستهدفة" }, type: "text", placeholder: { en: "e.g. Egypt, Gulf, Worldwide", ar: "مثلاً: مصر، الخليج، عالمي" }, required: true },
              { id: "targetGender", label: { en: "Gender", ar: "الجنس" }, type: "select", options: [
                { en: "All", ar: "الكل" },
                { en: "Males", ar: "ذكور" },
                { en: "Females", ar: "إناث" },
              ], required: true },
              { id: "targetAge", label: { en: "Age range", ar: "الفئة العمرية" }, type: "select", options: [
                { en: "13-17", ar: "13-17" },
                { en: "18-24", ar: "18-24" },
                { en: "25-34", ar: "25-34" },
                { en: "35-44", ar: "35-44" },
                { en: "45-54", ar: "45-54" },
                { en: "55-64", ar: "55-64" },
                { en: "65+", ar: "65+" },
                { en: "All ages", ar: "كل الأعمار" },
                { en: "Not sure", ar: "مش متأكد" },
              ], required: true },
              { id: "audienceInterests", label: { en: "Audience interests / behavior", ar: "اهتمامات الجمهور / سلوكه" }, type: "textarea", placeholder: { en: "e.g. Fitness enthusiasts, new parents, online shoppers", ar: "مثلاً: مهتمين باللياقة، آباء جدد، متسوقين أونلاين" }, required: false },
            ],
          },
          {
            title: { en: "Creatives", ar: "الأصول الإبداعية" },
            icon: Palette,
            fields: [
              { id: "creatives", label: { en: "Do you have creatives ready? (images / videos)", ar: "هل عندك تصاميم جاهزة؟ (صور / فيديوهات)" }, type: "select", options: [
                { en: "Yes, fully ready", ar: "نعم، جاهزة بالكامل" },
                { en: "Partially ready", ar: "جزء منها جاهز" },
                { en: "No, I need design", ar: "لا، محتاج تصميم" },
              ], required: true },
              { id: "landingPage", label: { en: "Do you have a landing page?", ar: "هل عندك صفحة هبوط؟" }, type: "select", options: [
                { en: "Yes", ar: "نعم" },
                { en: "No, I need one", ar: "لا، محتاج واحدة" },
                { en: "Not sure if I need one", ar: "مش متأكد إذا كنت محتاجها" },
              ], required: true },
            ],
          },
          {
            title: { en: "Timeline", ar: "موعد الإطلاق" },
            icon: Clock,
            fields: [
              { id: "deadline", label: { en: "When do you want to launch?", ar: "متى تريد إطلاق الحملة؟" }, type: "select", options: [
                { en: "ASAP", ar: "في أسرع وقت" },
                { en: "Within a week", ar: "خلال أسبوع" },
                { en: "Within 2 weeks", ar: "خلال أسبوعين" },
                { en: "Within a month", ar: "خلال شهر" },
                { en: "Flexible", ar: "مرن" },
              ], required: true },
            ],
          },
        ];
      case "chatbot":
        return [
          {
            title: { en: "Goal & Platform", ar: "الهدف والمنصة" },
            icon: Target,
            fields: [
              { id: "useCase", label: { en: "Main goal of the bot?", ar: "الهدف الأساسي من البوت؟" }, type: "select", options: [
                { en: "Customer Support", ar: "دعم العملاء" },
                { en: "Sales & Orders", ar: "مبيعات وطلبات" },
                { en: "Bookings & Reservations", ar: "حجوزات ومواعيد" },
                { en: "Lead Qualification", ar: "تأهيل العملاء المحتملين" },
                { en: "FAQ / Information", ar: "أسئلة شائعة / معلومات" },
                { en: "Mixed (more than one)", ar: "متعدد الأهداف" },
              ], required: true },
              { id: "platform", label: { en: "Which platform?", ar: "على أي منصة؟" }, type: "select", options: [
                { en: "WhatsApp", ar: "واتساب" },
                { en: "Facebook Messenger", ar: "فيسبوك ماسنجر" },
                { en: "Instagram DM", ar: "رسائل إنستجرام" },
                { en: "Website widget", ar: "ويدجت على الموقع" },
                { en: "Telegram", ar: "تليجرام" },
                { en: "Multiple platforms", ar: "أكثر من منصة" },
              ], required: true },
              { id: "platformAccess", label: { en: "Do you have official platform access?", ar: "هل لديك حساب رسمي على المنصة؟" }, type: "select", options: [
                { en: "Yes, WhatsApp Business API ready", ar: "نعم، حساب WhatsApp Business API جاهز" },
                { en: "Yes, Facebook/Instagram page", ar: "نعم، صفحة فيسبوك/إنستجرام" },
                { en: "Personal account only", ar: "حساب شخصي فقط" },
                { en: "Nothing yet, need help setting up", ar: "لا شيء، أحتاج مساعدة في الإعداد" },
              ], required: true },
            ],
          },
          {
            title: { en: "Business & Industry", ar: "النشاط والمجال" },
            icon: Briefcase,
            fields: [
              { id: "businessType", label: { en: "What's your business type?", ar: "ما نوع نشاطك التجاري؟" }, type: "select", options: [
                { en: "E-commerce / Online store", ar: "متجر إلكتروني" },
                { en: "Restaurant / Cafe", ar: "مطعم / كافيه" },
                { en: "Clinic / Medical", ar: "عيادة / طبي" },
                { en: "Education / Courses", ar: "تعليم / كورسات" },
                { en: "Real estate", ar: "عقارات" },
                { en: "Beauty / Salon", ar: "تجميل / صالون" },
                { en: "Services / Consulting", ar: "خدمات / استشارات" },
                { en: "Other", ar: "أخرى" },
              ], required: true },
              { id: "businessDescription", label: { en: "Briefly describe your business", ar: "اشرح مختصراً عن نشاطك" }, type: "textarea", placeholder: { en: "What you sell / serve, target audience...", ar: "ماذا تبيع / تقدم، الجمهور المستهدف..." }, required: true },
              { id: "expectedDailyMessages", label: { en: "Expected daily messages", ar: "عدد الرسائل اليومية المتوقع" }, type: "select", options: [
                { en: "Less than 50", ar: "أقل من 50" },
                { en: "50 - 200", ar: "50 - 200" },
                { en: "200 - 1,000", ar: "200 - 1,000" },
                { en: "More than 1,000", ar: "أكثر من 1,000" },
                { en: "Not sure yet", ar: "غير محدد" },
              ], required: true },
            ],
          },
          {
            title: { en: "Conversation Flow", ar: "سيناريو المحادثة" },
            icon: PackageIcon,
            fields: [
              { id: "hasFlow", label: { en: "Do you have a ready conversation scenario/flow?", ar: "هل لديك سيناريو محادثة جاهز؟" }, type: "select", options: [
                { en: "Yes, fully written and ready", ar: "نعم، مكتوب وجاهز بالكامل" },
                { en: "Partial draft / ideas only", ar: "أفكار مبدئية فقط" },
                { en: "No, I need you to design it", ar: "لا، أحتاج منكم تصميمه" },
              ], required: true },
              { id: "flowDetails", label: { en: "Share or describe your scenario", ar: "شارك أو اشرح السيناريو" }, type: "textarea", placeholder: { en: "Paste link, list main questions/answers, or describe the flow", ar: "رابط، أو اذكر الأسئلة/الردود الرئيسية، أو اشرح التدفق" }, required: false, showIf: { field: "hasFlow", equals: "Yes, fully written and ready" } },
              { id: "flowDetailsPartial", label: { en: "Share what you have so far", ar: "شارك ما لديك حتى الآن" }, type: "textarea", placeholder: { en: "Mention key questions, ideas, or sample replies", ar: "اذكر الأسئلة الأساسية، الأفكار، أو نماذج للردود" }, required: false, showIf: { field: "hasFlow", equals: "Partial draft / ideas only" } },
              { id: "flowDesignNotice", label: { en: "", ar: "" }, type: "notice", required: false, showIf: { field: "hasFlow", equals: "No, I need you to design it" } },
              { id: "languages", label: { en: "Supported languages", ar: "اللغات المدعومة" }, type: "select", options: [
                { en: "Arabic only", ar: "العربية فقط" },
                { en: "English only", ar: "الإنجليزية فقط" },
                { en: "Arabic + English", ar: "عربي + إنجليزي" },
                { en: "Other", ar: "أخرى" },
              ], required: true },
            ],
          },
          {
            title: { en: "Support Team & Handoff", ar: "فريق الردود والتحويل" },
            icon: Settings2,
            fields: [
              { id: "hasSupportTeam", label: { en: "Do you have a support team to handle replies?", ar: "هل لديك فريق ردود للتعامل مع الرسائل؟" }, type: "select", options: [
                { en: "Yes, full-time team", ar: "نعم، فريق متفرغ" },
                { en: "Yes, part-time / 1-2 people", ar: "نعم، شخص أو اثنين بدوام جزئي" },
                { en: "No, I'll handle it myself", ar: "لا، سأتولى الأمر بنفسي" },
                { en: "No team, want bot to handle everything", ar: "لا يوجد، أريد البوت يتولى كل شيء" },
              ], required: true },
              { id: "humanHandoff", label: { en: "Do you need human handoff (transfer to agent)?", ar: "هل تحتاج تحويل المحادثة لموظف بشري؟" }, type: "select", options: [
                { en: "Yes, with notification system", ar: "نعم، مع نظام تنبيهات" },
                { en: "Yes, basic handoff only", ar: "نعم، تحويل أساسي فقط" },
                { en: "No, fully automated", ar: "لا، آلي بالكامل" },
              ], required: true },
              { id: "workingHours", label: { en: "Working hours coverage", ar: "ساعات العمل" }, type: "select", options: [
                { en: "24/7 fully automated", ar: "24/7 آلي بالكامل" },
                { en: "Business hours + bot after-hours", ar: "ساعات العمل + بوت بعدها" },
                { en: "Business hours only", ar: "ساعات العمل فقط" },
              ], required: true },
            ],
          },
          {
            title: { en: "Smart Features & Integrations", ar: "المميزات الذكية والتكاملات" },
            icon: Sparkles,
            fields: [
              { id: "aiPowered", label: { en: "AI-powered or rule-based?", ar: "ذكاء اصطناعي أم قواعد ثابتة؟" }, type: "select", options: [
                { en: "AI-powered (GPT/smart replies)", ar: "ذكاء اصطناعي (GPT/ردود ذكية)" },
                { en: "Rule-based (fixed flows)", ar: "قواعد ثابتة (تدفقات محددة)" },
                { en: "Hybrid (AI + rules)", ar: "مزيج (ذكاء + قواعد)" },
                { en: "Not sure, recommend the best", ar: "مش متأكد، انصحوني" },
              ], required: true },
              { id: "integrations", label: { en: "Integrations needed", ar: "التكاملات المطلوبة" }, type: "textarea", placeholder: { en: "e.g. CRM, Google Sheets, Stripe, Calendar, Shopify...", ar: "مثلاً: CRM، Google Sheets، Stripe، تقويم، Shopify..." }, required: false },
              { id: "needsAnalytics", label: { en: "Do you need analytics dashboard?", ar: "هل تحتاج لوحة تحليلات؟" }, type: "select", options: [
                { en: "Yes, detailed analytics", ar: "نعم، تحليلات تفصيلية" },
                { en: "Basic stats only", ar: "إحصائيات أساسية فقط" },
                { en: "No", ar: "لا" },
              ], required: true },
            ],
          },
          {
            title: { en: "Budget & Timeline", ar: "الميزانية والموعد" },
            icon: Clock,
            fields: [
              { id: "budget", label: { en: "Budget range", ar: "نطاق الميزانية" }, type: "select", options: [
                { en: "Less than $300", ar: "أقل من 300$" },
                { en: "$300 - $1,000", ar: "300$ - 1,000$" },
                { en: "$1,000 - $3,000", ar: "1,000$ - 3,000$" },
                { en: "$3,000 - $10,000", ar: "3,000$ - 10,000$" },
                { en: "More than $10,000", ar: "أكثر من 10,000$" },
                { en: "Need recommendation", ar: "أحتاج توصية" },
              ], required: true },
              { id: "deadline", label: { en: "Desired delivery date", ar: "موعد التسليم المطلوب" }, type: "select", options: [
                { en: "ASAP (within 1 week)", ar: "في أسرع وقت (خلال أسبوع)" },
                { en: "Within 2 weeks", ar: "خلال أسبوعين" },
                { en: "Within a month", ar: "خلال شهر" },
                { en: "Flexible", ar: "مرن" },
              ], required: true },
            ],
          },
        ];
      case "custom":
        return [
          {
            title: { en: "System type", ar: "نوع النظام" },
            icon: Cog,
            fields: [
              { id: "systemType", label: { en: "What type of system do you need?", ar: "ما نوع النظام الذي تحتاجه؟" }, type: "select", options: [
                { en: "Dashboard / Internal Admin Panel", ar: "لوحة تحكم / Dashboard داخلية", minTier: "starter" },
                { en: "Booking / Reservation System", ar: "نظام حجوزات", minTier: "starter" },
                { en: "POS (Point of Sale)", ar: "نظام نقاط بيع POS", minTier: "starter" },
                { en: "CRM (Customer Relationship Management)", ar: "CRM - إدارة علاقات العملاء", minTier: "growth" },
                { en: "Inventory / Warehouse Management", ar: "نظام مخزون / مستودعات", minTier: "growth" },
                { en: "HR / Employees Management", ar: "نظام موارد بشرية / موظفين", minTier: "growth" },
                { en: "Website + Dashboard", ar: "موقع + لوحة تحكم", minTier: "growth" },
                { en: "ERP (Enterprise Resource Planning)", ar: "ERP - تخطيط موارد المؤسسة", minTier: "enterprise" },
                { en: "Marketplace / Multi-vendor Platform", ar: "منصة Marketplace متعددة البائعين", minTier: "enterprise" },
                { en: "Mobile App System", ar: "نظام بتطبيق موبايل", minTier: "enterprise" },
                { en: "Multi-system (Web + Mobile + ERP)", ar: "أنظمة متعددة (ويب + موبايل + ERP)", minTier: "enterprise" },
                { en: "Custom System (other)", ar: "نظام مخصص (آخر)", minTier: "enterprise" },
              ], required: true },
              { id: "systemTypeOther", label: { en: "Tell us more about it", ar: "أخبرنا أكثر عنه" }, type: "text", placeholder: { en: "Describe your custom system…", ar: "اشرح نظامك المخصص…" }, required: false, showIf: { field: "systemType", equals: "Custom System (other)" } },
            ],
          },
          {
            title: { en: "Main goal", ar: "الهدف الأساسي" },
            icon: Target,
            fields: [
              { id: "mainGoal", label: { en: "What's the primary goal of this system?", ar: "ما الهدف الأساسي من هذا النظام؟" }, type: "select", options: [
                { en: "View data", ar: "عرض البيانات", minTier: "starter" },
                { en: "Manage data (CRUD)", ar: "إدارة البيانات (CRUD)", minTier: "starter" },
                { en: "Manage customers & sales", ar: "إدارة العملاء والمبيعات", minTier: "starter" },
                { en: "Manage inventory & products", ar: "إدارة المخزون والمنتجات", minTier: "starter" },
                { en: "Manage employees & tasks", ar: "إدارة الموظفين والمهام", minTier: "growth" },
                { en: "Reports", ar: "تقارير", minTier: "growth" },
                { en: "Track finances & invoices", ar: "متابعة الحسابات والفواتير", minTier: "growth" },
                { en: "Advanced analytics", ar: "تحليلات متقدمة", minTier: "enterprise" },
                { en: "Automation", ar: "أتمتة العمليات", minTier: "enterprise" },
                { en: "Multiple goals (full ERP)", ar: "أهداف متعددة (ERP متكامل)", minTier: "enterprise" },
              ], required: true },
              { id: "businessType", label: { en: "Your business / industry", ar: "مجال نشاطك" }, type: "text", placeholder: { en: "e.g. Restaurant, Clinic, E-commerce, Real Estate", ar: "مثلاً مطعم، عيادة، متجر إلكتروني، عقارات" }, required: true },
            ],
          },
          {
            title: { en: "Users & scale", ar: "المستخدمون والحجم" },
            icon: PackageIcon,
            fields: [
              { id: "usersCount", label: { en: "How many users will use the system?", ar: "كم عدد المستخدمين الذين سيستخدمون النظام؟" }, type: "select", options: [
                { en: "1 - 5 users", ar: "1 - 5 مستخدمين" },
                { en: "5 - 20 users", ar: "5 - 20 مستخدم" },
                { en: "20 - 50 users", ar: "20 - 50 مستخدم" },
                { en: "50 - 200 users", ar: "50 - 200 مستخدم" },
                { en: "200+ users", ar: "أكثر من 200 مستخدم" },
              ], required: true },
              { id: "expectedGrowth", label: { en: "Expected growth in 1 year", ar: "النمو المتوقع خلال سنة" }, type: "select", options: [
                { en: "Stable (no major growth)", ar: "ثابت (بدون نمو كبير)" },
                { en: "Will double", ar: "سيتضاعف" },
                { en: "Rapid growth (5x or more)", ar: "نمو سريع (5 أضعاف أو أكثر)" },
                { en: "Not sure yet", ar: "غير متأكد بعد" },
              ], required: false },
            ],
          },
          {
            title: { en: "Roles & permissions", ar: "الصلاحيات والأدوار" },
            icon: Briefcase,
            fields: [
              { id: "hasMultipleRoles", label: { en: "Do you need different roles & permissions?", ar: "هل تحتاج أدوار وصلاحيات مختلفة؟" }, type: "select", options: [
                { en: "Single admin only", ar: "أدمن واحد فقط", minTier: "starter" },
                { en: "Just admin & employee", ar: "مدير وموظف فقط", minTier: "starter" },
                { en: "Multiple users (no roles)", ar: "مستخدمون متعددون (بدون أدوار)", minTier: "growth" },
                { en: "Yes, multiple roles needed", ar: "نعم، أدوار متعددة", minTier: "growth" },
                { en: "Multi-branch / multi-location", ar: "فروع متعددة / مواقع متعددة", minTier: "enterprise" },
                { en: "Not sure, need advice", ar: "غير متأكد، أحتاج استشارة" },
              ], required: true },
              { id: "rolesList", label: { en: "List the roles you need", ar: "اذكر الأدوار التي تحتاجها" }, type: "text", placeholder: { en: "e.g. Admin, Manager, Sales, Accountant, Employee", ar: "مثلاً مدير، مشرف، مبيعات، محاسب، موظف" }, required: false, showIf: { field: "hasMultipleRoles", equals: "Yes, multiple roles needed" } },
            ],
          },
          {
            title: { en: "Workflow", ar: "سير العمل اليومي" },
            icon: Settings2,
            fields: [
              { id: "workflowDescription", label: { en: "Describe your daily process step by step", ar: "اشرح عمليتك اليومية خطوة بخطوة" }, type: "textarea", placeholder: { en: "e.g. Customer fills form → Sales rep follows up → Quote sent → Deal closed → Invoice issued…", ar: "مثلاً: عميل يدخل بياناته → موظف المبيعات يتابع → يتم إرسال عرض السعر → إتمام الصفقة → إصدار الفاتورة…" }, required: true },
              { id: "currentTools", label: { en: "What tools are you using now?", ar: "ما الأدوات التي تستخدمها حالياً؟" }, type: "text", placeholder: { en: "e.g. Excel sheets, WhatsApp, paper, another system", ar: "مثلاً Excel، واتساب، ورقي، نظام آخر" }, required: false },
            ],
          },
          {
            title: { en: "Branding & design", ar: "الهوية والتصميم" },
            icon: Palette,
            fields: [
              { id: "hasLogo", label: { en: "Do you have a logo?", ar: "هل لديك لوجو؟" }, type: "select", options: [
                { en: "Yes, ready to share", ar: "نعم، جاهز للمشاركة" },
                { en: "No, need you to design it", ar: "لا، أحتاجكم لتصميمه" },
              ], required: true },
              { id: "hasBrandColors", label: { en: "Do you have brand colors?", ar: "هل لديك ألوان محددة للهوية؟" }, type: "select", options: [
                { en: "Yes, I have specific colors", ar: "نعم، لدي ألوان محددة" },
                { en: "No, suggest suitable colors", ar: "لا، اقترحوا ألواناً مناسبة" },
              ], required: true },
              { id: "brandColorsDetails", label: { en: "Specify your colors", ar: "حدد ألوانك" }, type: "text", placeholder: { en: "e.g. #2563EB, gold, dark green", ar: "مثلاً #2563EB، ذهبي، أخضر داكن" }, required: false, showIf: { field: "hasBrandColors", equals: "Yes, I have specific colors" } },
              { id: "uiStyle", label: { en: "Preferred UI style", ar: "النمط المفضل للواجهة" }, type: "select", options: [
                { en: "Modern SaaS (clean & minimal)", ar: "Modern SaaS (نظيف وبسيط)" },
                { en: "Dark mode / Premium", ar: "Dark Mode / فاخر" },
                { en: "Colorful & playful", ar: "ملوّن وحيوي" },
                { en: "Classic & professional", ar: "كلاسيكي ومهني" },
                { en: "I trust your design taste", ar: "أثق في ذوقكم" },
              ], required: true },
            ],
          },
          {
            title: { en: "Integrations", ar: "التكاملات" },
            icon: Sparkles,
            fields: [
              { id: "needsWhatsapp", label: { en: "WhatsApp / SMS integration?", ar: "تكامل واتساب / SMS؟" }, type: "select", options: [
                { en: "Email notifications only", ar: "إشعارات بالإيميل فقط", minTier: "starter" },
                { en: "Just notifications via WhatsApp", ar: "إشعارات عبر واتساب فقط", minTier: "growth" },
                { en: "SMS notifications", ar: "إشعارات SMS", minTier: "growth" },
                { en: "Yes, WhatsApp Business API", ar: "نعم، WhatsApp Business API", minTier: "growth" },
                { en: "No", ar: "لا" },
              ], required: true },
              { id: "needsPayment", label: { en: "Payment gateway?", ar: "بوابة دفع؟" }, type: "select", options: [
                { en: "Cash & manual only", ar: "كاش ويدوي فقط", minTier: "starter" },
                { en: "Yes, online payment (Stripe/Paymob/Fawry)", ar: "نعم، دفع أونلاين (Stripe/Paymob/فوري)", minTier: "enterprise" },
                { en: "No, not needed", ar: "لا، غير مطلوب" },
              ], required: true },
              { id: "needsExternalApi", label: { en: "External APIs?", ar: "ربط مع APIs خارجية؟" }, type: "select", options: [
                { en: "Yes, I have specific APIs to integrate", ar: "نعم، لدي APIs محددة للتكامل", minTier: "growth" },
                { en: "ERP integrations (SAP, Oracle, Odoo…)", ar: "تكاملات ERP (SAP, Oracle, Odoo…)", minTier: "enterprise" },
                { en: "Maybe later", ar: "ربما لاحقاً" },
                { en: "No", ar: "لا" },
              ], required: true },
              { id: "externalApiDetails", label: { en: "Which APIs?", ar: "ما هي الـ APIs؟" }, type: "text", placeholder: { en: "e.g. Shipping, accounting software, ERP, Google Maps", ar: "مثلاً شحن، برنامج محاسبة، ERP، خرائط Google" }, required: false, showIf: { field: "needsExternalApi", equals: "Yes, I have specific APIs to integrate" } },
              { id: "needsAuth", label: { en: "Authentication / security level", ar: "مستوى الأمان / تسجيل الدخول" }, type: "select", options: [
                { en: "Basic auth (Email + password)", ar: "أمان أساسي (إيميل + كلمة سر)", minTier: "starter" },
                { en: "Role-based security", ar: "أمان حسب الصلاحيات", minTier: "growth" },
                { en: "Google / Social login", ar: "Google / تسجيل اجتماعي", minTier: "growth" },
                { en: "Phone OTP / 2FA", ar: "OTP / مصادقة ثنائية", minTier: "growth" },
                { en: "Advanced security + Audit logs", ar: "أمان متقدم + سجلات تدقيق", minTier: "enterprise" },
                { en: "All of the above (Enterprise grade)", ar: "كل ما سبق (مستوى Enterprise)", minTier: "enterprise" },
              ], required: true },
            ],
          },
          {
            title: { en: "Languages", ar: "اللغات" },
            icon: Globe,
            fields: [
              { id: "languages", label: { en: "How many languages do you need?", ar: "كم لغة تحتاج؟" }, type: "select", options: [
                { en: "One language", ar: "لغة واحدة", minTier: "starter" },
                { en: "Two languages (e.g. Arabic + English)", ar: "لغتان (مثلاً عربي + إنجليزي)", minTier: "growth" },
                { en: "Multi-language (3+)", ar: "متعدد اللغات (3+)", minTier: "enterprise" },
              ], required: true },
            ],
          },
          {
            title: { en: "Platforms", ar: "المنصات" },
            icon: Globe,
            fields: [
              { id: "platforms", label: { en: "Which platforms do you need?", ar: "ما المنصات التي تحتاجها؟" }, type: "select", options: [
                { en: "Web only (browser-based)", ar: "ويب فقط (متصفح)", minTier: "starter" },
                { en: "Web + Mobile responsive (no app)", ar: "ويب + متجاوب للموبايل (بدون تطبيق)", minTier: "growth" },
                { en: "Web + Mobile App (iOS & Android)", ar: "ويب + تطبيق موبايل (iOS و Android)", minTier: "enterprise" },
                { en: "Mobile App only", ar: "تطبيق موبايل فقط", minTier: "enterprise" },
                { en: "Desktop App", ar: "تطبيق ديسكتوب", minTier: "enterprise" },
              ], required: true },
              { id: "needsOffline", label: { en: "Need offline mode?", ar: "هل تحتاج وضع Offline؟" }, type: "select", options: [
                { en: "Yes, must work offline", ar: "نعم، يجب أن يعمل أوفلاين" },
                { en: "Partially (basic features only)", ar: "جزئياً (وظائف أساسية فقط)" },
                { en: "No, online is fine", ar: "لا، أونلاين كافٍ" },
              ], required: false },
            ],
          },
          {
            title: { en: "Budget & timeline", ar: "الميزانية والموعد" },
            icon: Clock,
            fields: [
              { id: "budget", label: { en: "Estimated budget", ar: "الميزانية التقديرية" }, type: "select", options: [
                { en: "Less than $1,000", ar: "أقل من 1,000$" },
                { en: "$1,000 - $3,000", ar: "1,000$ - 3,000$" },
                { en: "$3,000 - $7,000", ar: "3,000$ - 7,000$" },
                { en: "$7,000 - $15,000", ar: "7,000$ - 15,000$" },
                { en: "$15,000+", ar: "أكثر من 15,000$" },
                { en: "Need a quote", ar: "أحتاج عرض سعر" },
              ], required: true },
              { id: "timeline", label: { en: "Expected delivery time", ar: "الوقت المتوقع للتسليم" }, type: "select", options: [
                { en: "ASAP (2-4 weeks MVP)", ar: "في أسرع وقت (MVP خلال 2-4 أسابيع)" },
                { en: "1 - 2 months", ar: "1 - 2 شهر" },
                { en: "2 - 4 months", ar: "2 - 4 شهور" },
                { en: "4 - 6 months", ar: "4 - 6 شهور" },
                { en: "Flexible / phased delivery", ar: "مرن / تسليم على مراحل" },
              ], required: true },
              { id: "systemEstimateNotice", label: { en: "", ar: "" }, type: "notice", required: false },
            ],
          },
        ];
      case "courses":
        return [
          {
            title: { en: "Field & Category", ar: "المجال والفئة" },
            icon: Target,
            fields: [
              { id: "courseInterest", label: { en: "Course category / field", ar: "مجال الكورس" }, type: "select", options: [
                { en: "Digital Marketing", ar: "التسويق الرقمي" },
                { en: "Paid Ads (Facebook/Google)", ar: "الإعلانات الممولة (فيسبوك/جوجل)" },
                { en: "Freelancing", ar: "العمل الحر" },
                { en: "E-commerce", ar: "التجارة الإلكترونية" },
                { en: "Web Design / Development", ar: "تصميم وتطوير المواقع" },
                { en: "Graphic Design", ar: "تصميم جرافيك" },
                { en: "Video Editing", ar: "مونتاج الفيديو" },
                { en: "Content Creation", ar: "صناعة المحتوى" },
                { en: "AI & Automation", ar: "الذكاء الاصطناعي والأتمتة" },
                { en: "Mini SaaS / Building products", ar: "Mini SaaS / بناء المنتجات" },
                { en: "AI Publishing", ar: "النشر بالذكاء الاصطناعي" },
                { en: "Other", ar: "أخرى" },
              ], required: true },
              { id: "courseInterestOther", label: { en: "Specify your field", ar: "حدد المجال" }, type: "text", placeholder: { en: "Tell us the field you're interested in", ar: "اذكر المجال الذي تهتم به" }, required: false, showIf: { field: "courseInterest", equals: "Other" } },
              { id: "level", label: { en: "Your current level in this field", ar: "مستواك الحالي في هذا المجال" }, type: "select", options: [
                { en: "Absolute Beginner (zero experience)", ar: "مبتدئ تماماً (بدون خبرة)" },
                { en: "Beginner (some basics)", ar: "مبتدئ (بعض الأساسيات)" },
                { en: "Intermediate (working knowledge)", ar: "متوسط (خبرة عملية)" },
                { en: "Advanced (looking to specialize)", ar: "متقدم (أبحث عن التخصص)" },
                { en: "Professional (need to upgrade skills)", ar: "محترف (أحتاج تطوير مهاراتي)" },
              ], required: true },
            ],
          },
          {
            title: { en: "Your Goal", ar: "هدفك" },
            icon: PackageIcon,
            fields: [
              { id: "mainGoal", label: { en: "Main goal from the course", ar: "هدفك الأساسي من الكورس" }, type: "select", options: [
                { en: "Start a freelance career", ar: "بدء مسيرة Freelance" },
                { en: "Launch my own business / project", ar: "إطلاق مشروعي / بيزنس خاص" },
                { en: "Get a job in this field", ar: "الحصول على وظيفة في المجال" },
                { en: "Increase income from current work", ar: "زيادة الدخل من عملي الحالي" },
                { en: "Develop existing business / brand", ar: "تطوير بيزنس / براند قائم" },
                { en: "Personal development / hobby", ar: "تطوير شخصي / هواية" },
                { en: "Switch career", ar: "تغيير مساري المهني" },
              ], required: true },
              { id: "goalDetails", label: { en: "Tell us more about your goal", ar: "اشرح هدفك بشكل أوضح" }, type: "textarea", placeholder: { en: "e.g. Launch a freelance career in 3 months and reach $1000/month", ar: "مثلاً: أبدأ Freelance خلال 3 شهور وأوصل لـ 1000$/شهر" }, required: true },
              { id: "timeline", label: { en: "When do you want to achieve this goal?", ar: "متى تريد تحقيق هذا الهدف؟" }, type: "select", options: [
                { en: "Within 1 month", ar: "خلال شهر" },
                { en: "1-3 months", ar: "1-3 شهور" },
                { en: "3-6 months", ar: "3-6 شهور" },
                { en: "6-12 months", ar: "6-12 شهر" },
                { en: "No specific deadline", ar: "بدون موعد محدد" },
              ], required: true },
            ],
          },
          {
            title: { en: "Available Time & Learning Style", ar: "الوقت المتاح وأسلوب التعلم" },
            icon: Clock,
            fields: [
              { id: "timePerWeek", label: { en: "Hours you can dedicate per week", ar: "عدد الساعات المتاحة أسبوعياً" }, type: "select", options: [
                { en: "Less than 3 hours", ar: "أقل من 3 ساعات" },
                { en: "3-7 hours", ar: "3-7 ساعات" },
                { en: "8-15 hours", ar: "8-15 ساعة" },
                { en: "More than 15 hours", ar: "أكثر من 15 ساعة" },
              ], required: true },
              { id: "preferredFormat", label: { en: "Preferred learning format", ar: "أسلوب التعلم المفضل" }, type: "select", options: [
                { en: "Recorded videos (self-paced)", ar: "فيديوهات مسجلة (وقتك الخاص)" },
                { en: "Live sessions (group)", ar: "جلسات مباشرة (جماعية)" },
                { en: "1-on-1 mentoring", ar: "متابعة فردية (1-on-1)" },
                { en: "Mixed (videos + live)", ar: "مزيج (فيديوهات + مباشر)" },
              ], required: true },
              { id: "preferredLanguage", label: { en: "Preferred language", ar: "اللغة المفضلة" }, type: "select", options: [
                { en: "Arabic", ar: "العربية" },
                { en: "English", ar: "الإنجليزية" },
                { en: "Both", ar: "الاثنان" },
              ], required: true },
              { id: "previousCourses", label: { en: "Did you take similar courses before?", ar: "هل أخذت كورسات مشابهة من قبل؟" }, type: "select", options: [
                { en: "Yes, and I finished them", ar: "نعم، وأنهيتها" },
                { en: "Yes, but didn't finish", ar: "نعم، لكن لم أكملها" },
                { en: "No, this is my first time", ar: "لا، هذه أول مرة" },
              ], required: true },
              { id: "courseRecommendNotice", label: { en: "", ar: "" }, type: "notice", required: false },
            ],
          },
        ];
      default:
        return [];
    }
  };

  // Sections for each selected service (with svcKey attached for grouping)
  const fieldSectionsByService = useMemo(
    () => selectedServices.map((k) => ({ svcKey: k, sections: sectionsForService(k) })),
    [selectedServices],
  );
  const fieldSections = useMemo<FieldSection[]>(
    () => fieldSectionsByService.flatMap((g) => g.sections),
    [fieldSectionsByService],
  );

  const dynamicFields = useMemo(
    () => fieldSections.flatMap((s) => s.fields),
    [fieldSections]
  );

  const validateDynamic = (svcKey?: ServiceKey): boolean => {
    // If svcKey provided, validate only that service's fields. Otherwise validate all.
    const sectionsToCheck = svcKey
      ? sectionsForService(svcKey)
      : fieldSections;
    const fields = sectionsToCheck.flatMap((s) => s.fields);
    for (const f of fields) {
      if (f.showIf && answers[f.showIf.field] !== f.showIf.equals) continue;
      if (f.type === "notice") continue;
      if (f.required && !answers[f.id]?.trim()) {
        toast.error(ui.pleaseFill(tr(f.label)));
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (step === 0 && selectedServices.length === 0) {
      toast.error(ui.pleaseSelect);
      return;
    }
    // Step 1: walk through each selected service one at a time.
    if (step === 1) {
      const currentSvc = selectedServices[detailsSubIndex];
      if (!validateDynamic(currentSvc)) return;
      // If there's another service, advance the sub-step instead of the main step.
      if (detailsSubIndex < selectedServices.length - 1) {
        setDetailsSubIndex((i) => i + 1);
        // Scroll to top of form for clarity.
        if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }
    if (step === 2) {
      const parsed = userInfoSchema.safeParse(user);
      if (!parsed.success) {
        toast.error(ui.invalidInfo);
        return;
      }
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const goBack = () => {
    // Step 1: step back through services first.
    if (step === 1 && detailsSubIndex > 0) {
      setDetailsSubIndex((i) => i - 1);
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    // First step: navigate back to home page.
    if (step === 0) {
      navigate("/");
      return;
    }
    setStep((s) => Math.max(s - 1, 0));
  };

  // Reset / clamp sub-index when selected services change.
  useEffect(() => {
    if (detailsSubIndex >= selectedServices.length) {
      setDetailsSubIndex(Math.max(0, selectedServices.length - 1));
    }
  }, [selectedServices, detailsSubIndex]);

  const handleSubmit = async () => {
    if (selectedServices.length === 0) return;
    setSubmitting(true);
    try {
      const visibleFields = dynamicFields.filter((f) => {
        if (f.type === "notice") return false;
        if (f.showIf && answers[f.showIf.field] !== f.showIf.equals) return false;
        return true;
      });
      const lines = selectedServiceDefs.map((svc) => {
        const tier = PACKAGES.find((p) => p.key === tierOf(svc.key))!;
        return `- ${svc.title.en} → ${tier.name.en} (${fmt(priceOf(svc.key))})`;
      });
      const message = [
        ...(planContext
          ? [
              `Plan: ${planContext.code.toUpperCase()}`,
              ...(planContext.setupRange
                ? [`Calculator setup estimate: ${fmt(planContext.setupRange.low)} - ${fmt(planContext.setupRange.high)}`]
                : []),
              ...(planContext.monthlyRange
                ? [`Calculator monthly estimate: ${fmt(planContext.monthlyRange.low)} - ${fmt(planContext.monthlyRange.high)}`]
                : []),
              ...(planContext.enterpriseFeatureIds && planContext.enterpriseFeatureIds.length
                ? [`Enterprise add-ons: ${planContext.enterpriseFeatureIds.join(", ")}`]
                : []),
            ]
          : []),
        `Market: ${market.name.en} (${market.currency})`,
        `Services (${selectedServiceDefs.length}):`,
        ...lines,
        ``,
        `Estimated total: ${fmt(estimatedPrice)}`,
        `Deposit: ${fmt(depositAmount)}`,
        `WhatsApp: ${user.whatsapp}`,
        "",
        "Details:",
        ...visibleFields.map((f) => `- ${f.label.en}: ${answers[f.id] || "—"}`),
      ].join("\n");

      const { data: leadRow, error } = await supabase
        .from("leads")
        .insert({
          name: user.name,
          email: user.email,
          phone: user.phone,
          message,
          source: `service-request:${selectedServices.join("+")}`,
        })
        .select("id")
        .maybeSingle();
      if (error) throw error;

      const leadId = leadRow?.id ?? null;

      // Notify admin by email (best-effort, non-blocking)
      supabase
        .from("app_settings")
        .select("contact_email, notify_on_new_lead")
        .maybeSingle()
        .then(({ data: settings }) => {
          if (settings?.contact_email && settings.notify_on_new_lead !== false) {
            supabase.functions
              .invoke("send-email", {
                body: {
                  to: settings.contact_email,
                  template: "admin_new_lead",
                  data: {
                    client_name: user.name,
                    client_email: user.email,
                    client_phone: user.phone,
                    whatsapp: user.whatsapp,
                    market: `${market.name.en} (${market.currency})`,
                    services: selectedServiceDefs.map((svc) => ({
                      name: svc.title.en,
                      tier: PACKAGES.find((p) => p.key === tierOf(svc.key))!.name.en,
                      price: fmt(priceOf(svc.key)),
                    })),
                    estimated_total: fmt(estimatedPrice),
                    deposit: fmt(depositAmount),
                    lead_id: leadId,
                    app_url: window.location.origin,
                  },
                },
              })
              .catch(() => {});
          }
        });

      // Fire-and-forget automation webhook (n8n)
      supabase.functions
        .invoke("lead-automation", {
          body: {
            name: user.name,
            email: user.email,
            phone: user.phone,
            whatsapp: user.whatsapp,
            market: market.code,
            currency: market.currency,
            services: selectedServiceDefs.map((svc) => ({
              key: svc.key,
              name: svc.title.en,
              tier: PACKAGES.find((p) => p.key === tierOf(svc.key))!.name.en,
              priceUsd: priceOf(svc.key),
              priceLocal: Math.round(priceOf(svc.key) * effectiveRate),
            })),
            estimatedPriceUsd: estimatedPrice,
            estimatedPriceLocal: Math.round(estimatedPrice * effectiveRate),
            depositUsd: depositAmount,
            depositLocal: Math.round(depositAmount * effectiveRate),
            answers,
            language: lang,
            leadId,
          },
        })
        .catch(() => {});

      // If the user is signed in AND arrived from a plan, also create a
      // subscription_order so the request shows up in the client/admin dashboards
      // exactly like a checkout-initiated order. RLS requires client_user_id = auth.uid().
      if (planContext) {
        try {
          const { data: { user: authUser } } = await supabase.auth.getUser();
          if (authUser) {
            const dbPlan = dbPlans.find((p) => p.code === planContext.code);
            const dbMarket = dbMarkets.find((m) => m.code === dbMarketCodeMap[market.code]);
            const dbPrice = dbPlan && dbMarket ? findPrice(dbPrices, dbPlan.id, dbMarket.id) : undefined;
            if (dbPlan && dbMarket && dbPrice) {
              await supabase.from("subscription_orders").insert({
                client_user_id: authUser.id,
                client_email: user.email,
                client_name: user.name,
                client_phone: user.phone,
                plan_id: dbPlan.id,
                market_id: dbMarket.id,
                billing: "monthly",
                setup_amount_cents: dbPrice.setup_amount_cents,
                monthly_amount_cents: dbPrice.monthly_amount_cents,
                subtotal_amount_cents: dbPrice.setup_amount_cents,
                total_amount_cents: dbPrice.setup_amount_cents,
                currency: dbMarket.currency,
                status: "pending_payment",
                notes: `Created via service request wizard. Lead #${leadId ?? "—"}.`,
              });
            }
          }
        } catch {
          // best-effort — lead is already saved, don't block the success state
        }
      }


      setSubmitted(true);
      setStep(STEPS.length - 1);
      toast.success(ui.success);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : ui.somethingWrong;
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="request" className="py-20 lg:py-28 relative">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-0 left-1/4 h-80 w-80 rounded-full bg-secondary/30 blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-info/30 blur-[120px]" />
      </div>

      <div className="container max-w-3xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-5 py-1.5 text-sm font-semibold text-primary mb-4">
            <Sparkles className="h-4 w-4" />
            {ui.badge}
          </div>
          <h2 className="text-4xl lg:text-5xl mb-3">{ui.heroTitle}</h2>
          <p className="text-foreground/70">{ui.heroDesc}</p>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3 text-xs font-medium text-foreground/60">
            {STEPS.map((s, i) => (
              <div
                key={s.key}
                className={`flex items-center gap-1.5 ${i <= step ? "text-primary" : ""}`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] ${
                    i < step
                      ? "bg-primary text-primary-foreground border-primary"
                      : i === step
                      ? "border-primary text-primary"
                      : "border-border"
                  }`}
                >
                  {i < step ? <Check className="h-3 w-3" /> : i + 1}
                </span>
                <span className="hidden sm:inline">{tr(s.label)}</span>
              </div>
            ))}
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Market / region switcher */}
        <div className="mb-5 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-border bg-card/60 px-4 py-3">
          <div className="text-xs text-foreground/70 flex items-center gap-2">
            <span>🌍</span>
            <span>{isAr ? "اختر سوقك لعرض الأسعار بعملتك:" : "Pick your market to see prices in your currency:"}</span>
          </div>
          <div className="inline-flex items-center gap-1 rounded-full border border-border bg-background p-1">
            {MARKETS.map((m) => {
              const active = market.code === m.code;
              return (
                <button
                  key={m.code}
                  type="button"
                  onClick={() => handleMarketChange(m.code)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
                    active
                      ? "bg-primary text-primary-foreground shadow-glow"
                      : "text-foreground/70 hover:text-foreground"
                  }`}
                >
                  <span>{m.flag}</span>
                  <span>{tr(m.name)}</span>
                  <span className={`text-[10px] ${active ? "opacity-90" : "opacity-60"}`}>{m.currency}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Plan context banner — shown when arriving from Pricing/Calculator */}
        {planContext && (
          <div className="mb-5 rounded-2xl border-2 border-primary/40 bg-primary/5 p-4 sm:p-5">
            <div className="flex items-start gap-3 flex-wrap">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Sparkles className="h-4 w-4 text-primary" />
                <span>
                  {isAr ? "اختيارك:" : "Your choice:"}{" "}
                  <span className="text-primary">
                    {planContext.code === "starter"
                      ? isAr ? "الباقة المبدئية" : "Starter plan"
                      : planContext.code === "growth"
                        ? isAr ? "باقة النمو" : "Growth plan"
                        : isAr ? "باقة المؤسسات" : "Enterprise plan"}
                  </span>
                </span>
              </div>
              {planContext.setupRange && (
                <div className="text-xs text-foreground/70 ms-auto">
                  {isAr ? "تقديرك من الحاسبة:" : "Your calculator estimate:"}{" "}
                  <span className="font-semibold text-foreground">
                    {fmt(planContext.setupRange.low)} – {fmt(planContext.setupRange.high)}
                  </span>
                </div>
              )}
            </div>
            {planContext.enterpriseFeatureIds && planContext.enterpriseFeatureIds.length > 0 && (
              <p className="mt-2 text-xs text-foreground/70">
                {isAr ? "الميزات اللي اخترتها هتتسجل مع طلبك:" : "Your selected features will be saved with your request:"}{" "}
                <span className="font-medium text-foreground">
                  {planContext.enterpriseFeatureIds.length} {isAr ? "ميزة" : "features"}
                </span>
              </p>
            )}
            <p className="mt-2 text-xs text-foreground/60">
              {isAr
                ? "اخترنالك الخدمات المقترحة في الباقة. تقدر تشيل أو تضيف اللي تحبه قبل ما تكمل، ثم بعدها هنملا نموذج لكل خدمة على حدة بتفاصيلها."
                : "We've pre-selected the services included in your plan. Feel free to add or remove any before continuing — you'll then fill a dedicated form for each service."}
            </p>
          </div>
        )}

        <div className="rounded-3xl bg-card border border-border shadow-card p-6 sm:p-8">
          {/* Step 1: Service (multi-select with inline tier picker) */}
          {step === 0 && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h3 className="text-2xl font-semibold mb-1">{ui.pickService}</h3>
                  <p className="text-xs text-foreground/60">
                    {isAr
                      ? "اختر خدمة أو أكثر، وحدّد الباقة المناسبة لكل خدمة. السعر الإجمالي يُحسب تلقائيًا."
                      : "Pick one or more services, choose a tier for each. The total updates automatically."}
                  </p>
                </div>
                {selectedServices.length > 0 && (
                  <div className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-2 text-sm">
                    <div className="text-[11px] text-foreground/60">{ui.estimatedTotal}</div>
                    <div className="text-xl font-bold text-primary">{fmt(estimatedPrice)}</div>
                  </div>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {SERVICES.map((s) => {
                  const Icon = s.icon;
                  const active = selectedServices.includes(s.key);
                  const isRequired = requiredServices.has(s.key);
                  const currentTier = tierOf(s.key);
                  const linePrice = localTierPrice(s, currentTier);
                  return (
                    <div
                      key={s.key}
                      className={`text-left rounded-2xl border p-4 transition-all ${
                        active
                          ? isRequired
                            ? "border-primary bg-primary/10 shadow-card ring-1 ring-primary/30"
                            : "border-primary bg-primary/5 shadow-card"
                          : "border-border bg-background hover:border-primary/50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleService(s.key)}
                        className={`w-full text-left ${isRequired ? "cursor-not-allowed" : ""}`}
                        aria-disabled={isRequired}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                              active ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"
                            }`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold">{tr(s.title)}</span>
                              {isRequired && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-primary bg-primary/15 rounded px-1.5 py-0.5">
                                  <Lock className="h-3 w-3" />
                                  {isAr ? "مضمن في الباقة" : "Included"}
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-foreground/60 mt-0.5">{tr(s.desc)}</div>
                            {!active && (
                              <div className="text-xs text-primary mt-2 font-medium">
                                {ui.from} {fmtLocal(localBasePrice(s))}
                              </div>
                            )}
                          </div>
                          <div
                            className={`h-5 w-5 shrink-0 rounded border-2 flex items-center justify-center ${
                              active ? "bg-primary border-primary" : "border-border"
                            }`}
                          >
                            {isRequired ? (
                              <Lock className="h-3 w-3 text-primary-foreground" />
                            ) : (
                              active && <Check className="h-3.5 w-3.5 text-primary-foreground" />
                            )}
                          </div>
                        </div>
                      </button>

                      {active && (
                        <div className="mt-4 pt-3 border-t border-border space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-foreground/60">
                              {ui.choosePackage}
                            </span>
                            <span className="text-sm font-bold text-primary">{fmtLocal(linePrice)}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {PACKAGES.map((p) => {
                              const tierActive = currentTier === p.key;
                              const tierPrice = localTierPrice(s, p.key);
                              return (
                                <button
                                  key={p.key}
                                  type="button"
                                  onClick={(e) => { e.stopPropagation(); setTierFor(s.key, p.key); }}
                                  className={`rounded-lg border px-2 py-1.5 text-[11px] transition-all ${
                                    tierActive
                                      ? "border-primary bg-primary text-primary-foreground"
                                      : "border-border bg-background hover:border-primary/40"
                                  }`}
                                  title={p.features.map((f) => tr(f)).join(" · ")}
                                >
                                  <div className="font-semibold">{tr(p.name)}</div>
                                  <div className={`text-[10px] mt-0.5 ${tierActive ? "opacity-90" : "opacity-60"}`}>
                                    {fmtLocal(tierPrice)}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 2: Dynamic Questions — one service at a time (wizard style) */}
          {step === 1 && selectedServices.length > 0 && (() => {
            const currentSvcKey = selectedServices[detailsSubIndex] ?? selectedServices[0];
            const currentGroup = fieldSectionsByService.find((g) => g.svcKey === currentSvcKey);
            const currentSvc = SERVICES.find((s) => s.key === currentSvcKey)!;
            const SvcIcon = currentSvc.icon;
            const hasMultiple = selectedServices.length > 1;
            const currentTier: PlanCode = TIER_TO_PLAN_CODE[tierOf(currentSvcKey)];
            const supportsLocking = !!currentSvc.usesPlanPricing;
            // Compute the highest required tier across all *visible* options the user has touched
            // for this service — used to surface an upsell suggestion.
            const recommendedTier: PlanCode = (() => {
              if (!supportsLocking || !currentGroup) return currentTier;
              let max: PlanCode = currentTier;
              for (const sec of currentGroup.sections) {
                for (const f of sec.fields) {
                  if (f.type !== "select" || !f.options) continue;
                  if (f.showIf && answers[f.showIf.field] !== f.showIf.equals) continue;
                  const chosen = answers[f.id];
                  if (!chosen) continue;
                  const opt = f.options.find((o) => o.en === chosen);
                  if (opt?.minTier && PLAN_RANK[opt.minTier] > PLAN_RANK[max]) max = opt.minTier;
                }
              }
              return max;
            })();
            const needsUpgrade = PLAN_RANK[recommendedTier] > PLAN_RANK[currentTier];
            return (
              <div className="space-y-7">
                <div>
                  {hasMultiple && (
                    <div className="mb-3 flex items-center justify-between gap-3 flex-wrap">
                      <div className="text-xs font-semibold text-foreground/60">
                        {isAr
                          ? `الخدمة ${detailsSubIndex + 1} من ${selectedServices.length}`
                          : `Service ${detailsSubIndex + 1} of ${selectedServices.length}`}
                      </div>
                      <div className="flex gap-1">
                        {selectedServices.map((k, i) => (
                          <span
                            key={k}
                            className={`h-1.5 w-6 rounded-full transition-all ${
                              i === detailsSubIndex
                                ? "bg-primary"
                                : i < detailsSubIndex
                                  ? "bg-primary/50"
                                  : "bg-border"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-3 mb-1">
                    {hasMultiple && (
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        <SvcIcon className="h-4 w-4" />
                      </div>
                    )}
                    <h3 className="text-2xl font-semibold">
                      {`${ui.detailsTitleA} ${tr(currentSvc.title)}`}
                    </h3>
                  </div>
                  <p className="text-sm text-foreground/60">{ui.detailsDesc}</p>
                </div>

                {supportsLocking && (
                  <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold">
                          {isAr ? "باقتك الحالية:" : "Your current plan:"}{" "}
                          <span className="text-primary">{tr(PLAN_LABEL[currentTier])}</span>
                        </p>
                        <span className="text-[10px] uppercase tracking-wider opacity-60">
                          {isAr ? "الميزات الأعلى مقفلة 🔒" : "Higher-tier features locked 🔒"}
                        </span>
                      </div>
                      <p className="text-xs text-foreground/70 mt-1 leading-relaxed">
                        {isAr
                          ? "بعض الاختيارات هتظهر مقفلة لو ما تنفعش مع الباقة الحالية. ارجع وحدّث الباقة لو عايز تفعّلها."
                          : "Options above your tier appear locked. Go back to the package step to upgrade and unlock them."}
                      </p>
                      {needsUpgrade && (
                        <div className="mt-3 rounded-xl border border-primary/40 bg-background/60 p-3 flex items-start gap-2">
                          <ArrowUpCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          <div className="text-xs">
                            <span className="font-semibold">
                              {isAr ? "اقتراح ترقية: " : "Upgrade suggestion: "}
                            </span>
                            {isAr
                              ? `بناءً على اختياراتك، باقة ${tr(PLAN_LABEL[recommendedTier])} هي الأنسب.`
                              : `Based on your selections, the ${tr(PLAN_LABEL[recommendedTier])} plan is recommended.`}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {currentGroup && currentGroup.sections.map((section) => {
                const SecIcon = section.icon;
                return (
                  <div key={section.title.en} className="rounded-2xl border border-border bg-background/50 p-5">
                    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <SecIcon className="h-4 w-4" />
                      </div>
                      <h4 className="font-semibold text-base">{tr(section.title)}</h4>
                    </div>
                    <div className="space-y-4">
                      {section.fields.map((f) => {
                        if (f.showIf && answers[f.showIf.field] !== f.showIf.equals) return null;
                        if (f.type === "notice") {
                          const noticeContent: Record<string, { title: { en: string; ar: string }; body: { en: string; ar: string } }> = {
                            designGiftNotice: {
                              title: { en: "🎁 Awesome! We'll help you with a free gift", ar: "🎁 ممتاز! سنساعدك بهدية مجانية" },
                              body: {
                                en: "Designing your logo and basic brand identity for the site is a gift from us. Answer the following questions so we can craft something close to your vision.",
                                ar: "تصميم اللوجو والهوية البصرية الأساسية للموقع هدية منا. جاوب على الأسئلة التالية عشان نوصل لشكل قريب من اللي بتحلم بيه.",
                              },
                            },
                            buildSiteNotice: {
                              title: { en: "🚀 Great! We'll build your website too", ar: "🚀 ممتاز! سننشئ لك موقعك أيضاً" },
                              body: {
                                en: "Without a destination, ads won't convert well. We'll build a high-converting site/landing page tailored to your campaign. Tell us what you need below.",
                                ar: "من غير وجهة للزائر، الإعلانات مش هتجيب نتايج كويسة. هننشئلك موقع/صفحة هبوط مخصصة لحملتك بأعلى معدل تحويل. حدد لنا اللي محتاجه تحت.",
                              },
                            },
                            growthPlanNotice: {
                              title: { en: "📈 We'll craft a growth plan to launch your business", ar: "📈 سنُجهّز لك خطة نمو لإطلاق عملك" },
                              body: {
                                en: "Since you haven't run ads before, our team will prepare a complete growth plan: target audience, suitable platforms, monthly budget, and ready-to-launch creatives — alongside your new website.",
                                ar: "بما إنك لسه ما شغلتش إعلانات، فريقنا هيجهزلك خطة نمو متكاملة: الجمهور المستهدف، المنصات المناسبة، الميزانية الشهرية، وإبداعات جاهزة للإطلاق — جنب موقعك الجديد.",
                              },
                            },
                            flowDesignNotice: {
                              title: { en: "🤖 We'll design the conversation flow for you", ar: "🤖 سنُصمّم لك سيناريو المحادثة بالكامل" },
                              body: {
                                en: "No problem! Our team will craft a tailored conversation flow based on your business type and goal — including greetings, FAQs, lead capture, and smart replies. We'll review it with you before going live.",
                                ar: "لا تقلق! فريقنا سيصمّم سيناريو محادثة مخصص بناءً على نشاطك وهدفك — يشمل الترحيب، الأسئلة الشائعة، جمع بيانات العملاء، والردود الذكية. وسنراجعه معك قبل التشغيل.",
                              },
                            },
                            courseRecommendNotice: {
                              title: { en: "🎯 We'll recommend the perfect course for you", ar: "🎯 سنرشح لك الكورس الأنسب لمستواك وهدفك" },
                              body: {
                                en: "Based on your field, level, goal, and available time — our team will suggest the most suitable course path with a custom learning roadmap. You'll receive the recommendation right after submission.",
                                ar: "بناءً على مجالك ومستواك وهدفك ووقتك المتاح — فريقنا هيرشحلك مسار الكورس الأنسب مع خارطة طريق تعليمية مخصصة. هتوصلك التوصية بعد تأكيد الطلب مباشرة.",
                              },
                            },
                            systemEstimateNotice: {
                              title: { en: "💼 We'll send you a tailored cost estimate & roadmap", ar: "💼 سنرسل لك تقدير تكلفة وخريطة طريق مخصصة" },
                              body: {
                                en: "Based on your system type, scale, integrations, and timeline — our team will prepare a detailed cost range, technical roadmap, and recommended phases. You can then choose between a free consultation call or pay the deposit to start immediately.",
                                ar: "بناءً على نوع النظام، الحجم، التكاملات، والوقت — فريقنا هيجهزلك تقدير تكلفة تفصيلي، خريطة طريق تقنية، والمراحل المقترحة. وبعدها تختار بين مكالمة استشارية مجانية أو دفع العربون للبدء فوراً.",
                              },
                            },
                          };
                          const content = noticeContent[f.id] ?? noticeContent.designGiftNotice;
                          return (
                            <div key={f.id} className="rounded-xl border border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-4 flex gap-3 items-start">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                                <Gift className="h-5 w-5" />
                              </div>
                              <div className="space-y-1">
                                <p className="font-semibold text-sm text-foreground">{tr(content.title)}</p>
                                <p className="text-xs text-foreground/70 leading-relaxed">{tr(content.body)}</p>
                              </div>
                            </div>
                          );
                        }
                        return (
                        <div key={f.id} className="space-y-2">
                          <Label htmlFor={f.id}>
                            {tr(f.label)} {f.required && <span className="text-destructive">*</span>}
                          </Label>
                          {f.type === "select" ? (
                            <>
                              <select
                                id={f.id}
                                value={answers[f.id] || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (!val) { setAnswers({ ...answers, [f.id]: "" }); return; }
                                  const opt = f.options?.find((o) => o.en === val);
                                  // Block selection of locked options
                                  if (supportsLocking && opt && !isOptionUnlocked(currentTier, opt.minTier)) {
                                    toast.error(
                                      isAr
                                        ? `هذا الخيار متاح في باقة ${tr(PLAN_LABEL[opt.minTier!])}. ارجع وحدّث باقتك.`
                                        : `This option is available in ${tr(PLAN_LABEL[opt.minTier!])}. Upgrade your plan to unlock.`,
                                    );
                                    return;
                                  }
                                  setAnswers({ ...answers, [f.id]: val });
                                }}
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <option value="">{ui.selectOption}</option>
                                {f.options?.map((o) => {
                                  const locked = supportsLocking && !isOptionUnlocked(currentTier, o.minTier);
                                  const lockSuffix = locked
                                    ? ` 🔒 ${isAr ? `(متاح في ${tr(PLAN_LABEL[o.minTier!])})` : `(Available in ${tr(PLAN_LABEL[o.minTier!])})`}`
                                    : "";
                                  return (
                                    <option key={o.en} value={o.en} disabled={locked}>
                                      {tr(o)}{lockSuffix}
                                    </option>
                                  );
                                })}
                              </select>
                              {supportsLocking && f.options?.some((o) => !isOptionUnlocked(currentTier, o.minTier)) && (
                                <p className="text-[11px] text-foreground/55 flex items-center gap-1.5 mt-1">
                                  <Lock className="h-3 w-3" />
                                  {isAr
                                    ? "بعض الاختيارات مقفلة — تحتاج باقة أعلى لتفعيلها."
                                    : "Some options are locked — upgrade your plan to unlock them."}
                                </p>
                              )}
                            </>
                          ) : f.type === "textarea" ? (
                            <Textarea
                              id={f.id}
                              placeholder={f.placeholder ? tr(f.placeholder) : undefined}
                              value={answers[f.id] || ""}
                              onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
                              rows={3}
                              maxLength={1000}
                            />
                          ) : f.type === "colorPalette" ? (
                            <ColorPaletteField
                              value={answers[f.id] || ""}
                              onChange={(v) => setAnswers({ ...answers, [f.id]: v })}
                              lang={lang}
                            />
                          ) : (
                            <Input
                              id={f.id}
                              type={f.type}
                              placeholder={f.placeholder ? tr(f.placeholder) : undefined}
                              value={answers[f.id] || ""}
                              onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
                              maxLength={300}
                            />
                          )}
                        </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
              </div>
            );
          })()}

          {/* Step 3: User Info */}
          {step === 2 && (
            <div className="space-y-5">
              <h3 className="text-2xl font-semibold mb-2">{ui.contactInfo}</h3>
              <div className="space-y-2">
                <Label htmlFor="name">{ui.fullName} *</Label>
                <Input id="name" value={user.name} onChange={(e) => setUser({ ...user, name: e.target.value })} maxLength={200} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">{ui.emailLabel} *</Label>
                  <Input id="email" type="email" value={user.email} onChange={(e) => setUser({ ...user, email: e.target.value })} maxLength={320} placeholder="you@gmail.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">{ui.phoneLabel} *</Label>
                  <Input id="phone" type="tel" value={user.phone} onChange={(e) => setUser({ ...user, phone: e.target.value })} maxLength={40} placeholder="+20 100 000 0000" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="whatsapp" className="flex items-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5 text-primary" />
                  {ui.whatsappLabel} *
                </Label>
                <Input id="whatsapp" type="tel" value={user.whatsapp} onChange={(e) => setUser({ ...user, whatsapp: e.target.value })} maxLength={40} placeholder="+20 100 000 0000" />
                <p className="text-xs text-foreground/60">{ui.whatsappNote}</p>
              </div>
            </div>
          )}


          {/* Step 4: Pricing — per-service tier review + grand total */}
          {step === 3 && selectedServices.length > 0 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-2xl font-semibold mb-1">
                  {isAr ? "ملخص الأسعار" : "Pricing summary"}
                </h3>
                <p className="text-sm text-foreground/60">
                  {isAr
                    ? "راجع الباقة المختارة لكل خدمة، يمكنك تعديلها قبل الإرسال."
                    : "Review the tier picked for each service. You can change it before submitting."}
                </p>
              </div>

              <div className="space-y-3">
                {selectedServiceDefs.map((svc) => {
                  const Icon = svc.icon;
                  const currentTier = tierOf(svc.key);
                  return (
                    <div key={svc.key} className="rounded-2xl border border-border bg-background/60 p-4">
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold truncate">{tr(svc.title)}</div>
                            <div className="text-[11px] text-foreground/60">
                              {ui.from} {fmtLocal(localBasePrice(svc))}
                            </div>
                          </div>
                        </div>
                        <div className="text-lg font-bold text-primary shrink-0">{fmtLocal(localTierPrice(svc, currentTier))}</div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {PACKAGES.map((p) => {
                          const tierActive = currentTier === p.key;
                          const tierPrice = localTierPrice(svc, p.key);
                          return (
                            <button
                              key={p.key}
                              type="button"
                              onClick={() => setTierFor(svc.key, p.key)}
                              className={`relative rounded-xl border p-2.5 text-left transition-all ${
                                tierActive
                                  ? "border-primary bg-primary/5 shadow-card"
                                  : "border-border bg-background hover:border-primary/40"
                              }`}
                            >
                              {p.highlight && (
                                <span className={`absolute -top-2 ${isAr ? "left-2" : "right-2"} text-[9px] font-semibold bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full`}>
                                  {ui.popular}
                                </span>
                              )}
                              <div className="text-xs font-semibold">{tr(p.name)}</div>
                              <div className="text-base font-bold mt-0.5">{fmtLocal(tierPrice)}</div>
                              <ul className="mt-1.5 space-y-0.5">
                                {p.features.slice(0, 2).map((f) => (
                                  <li key={f.en} className="text-[10px] text-foreground/60 flex items-start gap-1">
                                    <Check className="h-2.5 w-2.5 text-primary mt-0.5 shrink-0" />
                                    <span className="truncate">{tr(f)}</span>
                                  </li>
                                ))}
                              </ul>
                            </button>
                          );
                        })}
                      </div>

                      {/* Live plan summary — shown for services backed by DB plan pricing */}
                      {svc.usesPlanPricing && svc.planServiceType && (
                        <div className="mt-4">
                          <PlanFeaturesSummary
                            serviceType={svc.planServiceType}
                            tier={
                              currentTier === "basic"
                                ? "starter"
                                : currentTier === "pro"
                                  ? "growth"
                                  : "enterprise"
                            }
                            marketCode={
                              market.code === "egypt"
                                ? "eg"
                                : market.code === "gcc"
                                  ? "gcc"
                                  : "intl"
                            }
                            variant="compact"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-foreground/70">{ui.estimatedTotal}</span>
                  <span className="text-2xl font-bold">{fmt(estimatedPrice)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground/70">{ui.depositToStart}</span>
                  <span className="font-semibold text-primary">{fmt(depositAmount)}</span>
                </div>
              </div>

              <Button
                type="button"
                variant="hero"
                size="lg"
                className="w-full"
                onClick={handleSubmit}
                disabled={submitting}
              >
                <CreditCard />
                {submitting ? ui.submitting : ui.payDeposit(fmt(depositAmount))}
              </Button>
            </div>
          )}

          {/* Step 5: Done */}
          {step === 4 && submitted && (
            <div className="text-center py-6 space-y-4">
              <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                <PartyPopper className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-2xl font-semibold">{ui.requestReceived}</h3>
              <p className="text-foreground/70 max-w-md mx-auto">
                {ui.thankYou(
                  user.name.split(" ")[0],
                  selectedServiceDefs.map((s) => tr(s.title)).join(isAr ? "، " : ", "),
                  user.email,
                )}
              </p>
            </div>
          )}

          {/* Nav buttons */}
          {step < 3 && (() => {
            const inDetails = step === 1;
            const hasNextSvc = inDetails && detailsSubIndex < selectedServices.length - 1;
            const nextSvcKey = hasNextSvc ? selectedServices[detailsSubIndex + 1] : null;
            const nextSvc = nextSvcKey ? SERVICES.find((s) => s.key === nextSvcKey) : null;
            const canGoBack = true;
            const backLabel = step === 0 ? (isAr ? "الرئيسية" : "Home") : ui.back;
            const nextLabel = hasNextSvc && nextSvc
              ? (isAr ? `التالي: ${tr(nextSvc.title)}` : `Next: ${tr(nextSvc.title)}`)
              : ui.continue;
            return (
              <div className="flex items-center justify-between mt-8 pt-6 border-t border-border gap-3 flex-wrap">
                <Button variant="ghost" onClick={goBack} disabled={!canGoBack}>
                  {isAr ? <ChevronRight /> : <ChevronLeft />} {backLabel}
                </Button>
                <Button variant="hero" onClick={goNext}>
                  {nextLabel} {isAr ? <ChevronLeft /> : <ChevronRight />}
                </Button>
              </div>
            );
          })()}
          {step === 3 && (
            <div className="flex items-center justify-start mt-6">
              <Button variant="ghost" onClick={goBack}>
                {isAr ? <ChevronRight /> : <ChevronLeft />} {ui.back}
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
