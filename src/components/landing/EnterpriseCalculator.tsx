import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calculator, MessageCircle, Sparkles } from "lucide-react";

interface FeatureDef {
  id: string;
  group_ar: string;
  group_en: string;
  label_ar: string;
  label_en: string;
  desc_ar: string;
  desc_en: string;
  price: number;
}

const FEATURES: FeatureDef[] = [
  // Core System
  {
    id: "admin_dashboard",
    group_ar: "النظام الأساسي",
    group_en: "Core System",
    label_ar: "لوحة تحكم Admin",
    label_en: "Admin Dashboard",
    desc_ar: "لوحة تحكم كاملة لإدارة المستخدمين والمحتوى والطلبات والتقارير من مكان واحد.",
    desc_en: "Full control panel to manage users, content, orders, and reports in one place.",
    price: 3000,
  },
  {
    id: "multi_role",
    group_ar: "النظام الأساسي",
    group_en: "Core System",
    label_ar: "نظام صلاحيات متعدد",
    label_en: "Multi-role system",
    desc_ar: "أدوار وصلاحيات (مدير، موظف، عميل…) عشان كل واحد يشوف ويعمل اللي يخصه بس.",
    desc_en: "Roles & permissions (admin, staff, client…) so each user only sees what concerns them.",
    price: 2000,
  },
  {
    id: "api_integrations",
    group_ar: "النظام الأساسي",
    group_en: "Core System",
    label_ar: "تكاملات API",
    label_en: "API integrations",
    desc_ar: "ربط النظام بخدمات خارجية (دفع، شحن، CRM، إلخ) لأتمتة كاملة بدون عمل يدوي.",
    desc_en: "Connect your system to external services (payments, shipping, CRM…) for full automation.",
    price: 2500,
  },
  // AI
  {
    id: "ai_chatbot",
    group_ar: "ميزات الذكاء الاصطناعي",
    group_en: "AI Features",
    label_ar: "AI Chatbot",
    label_en: "AI Chatbot",
    desc_ar: "شات بوت ذكي يرد على عملاءك 24/7 ويجاوب على أسئلتهم ويحجزلهم مواعيد.",
    desc_en: "Smart chatbot that answers customers 24/7 and books appointments automatically.",
    price: 2000,
  },
  {
    id: "ai_assistant",
    group_ar: "ميزات الذكاء الاصطناعي",
    group_en: "AI Features",
    label_ar: "مساعد AI متقدم",
    label_en: "Advanced AI assistant",
    desc_ar: "مساعد ذكي يحلل بياناتك ويولّد تقارير وتوصيات ومحتوى تسويقي بشكل تلقائي.",
    desc_en: "AI assistant that analyzes data and auto-generates reports, insights, and marketing content.",
    price: 5000,
  },
  // Automation
  {
    id: "automation_basic",
    group_ar: "الأتمتة",
    group_en: "Automation",
    label_ar: "أتمتة أساسية",
    label_en: "Basic automation workflows",
    desc_ar: "ورك فلوهات بسيطة (إيميل ترحيب، تذكير، إشعارات تلقائية) لتقليل العمل اليدوي.",
    desc_en: "Simple workflows (welcome emails, reminders, auto notifications) to cut manual work.",
    price: 2000,
  },
  {
    id: "automation_advanced",
    group_ar: "الأتمتة",
    group_en: "Automation",
    label_ar: "نظام أتمتة متقدم",
    label_en: "Advanced automation system",
    desc_ar: "أتمتة كاملة لرحلة العميل من أول تسجيل لحد الدفع والمتابعة بدون أي تدخل بشري.",
    desc_en: "Full customer-journey automation from signup to payment and follow-up — hands-off.",
    price: 5000,
  },
  // Marketing
  {
    id: "ads_system",
    group_ar: "نظام التسويق",
    group_en: "Marketing System",
    label_ar: "تكامل نظام إعلانات",
    label_en: "Ads system integration",
    desc_ar: "ربط حملاتك على Meta و Google بالنظام لقياس النتائج وتتبع كل ليد لحد ما يبقى عميل.",
    desc_en: "Connect Meta & Google ads to your system to track every lead until it converts.",
    price: 2000,
  },
  {
    id: "full_funnel",
    group_ar: "نظام التسويق",
    group_en: "Marketing System",
    label_ar: "Funnel كامل",
    label_en: "Full funnel setup",
    desc_ar: "بناء قمع تسويقي متكامل (Landing + Lead Magnet + Email Sequence + Retargeting).",
    desc_en: "Complete funnel build (Landing + Lead Magnet + Email Sequence + Retargeting).",
    price: 4000,
  },
  // Analytics
  {
    id: "dashboard_analytics",
    group_ar: "التحليلات",
    group_en: "Analytics",
    label_ar: "تحليلات لوحة التحكم",
    label_en: "Dashboard analytics",
    desc_ar: "رسوم وإحصائيات حية داخل لوحة التحكم لمتابعة المبيعات والمستخدمين والأداء.",
    desc_en: "Live charts inside your dashboard to track sales, users, and overall performance.",
    price: 1500,
  },
  {
    id: "bi_advanced",
    group_ar: "التحليلات",
    group_en: "Analytics",
    label_ar: "نظام BI متقدم",
    label_en: "Advanced BI system",
    desc_ar: "نظام Business Intelligence متقدم لتحليل عميق ومقارنات وتقارير قابلة للتصدير.",
    desc_en: "Advanced Business Intelligence for deep analysis, comparisons, and exportable reports.",
    price: 3500,
  },
];

