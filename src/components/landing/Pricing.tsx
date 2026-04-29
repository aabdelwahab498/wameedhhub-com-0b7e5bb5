import { useState, useMemo } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  Check,
  Sparkles,
  Globe,
  Zap,
  Bot,
  Megaphone,
  Layout,
  X,
  Star,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Market = "eg" | "gcc" | "intl";
type Billing = "monthly" | "yearly";
type PlanId = "starter" | "growth" | "enterprise";

interface PriceValue {
  setup: number | "custom";
  monthly: number | "custom";
}

const PRICING: Record<Market, Record<PlanId, PriceValue>> = {
  eg: {
    starter:    { setup: 15000,  monthly: 4500 },
    growth:     { setup: 45000,  monthly: 12000 },
    enterprise: { setup: "custom", monthly: "custom" },
  },
  gcc: {
    starter:    { setup: 1500,  monthly: 450 },
    growth:     { setup: 4500,  monthly: 1200 },
    enterprise: { setup: "custom", monthly: "custom" },
  },
  intl: {
    starter:    { setup: 1200,  monthly: 350 },
    growth:     { setup: 3500,  monthly: 950 },
    enterprise: { setup: "custom", monthly: "custom" },
  },
};

const CURRENCY: Record<Market, { code: string; symbol: string; flag: string; label_en: string; label_ar: string }> = {
  eg:   { code: "EGP", symbol: "EGP", flag: "🇪🇬", label_en: "Egypt",         label_ar: "مصر" },
  gcc:  { code: "USD", symbol: "$",   flag: "🇸🇦", label_en: "GCC",           label_ar: "الخليج" },
  intl: { code: "USD", symbol: "$",   flag: "🌍", label_en: "International", label_ar: "دولي" },
};