const MARKET = {
  egypt: { mult: 0.5, label_ar: "مصر", label_en: "Egypt", currency: "EGP", symbol: "ج.م", rate: 50 },
  gcc: { mult: 1, label_ar: "الخليج", label_en: "GCC", currency: "USD", symbol: "$", rate: 1 },
  international: { mult: 1.3, label_ar: "دولي", label_en: "International", currency: "USD", symbol: "$", rate: 1 },
} as const;

// Base price in USD ($10,000) — covers the foundational custom build:
// architecture, hosting setup, auth, base UI, deployment & 1 month support.
const BASE_PRICE = 10000;

const BASE_INCLUDES_AR = [
  "تحليل احتياجات المشروع وتصميم البنية",
  "إعداد الاستضافة وقاعدة البيانات وربط النطاق",
  "نظام تسجيل دخول آمن (Auth) أساسي",
  "واجهة مستخدم أساسية متجاوبة + هوية بصرية مبدئية",
  "نشر النظام (Deployment) + شهر دعم فني",
];

const BASE_INCLUDES_EN = [
  "Requirements analysis & system architecture",
  "Hosting, database setup & domain wiring",
  "Secure base authentication system",
  "Responsive base UI + initial brand styling",
  "Deployment + 1 month of technical support",
];

// What the user already gets in the Growth plan — Enterprise builds on top of this.
const GROWTH_INCLUDED_AR = [
  "موقع كامل + لوحة تحكم (CMS)",
  "مساعد AI متقدم",
  "أتمتة تسويق كاملة",
  "تقارير شهرية",
  "دعم ذو أولوية",
];
const GROWTH_INCLUDED_EN = [
  "Full website + CMS",
  "Advanced AI assistant",
  "Full marketing automation",
  "Monthly reports",
  "Priority support",
];

// For each Enterprise category, show what's already in Growth and what
// Enterprise adds on top — so the client sees clearly what they're paying extra for.
const GROUP_INFO: Record<
  string,
  { icon: string; ar: string; en: string; growth_ar: string; growth_en: string; extra_ar: string; extra_en: string }
> = {
  "Core System": {
    icon: "🧱",
    ar: "العمود الفقري للنظام: لوحة تحكم، صلاحيات للفريق، وربط بخدمات خارجية.",
    en: "The system backbone: control panel, team permissions, and external integrations.",
    growth_ar: "في النمو: لوحة تحكم جاهزة (CMS) لإدارة الموقع والمحتوى.",
    growth_en: "In Growth: a ready CMS to manage your site & content.",
    extra_ar: "في المؤسسات بتزود: Admin Dashboard مخصص لشغلك، نظام صلاحيات متعدد لكل أعضاء فريقك، وتكاملات API مع أي نظام خارجي بتستخدمه.",
    extra_en: "Enterprise adds: a custom Admin Dashboard, multi-role permissions for your whole team, and API integrations with any external system you use.",
  },
  "AI Features": {
    icon: "🤖",
    ar: "خلي الذكاء الاصطناعي يشتغل بدالك في خدمة العملاء وتحليل البيانات.",
    en: "Let AI work for you in customer service and data analysis.",
    growth_ar: "في النمو: مساعد AI متقدم جاهز للاستخدام في تشغيل المحتوى والتسويق.",
    growth_en: "In Growth: a ready advanced AI assistant for content & marketing.",
    extra_ar: "في المؤسسات بتزود: AI Chatbot مدرب على بيانات شركتك يرد على عملاءك 24/7، ومساعد AI مخصص لتحليل بياناتك وتوليد تقارير حسب احتياجك.",
    extra_en: "Enterprise adds: an AI Chatbot trained on your business data replying 24/7, and a custom AI assistant analyzing your data and generating reports.",
  },
  Automation: {
    icon: "⚙️",
    ar: "النظام بينفّذ المهام المتكررة بدل فريقك تلقائياً.",
    en: "The system runs repetitive tasks for your team automatically.",
    growth_ar: "في النمو: أتمتة تسويق كاملة (إيميلات، تتبّع، متابعات).",
    growth_en: "In Growth: full marketing automation (emails, tracking, follow-ups).",
    extra_ar: "في المؤسسات بتزود: ورك فلوهات داخلية لشركتك (موافقات، تذكيرات، تحديث حالات)، وأتمتة متقدمة لرحلة العميل من أول تسجيل لحد الدفع والمتابعة بدون تدخل بشري.",
    extra_en: "Enterprise adds: internal company workflows (approvals, reminders, status updates) and advanced automation of the full customer journey end-to-end.",
  },
  "Marketing System": {
    icon: "📈",
    ar: "نظام تسويق متكامل من الإعلان لحد الدفع.",
    en: "A full marketing system from ads to payment.",
    growth_ar: "في النمو: أتمتة تسويق + لوحة محتوى جاهزة.",
    growth_en: "In Growth: marketing automation + ready content panel.",
    extra_ar: "في المؤسسات بتزود: ربط مباشر بحملاتك على Meta و Google لتتبع كل ليد، وبناء Funnel كامل (Landing + Lead Magnet + Email Sequence + Retargeting).",
    extra_en: "Enterprise adds: direct Meta & Google ads integration to track every lead, plus a complete funnel build (Landing + Lead Magnet + Email Sequence + Retargeting).",
  },
  Analytics: {
    icon: "📊",
    ar: "اعرف بياناتك بشكل مرئي وقرارات مبنية على أرقام.",
    en: "Visualize your data and make data-driven decisions.",
    growth_ar: "في النمو: تقارير شهرية جاهزة بتوصلك أوتوماتيك.",
    growth_en: "In Growth: ready monthly reports delivered automatically.",
    extra_ar: "في المؤسسات بتزود: تحليلات حية داخل لوحة التحكم لمتابعة المبيعات والمستخدمين لحظة بلحظة، ونظام BI متقدم لتحليل عميق ومقارنات وتقارير قابلة للتصدير.",
    extra_en: "Enterprise adds: live in-dashboard analytics for real-time tracking, plus an advanced BI system for deep analysis, comparisons, and exportable reports.",
  },
};