export const Pricing = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [market, setMarket] = useState<Market>("eg");
  const [billing, setBilling] = useState<Billing>("monthly");
  const [loading, setLoading] = useState<string | null>(null);

  const cur = CURRENCY[market];

  const formatPrice = (val: number | "custom") => {
    if (val === "custom") return isAr ? "حسب الطلب" : "Custom";
    const monthly = billing === "yearly" ? Math.round(val * 0.8) : val;
    return `${cur.symbol === "$" ? "$" : ""}${monthly.toLocaleString()}${cur.symbol !== "$" ? ` ${cur.code}` : ""}`;
  };

  const formatSetup = (val: number | "custom") => {
    if (val === "custom") return isAr ? "حسب الطلب" : "Custom";
    return `${cur.symbol === "$" ? "$" : ""}${val.toLocaleString()}${cur.symbol !== "$" ? ` ${cur.code}` : ""}`;
  };

  const plans = useMemo(() => [
    {
      id: "starter" as PlanId,
      name: isAr ? "البداية" : "Starter",
      label: isAr ? "للبدء والتجربة" : "For Starting & Testing",
      desc: isAr ? "ابدأ حضورك الرقمي" : "Start your digital presence",
      cta: isAr ? "ابدأ الآن" : "Get Started",
      popular: false,
      features: {
        website: isAr ? "صفحة هبوط بسيطة" : "Simple landing page",
        automation: isAr ? "أتمتة أساسية" : "Basic automation",
        ai: false,
        marketing: isAr ? "إعلانات أساسية" : "Basic ads setup",
        extras: [
          isAr ? "ميزات محدودة" : "Limited features",
          isAr ? "دعم بالبريد" : "Email support",
          isAr ? "تقارير شهرية" : "Monthly reports",
        ],
      },
    },
    {
      id: "growth" as PlanId,
      name: isAr ? "النمو" : "Growth",
      label: isAr ? "الأكثر طلبًا" : "Most Popular",
      desc: isAr ? "وسّع أعمالك بالأتمتة والذكاء الاصطناعي" : "Scale your business with automation",
      cta: isAr ? "ابدأ النمو" : "Start Growing",
      popular: true,
      features: {
        website: isAr ? "موقع/تطبيق متكامل" : "Full Website / App",
        automation: isAr ? "أتمتة متقدمة" : "Advanced automation",
        ai: isAr ? "مساعد ذكاء اصطناعي" : "AI assistant integrated",
        marketing: isAr ? "إدارة إعلانات كاملة" : "Full ad management",
        extras: [
          isAr ? "تكامل واتساب" : "WhatsApp integration",
          isAr ? "تحليلات متقدمة" : "Advanced analytics",
          isAr ? "دعم أولوية" : "Priority support",
          isAr ? "تحسين شهري مستمر" : "Continuous optimization",
        ],
      },
    },
    {
      id: "enterprise" as PlanId,
      name: isAr ? "المؤسسات" : "Enterprise",
      label: isAr ? "للشركات المتوسعة" : "For Scaling Companies",
      desc: isAr ? "تحول رقمي كامل" : "Full digital transformation",
      cta: isAr ? "تواصل معنا" : "Contact Us",
      popular: false,
      features: {
        website: isAr ? "نظام مخصص" : "Custom system",
        automation: isAr ? "أتمتة كاملة عبر الأقسام" : "Full cross-dept automation",
        ai: isAr ? "ذكاء اصطناعي متقدم" : "Advanced AI workflows",
        marketing: isAr ? "إعلانات متعددة المنصات" : "Multi-channel ads",
        extras: [
          isAr ? "مدير حساب مخصص" : "Dedicated account manager",
          isAr ? "تكاملات مخصصة (n8n / Webhooks)" : "Custom integrations",
          isAr ? "اتفاقية مستوى خدمة (SLA)" : "SLA guarantees",
          isAr ? "قابلية توسع عالية" : "High scalability",
        ],
      },
    },
  ], [isAr]);

  const handleCheckout = async (planId: PlanId, name: string, monthly: number | "custom") => {
    if (planId === "enterprise" || monthly === "custom") {
      const el = document.getElementById("contact");
      if (el) el.scrollIntoView({ behavior: "smooth" });
      return;
    }
    setLoading(planId);
    try {
      const amountUsd = market === "eg" ? Math.round((monthly as number) / 30) : (monthly as number);
      const cents = Math.max(50, amountUsd * 100);
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: { plan: planId, planName: `${name} - ${billing}`, amount: cents },
      });
      if (error) throw error;
      if (data?.url) window.open(data.url, "_blank");
      else throw new Error("No checkout URL returned");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Checkout error");
    } finally {
      setLoading(null);
    }
  };

  const FeatureRow = ({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string | boolean }) => (
    <li className="flex items-start gap-3 text-sm">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="flex-1">
        <div className="text-xs opacity-60 font-medium">{label}</div>
        {value === false ? (
          <div className="opacity-40 line-through text-xs">—</div>
        ) : (
          <div className="font-medium">{value === true ? "✓" : value}</div>
        )}
      </div>
    </li>
  );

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
              ? "إعداد لمرة واحدة + اشتراك شهري للإدارة والتحسين."
              : "One-time setup + monthly subscription for management and optimization."}
          </p>
        </div>

        {/* Market + Billing toggles */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-center justify-center mb-10">
          {/* Market selector */}
          <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-card">
            {(Object.keys(CURRENCY) as Market[]).map((m) => (
              <button
                key={m}
                onClick={() => setMarket(m)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                  market === m
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "text-foreground/70 hover:text-foreground"
                }`}
              >
                <span className="me-1.5">{CURRENCY[m].flag}</span>
                {isAr ? CURRENCY[m].label_ar : CURRENCY[m].label_en}
              </button>
            ))}
          </div>

          {/* Billing toggle */}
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

        {/* Pricing cards */}
        <div className="grid md:grid-cols-3 gap-5 sm:gap-6 max-w-6xl mx-auto items-stretch">
          {plans.map((p) => {
            const price = PRICING[market][p.id];
            const isPopular = p.popular;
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

                <div className="p-6 sm:p-7">
                  <h3 className="text-xl sm:text-2xl">{p.name}</h3>
                  <p className="text-xs font-semibold text-primary mt-1">{p.label}</p>
                  <p className="text-sm opacity-70 mt-2 mb-5">{p.desc}</p>

                  {/* Setup */}
                  <div className="rounded-2xl bg-muted/50 border border-border/50 p-4 mb-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider opacity-60 mb-1">
                      {isAr ? "الإعداد لمرة واحدة" : "One-Time Setup"}
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-xs opacity-60">{isAr ? "يبدأ من" : "Starting from"}</span>
                      <span className="text-2xl font-bold">{formatSetup(price.setup)}</span>
                    </div>
                    <div className="text-[11px] opacity-60 mt-1">
                      {isAr ? "بناء النظام كاملاً" : "Full system build"}
                    </div>
                  </div>

                  {/* Monthly */}
                  <div className={`rounded-2xl p-4 mb-5 border ${isPopular ? "bg-primary/10 border-primary/30" : "bg-secondary/40 border-border/50"}`}>
                    <div className="text-[11px] font-bold uppercase tracking-wider opacity-60 mb-1">
                      {isAr ? "الإدارة الشهرية" : "Monthly Management"}
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl sm:text-4xl font-bold">{formatPrice(price.monthly)}</span>
                      {price.monthly !== "custom" && (
                        <span className="opacity-70 text-sm">{isAr ? "/شهر" : "/month"}</span>
                      )}
                    </div>
                    <div className="text-[11px] opacity-60 mt-1">
                      {isAr ? "تشغيل + تحسين + دعم" : "Operation + optimization + support"}
                    </div>
                  </div>

                  {/* Features */}
                  <ul className="space-y-3 mb-6">
                    <FeatureRow icon={Layout}    label={isAr ? "الموقع/النظام" : "Website / System"} value={p.features.website} />
                    <FeatureRow icon={Zap}        label={isAr ? "الأتمتة" : "Automation"}             value={p.features.automation} />
                    <FeatureRow icon={Bot}        label={isAr ? "الذكاء الاصطناعي" : "AI"}             value={p.features.ai} />
                    <FeatureRow icon={Megaphone}  label={isAr ? "التسويق" : "Marketing"}              value={p.features.marketing} />
                  </ul>

                  <ul className="space-y-2 mb-6 pt-4 border-t border-border/50">
                    {p.features.extras.map((f, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Check className={`h-4 w-4 shrink-0 mt-0.5 ${isPopular ? "text-primary" : "text-primary/70"}`} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    variant={isPopular ? "hero" : "glow"}
                    size="lg"
                    className="w-full"
                    disabled={loading === p.id}
                    onClick={() => handleCheckout(p.id, p.name, price.monthly)}
                  >
                    {loading === p.id ? "…" : p.cta}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Comparison table */}
        <div className="mt-16 max-w-5xl mx-auto">
          <h3 className="text-2xl sm:text-3xl text-center mb-6">
            {isAr ? "مقارنة الباقات" : "Compare Plans"}
          </h3>
          <div className="rounded-3xl border border-border bg-card shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-start p-4 font-bold">{isAr ? "الميزة" : "Feature"}</th>
                    <th className="p-4 font-bold">{isAr ? "البداية" : "Starter"}</th>
                    <th className="p-4 font-bold text-primary">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 fill-current" />
                        {isAr ? "النمو" : "Growth"}
                      </span>
                    </th>
                    <th className="p-4 font-bold">{isAr ? "المؤسسات" : "Enterprise"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {[
                    { f: isAr ? "الموقع" : "Website",       v: [isAr ? "أساسي" : "Basic", isAr ? "كامل" : "Full", isAr ? "مخصص" : "Custom"] },
                    { f: isAr ? "الأتمتة" : "Automation",   v: [isAr ? "أساسية" : "Basic", isAr ? "متقدمة" : "Advanced", isAr ? "كاملة" : "Full"] },
                    { f: isAr ? "الذكاء الاصطناعي" : "AI",  v: [false, true, isAr ? "متقدم" : "Advanced"] },
                    { f: isAr ? "الإعلانات" : "Ads",        v: [isAr ? "أساسية" : "Basic", isAr ? "كاملة" : "Full", isAr ? "متقدمة" : "Advanced"] },
                    { f: isAr ? "تكامل واتساب" : "WhatsApp", v: [false, true, true] },
                    { f: isAr ? "مدير حساب" : "Account Manager", v: [false, false, true] },
                    { f: isAr ? "تقارير" : "Reports", v: [isAr ? "شهرية" : "Monthly", isAr ? "أسبوعية" : "Weekly", isAr ? "فورية" : "Real-time"] },
                  ].map((row, i) => (
                    <tr key={i} className="hover:bg-muted/30 transition-colors">
                      <td className="p-4 font-medium">{row.f}</td>
                      {row.v.map((cell, j) => (
                        <td key={j} className={`p-4 text-center ${j === 1 ? "bg-primary/5" : ""}`}>
                          {cell === true ? (
                            <Check className="h-5 w-5 text-primary mx-auto" />
                          ) : cell === false ? (
                            <X className="h-5 w-5 text-foreground/30 mx-auto" />
                          ) : (
                            <span className="text-sm">{cell}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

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
    </section>
  );
};