// Map AR group names to the EN keys used in GROUP_INFO above.
const AR_TO_EN_GROUP: Record<string, string> = {
  "النظام الأساسي": "Core System",
  "ميزات الذكاء الاصطناعي": "AI Features",
  "الأتمتة": "Automation",
  "نظام التسويق": "Marketing System",
  "التحليلات": "Analytics",
};

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export const EnterpriseCalculator = ({ open, onOpenChange }: Props) => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const navigate = useNavigate();

  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [market, setMarket] = useState<keyof typeof MARKET>("gcc");
  const [whatsapp, setWhatsapp] = useState<string | null>(null);
  const [messenger, setMessenger] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("app_settings")
      .select("whatsapp_number, messenger_url")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        setWhatsapp(data?.whatsapp_number ?? null);
        setMessenger(data?.messenger_url ?? null);
      });
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, FeatureDef[]>();
    FEATURES.forEach((f) => {
      const key = isAr ? f.group_ar : f.group_en;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(f);
    });
    return Array.from(map.entries());
  }, [isAr]);

  const selectedFeatures = useMemo(
    () => FEATURES.filter((f) => selected[f.id]),
    [selected],
  );

  const calc = useMemo(() => {
    const featuresSum = selectedFeatures.reduce((sum, f) => sum + f.price, 0);
    const subtotal = featuresSum;
    const marketMult = MARKET[market].mult;
    const setup = subtotal * marketMult;
    const setupLow = Math.round(setup);
    const setupHigh = Math.round(setup * 1.4);
    const monthlyLow = Math.round(setup * 0.1);
    const monthlyHigh = Math.round(setup * 0.2);
    return {
      setupLow,
      setupHigh,
      monthlyLow,
      monthlyHigh,
      featuresSum,
      subtotal,
      marketMult,
    };
  }, [selectedFeatures, market]);

  const currentMarket = MARKET[market];

  // Convert USD → selected market currency. ALL prices in the UI follow the
  // selected market: Egypt → EGP everywhere, GCC/International → USD everywhere.
  const fmtPrice = (usd: number) => {
    const converted = Math.round(usd * currentMarket.rate);
    return currentMarket.currency === "EGP"
      ? `${converted.toLocaleString()} ${currentMarket.symbol}`
      : `$${converted.toLocaleString()}`;
  };

  // Backwards-compatible aliases used across the component.
  const fmtUSD = fmtPrice;
  const fmtFinal = fmtPrice;

  const selectedFeatureLabels = FEATURES.filter((f) => selected[f.id]).map((f) =>
    isAr ? f.label_ar : f.label_en,
  );

  const buildMessage = () => {
    const lines = isAr
      ? [
          "مرحباً، عايز تقدير سعر لنظام Enterprise مخصص 👇",
          "",
          `🌍 السوق: ${MARKET[market].label_ar}`,
          "",
          "✅ الميزات المختارة:",
          ...(selectedFeatureLabels.length
            ? selectedFeatureLabels.map((l) => `• ${l}`)
            : ["• (لا يوجد ميزات إضافية)"]),
          "",
          `💰 تقدير الإعداد: ${fmtFinal(calc.setupLow)} - ${fmtFinal(calc.setupHigh)}`,
          `🔁 الإدارة الشهرية: ${fmtFinal(calc.monthlyLow)} - ${fmtFinal(calc.monthlyHigh)}`,
        ]
      : [
          "Hi, I need an Enterprise system estimate 👇",
          "",
          `🌍 Market: ${MARKET[market].label_en}`,
          "",
          "✅ Selected features:",
          ...(selectedFeatureLabels.length
            ? selectedFeatureLabels.map((l) => `• ${l}`)
            : ["• (no extra features)"]),
          "",
          `💰 Estimated setup: ${fmtFinal(calc.setupLow)} - ${fmtFinal(calc.setupHigh)}`,
          `🔁 Monthly: ${fmtFinal(calc.monthlyLow)} - ${fmtFinal(calc.monthlyHigh)}`,
        ];
    return lines.join("\n");
  };

  const handleContact = () => {
    const msg = encodeURIComponent(buildMessage());
    if (whatsapp) {
      const num = whatsapp.replace(/[^\d]/g, "");
      window.open(`https://wa.me/${num}?text=${msg}`, "_blank");
    } else if (messenger) {
      window.open(messenger, "_blank");
    } else {
      const el = document.getElementById("contact");
      if (el) el.scrollIntoView({ behavior: "smooth" });
      onOpenChange(false);
    }
  };

  const ctaLabel = whatsapp
    ? isAr
      ? "ناقش مشروعك على واتساب"
      : "Discuss your project on WhatsApp"
    : messenger
      ? isAr
        ? "كمّل على ماسنجر"
        : "Continue on Messenger"
      : isAr
        ? "تواصل معنا"
        : "Contact us";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
              <Calculator className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle>
                {isAr ? "حاسبة باقة المؤسسات" : "Enterprise Pricing Calculator"}
              </DialogTitle>
              <DialogDescription>
                {isAr
                  ? "اختار الميزات اللي محتاجها وهنحسبلك تقدير مبدئي للسعر."
                  : "Pick the features you need and we'll estimate your project."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-2">
          {/* Growth baseline banner */}
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Sparkles className="h-4 w-4 text-primary" />
              {isAr
                ? "باقة المؤسسات = كل مزايا باقة النمو + إضافات مخصصة"
                : "Enterprise = everything in Growth + custom add-ons"}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {isAr
                ? "بتاخد كل مميزات باقة النمو كأساس، وبنبني فوقها اللي محتاجه شركتك بالظبط:"
                : "You get all Growth features as a foundation, then we build on top exactly what your business needs:"}
            </p>
            <ul className="mt-2 grid sm:grid-cols-2 gap-x-4 gap-y-1 text-[12px] text-foreground/80">
              {(isAr ? GROWTH_INCLUDED_AR : GROWTH_INCLUDED_EN).map((item) => (
                <li key={item} className="flex items-start gap-1.5">
                  <span className="text-primary mt-0.5">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-muted-foreground/80 mt-3 border-t border-border/50 pt-2">
              {isAr
                ? "👇 اختار من الإضافات اللي تحت اللي محتاجها وهنحسبلك سعرها فوق سعر باقة النمو."
                : "👇 Pick the add-ons below — we'll price them on top of your Growth plan."}
            </p>
          </div>

          {/* Features */}
          <div className="space-y-4">
            {groups.map(([groupName, items]) => {
              const enKey = isAr ? AR_TO_EN_GROUP[groupName] : groupName;
              const info = GROUP_INFO[enKey];
              return (
              <div key={groupName}>
                <div className="mb-2 rounded-lg border border-border/60 bg-muted/30 p-3 space-y-2">
                  <h4 className="text-sm font-bold flex items-center gap-1.5">
                    {info && <span>{info.icon}</span>}
                    <span>{groupName}</span>
                  </h4>
                  {info && (
                    <>
                      <p className="text-[12px] text-muted-foreground leading-snug">
                        {isAr ? info.ar : info.en}
                      </p>
                      <div className="flex items-start gap-1.5 text-[11px] text-foreground/70 bg-background/60 rounded-md p-2 border border-border/40">
                        <span className="text-primary mt-0.5">✓</span>
                        <span>{isAr ? info.growth_ar : info.growth_en}</span>
                      </div>
                      <div className="flex items-start gap-1.5 text-[11px] text-primary/90 bg-primary/5 rounded-md p-2 border border-primary/20">
                        <span className="mt-0.5">+</span>
                        <span className="font-medium">
                          {isAr ? info.extra_ar : info.extra_en}
                        </span>
                      </div>
                    </>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {items.map((f) => {
                    const checked = !!selected[f.id];
                    return (
                      <label
                        key={f.id}
                        htmlFor={f.id}
                        className={`flex flex-col gap-2 rounded-lg border p-3 cursor-pointer transition-all ${
                          checked
                            ? "border-primary/50 bg-primary/5"
                            : "border-border hover:border-primary/30"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2 flex-1">
                            <Checkbox
                              id={f.id}
                              checked={checked}
                              className="mt-0.5"
                              onCheckedChange={(v) =>
                                setSelected((s) => ({ ...s, [f.id]: !!v }))
                              }
                            />
                            <span className="text-sm font-medium leading-tight">
                              {isAr ? f.label_ar : f.label_en}
                            </span>
                          </div>
                          <span className="text-xs font-semibold text-primary whitespace-nowrap">
                            +{fmtUSD(f.price)}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-snug ps-6">
                          {isAr ? f.desc_ar : f.desc_en}
                        </p>
                      </label>
                    );
                  })}
                </div>
              </div>
              );
            })}
          </div>

          {/* Market */}
          <div>
            <Label className="mb-1.5 block">{isAr ? "السوق" : "Market"}</Label>
            <Select
              value={market}
              onValueChange={(v) => setMarket(v as keyof typeof MARKET)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(MARKET) as Array<keyof typeof MARKET>).map((k) => (
                  <SelectItem key={k} value={k}>
                    {isAr ? MARKET[k].label_ar : MARKET[k].label_en} (×
                    {MARKET[k].mult})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Result */}
          <div className="rounded-2xl border-2 border-primary/40 bg-gradient-to-b from-primary/10 to-card p-5 transition-all animate-in fade-in">
            <div className="text-xs font-bold uppercase tracking-wider opacity-60 mb-2">
              {isAr ? "التقدير المبدئي" : "Estimated Range"}
            </div>
            {calc.featuresSum === 0 ? (
              <p className="text-sm opacity-70">
                {isAr
                  ? "ابدأ باختيار الميزات اللي محتاجها وهيظهرلك التقدير هنا تلقائياً."
                  : "Pick the features you need and your estimate will appear here."}
              </p>
            ) : (
              <div className="space-y-4">
                {/* Breakdown */}
                <div className="rounded-lg bg-background/60 border border-border/60 p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between opacity-70">
                    <span>{isAr ? "السعر الأساسي" : "Base Price"}</span>
                    <span>{fmtUSD(0)}</span>
                  </div>
                  <div className="border-t border-border/50 pt-1.5 space-y-1">
                    <div className="font-semibold opacity-80">
                      {isAr ? "الميزات المختارة:" : "Selected features:"}
                    </div>
                    {selectedFeatures.map((f) => (
                      <div key={f.id} className="flex items-center justify-between opacity-80">
                        <span>• {isAr ? f.label_ar : f.label_en}</span>
                        <span className="text-primary">+{fmtUSD(f.price)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between border-t border-border/50 pt-1.5 font-semibold">
                    <span>{isAr ? "المجموع الفرعي" : "Subtotal"}</span>
                    <span>{fmtUSD(calc.subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between opacity-70">
                    <span>
                      × {isAr ? "مُعامل السوق" : "Market"} (
                      {isAr ? MARKET[market].label_ar : MARKET[market].label_en})
                    </span>
                    <span>×{calc.marketMult}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-primary/40 pt-1.5 font-bold text-primary">
                    <span>= {isAr ? "الناتج" : "Result"}</span>
                    <span>{fmtFinal(calc.setupLow)}</span>
                  </div>
                </div>

                <div>
                  <div className="text-xs opacity-70">
                    {isAr ? "الإعداد لمرة واحدة (نطاق)" : "One-Time Setup (range)"}
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold text-primary">
                    {fmtFinal(calc.setupLow)} – {fmtFinal(calc.setupHigh)}
                  </div>
                </div>
                <div>
                  <div className="text-xs opacity-70">
                    {isAr ? "الإدارة الشهرية" : "Monthly Management"}
                  </div>
                  <div className="text-xl sm:text-2xl font-bold">
                    {fmtFinal(calc.monthlyLow)} – {fmtFinal(calc.monthlyHigh)}
                    <span className="text-sm opacity-60 font-normal">
                      {isAr ? " /شهر" : " /month"}
                    </span>
                  </div>
                </div>
              </div>
            )}
            <p className="text-[11px] opacity-60 mt-3">
              {isAr
                ? "* السعر النهائي يتحدد بعد جلسة استشارية مع الفريق."
                : "* Final pricing confirmed after a consultation with our team."}
            </p>
          </div>

          {/* CTA — primary: customize & request via wizard */}
          <Button
            size="lg"
            className="w-full"
            onClick={() => {
              const params = new URLSearchParams();
              params.set("plan", "enterprise");
              params.set("market", market);
              const ids = selectedFeatures.map((f) => f.id).join(",");
              if (ids) params.set("features", ids);
              params.set("setupLow", String(calc.setupLow));
              params.set("setupHigh", String(calc.setupHigh));
              params.set("monthlyLow", String(calc.monthlyLow));
              params.set("monthlyHigh", String(calc.monthlyHigh));
              onOpenChange(false);
              navigate(`/request-service?${params.toString()}`);
            }}
          >
            <Sparkles className="h-4 w-4 me-2" />
            {isAr ? "أكمل طلبي وحدّد بياناتي" : "Continue & customize my request"}
          </Button>

          {/* Secondary: WhatsApp / Messenger quick contact */}
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            onClick={handleContact}
            style={
              !whatsapp && messenger
                ? { borderColor: "#0084FF", color: "#0084FF" }
                : whatsapp
                  ? { borderColor: "#25D366", color: "#25D366" }
                  : undefined
            }
          >
            <MessageCircle className="h-4 w-4 me-2" />
            {ctaLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
