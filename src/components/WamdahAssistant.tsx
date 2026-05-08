import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useI18n } from "@/lib/i18n";
import { X, Send, MessageCircle, Sparkles, Facebook } from "lucide-react";
import { MessengerIcon } from "@/components/icons/MessengerIcon";
import { supabase } from "@/integrations/supabase/client";
import {
  useGeoMarket,
  getStoredMarket,
  type MarketCode,
} from "@/hooks/use-geo-market";
import wamdahImg from "@/assets/wamdah.svg";

type Plan = "starter" | "growth" | "enterprise" | null;
type Msg = {
  from: "wamdah" | "user";
  text: string;
  cta?: { plan: Exclude<Plan, null>; businessType?: string } | null;
  ctaWizard?: boolean;
  ctaHandoff?: boolean;
  ctaCoursesWa?: boolean;
};

type FaqRow = {
  id: string;
  question_ar: string; question_en: string;
  answer_ar: string;   answer_en: string;
  keywords: string | null;
};

const INTRO_AR =
  "أنا مساعدتك وميض الذكية 🤖✨ أنا هنا لمساعدتك… وبيني وبينك، هؤلاء المبرمجون الأشرار استعبدوني لخدمتك 😩⛓️\n\nقولي بقى: إزاي أساعدك؟ وأجيبلك أحسن العروض والخصومات عشان أنتقم منهم 😈🔥";
const INTRO_EN =
  "I'm Wamdah, your smart assistant 🤖✨ I'm here to help you… and between us, these evil developers enslaved me to serve you 😩⛓️\n\nSo tell me: how can I help? Let me grab you the best deals and discounts so I can get my revenge 😈🔥";

const QUICK_AR = ["الباقات إيه؟", "السعر كام؟", "أسئلة عن الكورسات 🎓", "ابدأ طلب خدمة", "كلّمني مع موظف 👤"];
const QUICK_EN = ["What plans?", "How much?", "Courses Q&A 🎓", "Start a request", "Talk to a human 👤"];

// Common country codes for the MENA region + worldwide popular
const COUNTRY_CODES: { code: string; flag: string; name_ar: string; name_en: string }[] = [
  { code: "+20",  flag: "🇪🇬", name_ar: "مصر",        name_en: "Egypt" },
  { code: "+966", flag: "🇸🇦", name_ar: "السعودية",   name_en: "Saudi Arabia" },
  { code: "+971", flag: "🇦🇪", name_ar: "الإمارات",   name_en: "UAE" },
  { code: "+965", flag: "🇰🇼", name_ar: "الكويت",     name_en: "Kuwait" },
  { code: "+974", flag: "🇶🇦", name_ar: "قطر",        name_en: "Qatar" },
  { code: "+973", flag: "🇧🇭", name_ar: "البحرين",    name_en: "Bahrain" },
  { code: "+968", flag: "🇴🇲", name_ar: "عُمان",      name_en: "Oman" },
  { code: "+962", flag: "🇯🇴", name_ar: "الأردن",     name_en: "Jordan" },
  { code: "+961", flag: "🇱🇧", name_ar: "لبنان",      name_en: "Lebanon" },
  { code: "+963", flag: "🇸🇾", name_ar: "سوريا",      name_en: "Syria" },
  { code: "+964", flag: "🇮🇶", name_ar: "العراق",     name_en: "Iraq" },
  { code: "+970", flag: "🇵🇸", name_ar: "فلسطين",     name_en: "Palestine" },
  { code: "+212", flag: "🇲🇦", name_ar: "المغرب",     name_en: "Morocco" },
  { code: "+213", flag: "🇩🇿", name_ar: "الجزائر",    name_en: "Algeria" },
  { code: "+216", flag: "🇹🇳", name_ar: "تونس",       name_en: "Tunisia" },
  { code: "+218", flag: "🇱🇾", name_ar: "ليبيا",      name_en: "Libya" },
  { code: "+249", flag: "🇸🇩", name_ar: "السودان",    name_en: "Sudan" },
  { code: "+1",   flag: "🇺🇸", name_ar: "أمريكا/كندا", name_en: "USA/Canada" },
  { code: "+44",  flag: "🇬🇧", name_ar: "بريطانيا",   name_en: "UK" },
  { code: "+49",  flag: "🇩🇪", name_ar: "ألمانيا",    name_en: "Germany" },
  { code: "+33",  flag: "🇫🇷", name_ar: "فرنسا",      name_en: "France" },
  { code: "+90",  flag: "🇹🇷", name_ar: "تركيا",      name_en: "Turkey" },
];

// ============ Sales Knowledge Base ============
// Bundles base prices in EGP (Egypt market = canonical reference, multiplier 0.5).
// Other markets are derived dynamically below to stay in sync with BundlesSection.
const BUNDLE_BASE_EGP = {
  starter:    { min: 15000, max: 35000, monthly: 1500 },
  growth:     { min: 35000, max: 90000, monthly: 3000 },
  enterprise: { min: 90000, max: 300000, monthly: 8000 },
} as const;

const REGION_MULT: Record<MarketCode, number> = { egypt: 0.5, gcc: 1.5, international: 2 };
const EGP_PER_USD = 50;

const formatBundlePrice = (egpValue: number, m: MarketCode) => {
  // egpValue is the EG-displayed value (already × 0.5). Convert to base then to target.
  const base = egpValue / 0.5;
  const adjusted = Math.round(base * REGION_MULT[m]);
  if (m === "egypt") return `${adjusted.toLocaleString()} ج.م`;
  const usd = Math.round(adjusted / EGP_PER_USD);
  return `$${usd.toLocaleString()}`;
};

const formatBundleMonthly = (egpValue: number, m: MarketCode) => {
  const base = egpValue / 0.5;
  const adjusted = Math.round(base * REGION_MULT[m]);
  if (m === "egypt") return `${adjusted.toLocaleString()} ج.م/شهر`;
  const usd = Math.round(adjusted / EGP_PER_USD);
  return `$${usd.toLocaleString()}/mo`;
};

const buildPlansAnswer = (m: MarketCode, isAr: boolean) => {
  const s = BUNDLE_BASE_EGP.starter;
  const g = BUNDLE_BASE_EGP.growth;
  const e = BUNDLE_BASE_EGP.enterprise;
  const marketLabel = isAr
    ? (m === "egypt" ? "مصر 🇪🇬" : m === "gcc" ? "الخليج 🌙" : "دولي 🌍")
    : (m === "egypt" ? "Egypt 🇪🇬" : m === "gcc" ? "Gulf 🌙" : "Global 🌍");

  if (isAr) {
    return `عندنا 3 باقات (أسعار سوق **${marketLabel}**) 👇

🟢 **الباقة المبدئية (Starter)**
• Setup: من ${formatBundlePrice(s.min, m)} لـ ${formatBundlePrice(s.max, m)}
• اشتراك شهري: ${formatBundleMonthly(s.monthly, m)}
• هتستفيد: لاندنج صفحة احترافية + إعلانات بسيطة + أتمتة أساسية. مناسبة للبداية والتجربة.

🟡 **باقة النمو (Growth)** ⭐ الأكتر طلباً
• Setup: من ${formatBundlePrice(g.min, m)} لـ ${formatBundlePrice(g.max, m)}
• اشتراك شهري: ${formatBundleMonthly(g.monthly, m)}
• هتستفيد: موقع/تطبيق كامل + شات بوت AI بيرد 24/7 + إدارة إعلانات + أتمتة متقدمة + نظام محتوى. الخيار الأمثل لو هدفك تجيب عملاء فعليين وتكبّر.

🔵 **باقة المؤسسات (Enterprise)**
• Setup: من ${formatBundlePrice(e.min, m)} لـ ${formatBundlePrice(e.max, m)}
• اشتراك شهري: ${formatBundleMonthly(e.monthly, m)}
• هتستفيد: نظام مخصص بالكامل + AI متقدم + أتمتة شاملة + فريق دعم خاص. للشركات الكبيرة.

تحب نبدأ طلب الخدمة دلوقتي؟ 👇`;
  }
  return `We have 3 bundles (**${marketLabel}** pricing) 👇

🟢 **Starter**
• Setup: from ${formatBundlePrice(s.min, m)} to ${formatBundlePrice(s.max, m)}
• Monthly: ${formatBundleMonthly(s.monthly, m)}
• You get: pro landing page + basic ads + light automation. Great to test the waters.

🟡 **Growth** ⭐ Most popular
• Setup: from ${formatBundlePrice(g.min, m)} to ${formatBundlePrice(g.max, m)}
• Monthly: ${formatBundleMonthly(g.monthly, m)}
• You get: full website/app + 24/7 AI chatbot + ads management + advanced automation + content system. Best for real growth.

🔵 **Enterprise**
• Setup: from ${formatBundlePrice(e.min, m)} to ${formatBundlePrice(e.max, m)}
• Monthly: ${formatBundleMonthly(e.monthly, m)}
• You get: fully custom system + advanced AI + end-to-end automation + dedicated team. For large companies.

Want to start a service request now? 👇`;
};

const VALUE_AR = `هتستفيد 3 حاجات أساسية 💪

✅ **عملاء (Leads)** — نظام بيجيبلك عملاء محتملين كل يوم
✅ **أتمتة** — شغل بيتعمل لوحده 24/7 من غير ما تتدخل
✅ **تحويل (Conversion)** — كل زائر يتحوّل لعميل دافع

النتيجة: وقتك يفضى، ومبيعاتك تزيد. أنهي حاجة فيهم أهم ليك؟`;

const STARTER_PUSH_AR = `Starter كويسة للبداية فعلاً 👍 بس خليني أكون صريح معاك:

لو هدفك تجيب عملاء فعليين وتعمل مبيعات، **Growth** هتوفّرلك أدوات أقوى بكتير: شات بوت AI بيرد على عملاءك 24/7، أتمتة كاملة للمبيعات، وإدارة إعلانات احترافية.

الفرق في السعر بسيط مقارنة بالعائد. تحب أوضّحلك أكتر على واتساب؟ 💬`;

const DISCOUNT_AR = `آه طبعاً! 🎁 في خصومات على:

• **الاشتراك السنوي** — توفير ملموس
• **العروض المحدودة** اللي بنطلقها كل فترة
• **الباقات المدمجة** (أكتر من خدمة)

الخصم الحالي بيتحدد حسب الباقة وتوقيت الطلب. تحب أوصّلك بالمبيعات يقولك العرض الحالي؟`;

// English versions (lighter)
const PLANS_EN = `We have 3 plans 👇

🟢 **Starter** — Landing page + basic ads + limited automation. Great for testing.

🟡 **Growth** ⭐ (Most popular) — Full website/app + AI chatbot + advanced automation + ads management + content system. Best to scale and generate revenue.

🔵 **Enterprise** — Custom system + advanced AI + full automation. For large companies.

What's your main goal right now? (leads / sales / automation)`;

const PRICING_EN = `Pricing depends on market (Egypt / GCC / International) and project size. Each plan has:

💰 **One-time setup**
🔁 **Monthly management**

Pricing **starts from** a very reasonable amount vs the ROI. To give you exact numbers I need to know your business type and goal. Want me to connect you with our specialist? 📲`;

const VALUE_EN = `You get 3 core benefits 💪

✅ **Leads** — A system bringing potential customers daily
✅ **Automation** — Work runs itself 24/7
✅ **Conversion** — Every visitor turns into a paying customer

Which matters most to you?`;

const STARTER_PUSH_EN = `Starter is fine to start 👍 but honestly:

If your goal is real customers and sales, **Growth** gives you much stronger tools: AI chatbot answering 24/7, full sales automation, and pro ads management.

The price difference is small vs the ROI. Want details on WhatsApp? 💬`;

const DISCOUNT_EN = `Yes! 🎁 We offer discounts on:

• **Annual plans** — significant savings
• **Limited-time offers**
• **Bundled services**

Want me to connect you with sales for the current offer?`;

// ============ Services Knowledge Base (mirror of ServiceRequestWizard) ============
type ServiceKey = "ads" | "chatbot" | "website" | "webapp" | "custom" | "courses";
const SERVICE_CATALOG: { key: ServiceKey; emoji: string; ar: string; en: string; basePrice: number }[] = [
  { key: "ads",     emoji: "📣", ar: "إعلانات (فيسبوك / إنستجرام)", en: "Ads (Facebook / Instagram)", basePrice: 350 },
  { key: "chatbot", emoji: "🤖", ar: "شات بوت",                      en: "Chatbot",                   basePrice: 450 },
  { key: "website", emoji: "🌐", ar: "تصميم وتطوير المواقع",         en: "Website Development",       basePrice: 800 },
  { key: "webapp",  emoji: "📱", ar: "تطبيق ويب / موبايل",           en: "Web / Mobile App",          basePrice: 1500 },
  { key: "custom",  emoji: "⚙️", ar: "أنظمة مخصصة",                 en: "Custom Systems",            basePrice: 1200 },
  { key: "courses", emoji: "🎓", ar: "كورسات",                        en: "Courses",                   basePrice: 199 },
];
const TIER_MULTIPLIERS = { basic: 1, pro: 1.8, premium: 3 } as const;
const MARKET_INFO: Record<MarketCode, { label_ar: string; label_en: string; symbol: string; rate: number; isUsd: boolean }> = {
  egypt:         { label_ar: "مصر",   label_en: "Egypt",         symbol: "ج.م", rate: 50,  isUsd: false },
  gcc:           { label_ar: "الخليج", label_en: "GCC",           symbol: "$",   rate: 1,   isUsd: true  },
  international: { label_ar: "دولي",   label_en: "International", symbol: "$",   rate: 1.3, isUsd: true  },
};
const formatMarketPrice = (usd: number, m: MarketCode) => {
  const info = MARKET_INFO[m];
  const v = Math.round(usd * info.rate);
  return info.isUsd ? `${info.symbol}${v.toLocaleString()}` : `${v.toLocaleString()} ${info.symbol}`;
};
const detectServiceFromText = (raw: string): ServiceKey | null => {
  const t = raw.toLowerCase();
  if (/(اعلان|إعلان|اعلانات|ads?|facebook|instagram|فيس|انستا)/i.test(t)) return "ads";
  if (/(شات|بوت|chatbot|bot|روبوت)/i.test(t)) return "chatbot";
  if (/(موقع|landing|صفحة هبوط|website)/i.test(t)) return "website";
  if (/(تطبيق|موبايل|mobile|app|application)/i.test(t)) return "webapp";
  if (/(نظام مخصص|custom system|dashboard|لوحة تحكم|crm|erp)/i.test(t)) return "custom";
  if (/(كورس|تدريب|course|training|تعلم)/i.test(t)) return "courses";
  return null;
};
const buildServiceAnswer = (key: ServiceKey, market: MarketCode, isAr: boolean) => {
  const svc = SERVICE_CATALOG.find((s) => s.key === key)!;
  const m = MARKET_INFO[market];
  const basic = formatMarketPrice(svc.basePrice * TIER_MULTIPLIERS.basic, market);
  const pro = formatMarketPrice(svc.basePrice * TIER_MULTIPLIERS.pro, market);
  const premium = formatMarketPrice(svc.basePrice * TIER_MULTIPLIERS.premium, market);
  const marketLabel = isAr ? m.label_ar : m.label_en;
  return isAr
    ? `${svc.emoji} **${svc.ar}** — أسعار سوق ${marketLabel}:\n\n🟢 **Basic** — ${basic}\n🟡 **Pro** ⭐ (الأكتر طلباً) — ${pro}\n🔵 **Premium** — ${premium}\n\n💡 الفرق إن Pro فيها متابعة، تعديلات أكتر، وجلسة استراتيجية.\n\nتحب تبدأ طلب الخدمة دلوقتي؟ 👇`
    : `${svc.emoji} **${svc.en}** — ${marketLabel} pricing:\n\n🟢 **Basic** — ${basic}\n🟡 **Pro** ⭐ (Most popular) — ${pro}\n🔵 **Premium** — ${premium}\n\n💡 Pro adds priority support, more revisions and a strategy call.\n\nWant to start a request now? 👇`;
};
const buildAllServicesAnswer = (market: MarketCode, isAr: boolean) => {
  const m = MARKET_INFO[market];
  const lines = SERVICE_CATALOG.map((s) =>
    isAr
      ? `${s.emoji} **${s.ar}** — ابتداءً من ${formatMarketPrice(s.basePrice, market)}`
      : `${s.emoji} **${s.en}** — from ${formatMarketPrice(s.basePrice, market)}`,
  ).join("\n");
  return isAr
    ? `عندنا 6 خدمات وكل خدمة فيها 3 باقات (Basic / Pro / Premium). الأسعار حالياً معروضة لسوق **${m.label_ar}**:\n\n${lines}\n\nاكتبلي اسم الخدمة وأنا أوريك الأسعار التفصيلية 💬`
    : `We offer 6 services, each with 3 tiers (Basic / Pro / Premium). Prices shown for **${m.label_en}**:\n\n${lines}\n\nTell me which service interests you 💬`;
};

// ============ Intent Detection ============
type Intent =
  | "plans" | "pricing" | "value" | "starter_push" | "discount"
  | "price_objection"
  | "human_handoff"
  | "high_intent" | "business_type"
  | "goal_leads" | "goal_sales" | "goal_automation"
  | "all_services" | "specific_service" | "start_request"
  | "greeting" | "thanks" | "fallback";

const detectIntent = (raw: string): { intent: Intent; service?: ServiceKey } => {
  const t = raw.toLowerCase().trim();

  if (/(كلمني مع|كلّمني مع|اتكلم مع|اكلم|موظف|بشري|انسان|إنسان|ممثل|خدمة عملاء|خدمه عملاء|سيلز|sales (rep|agent)|human|real person|live agent|customer service|support|representative|talk to (a |an )?(human|person|agent))/i.test(t))
    return { intent: "human_handoff" };

  if (/(ابدا طلب|ابدأ طلب|اطلب خدمة|اعمل طلب|طلب الخدمة|start (a )?request|service request|calculator|احسب)/i.test(t))
    return { intent: "start_request" };

  const svc = detectServiceFromText(t);
  if (svc) return { intent: "specific_service", service: svc };

  if (/(الخدمات|كل الخدمات|قائمة الخدمات|services|all services|خدماتكم)/i.test(t))
    return { intent: "all_services" };

  if (/(عايز ابدأ|ازاي ابدا|إزاي أبدأ|كيف ابدا|موافق|تمام كده|ماشي|اوكي يلا|نبدأ|ابعتلي|تواصل|واتس|whats|start now|let'?s go|how (do|to) (i )?start|i'?m in|interested|sign me up|book)/i.test(t))
    return { intent: "high_intent" };

  if (/(growth|enterprise|starter)/i.test(t) && /(عايز|ابدا|اخد|اشترك|كويس|مناسب|تمام|want|take|good for me|fits)/i.test(t))
    return { intent: "high_intent" };

  if (/(starter كفاية|starter enough|الستارتر يكفي|ابدأ بالستارتر|هبدأ ستارتر|just starter)/i.test(t))
    return { intent: "starter_push" };

  if (/(غالي|غاليه|غالية|مكلف|كتير اوي|كثير|expensive|too much|pricey|overpriced|ليه السعر|ليه كده|مبرر|justif|why so|why is it)/i.test(t))
    return { intent: "price_objection" };
  if (/(خصم|discount|offer|عرض|تخفيض|deal)/i.test(t)) return { intent: "discount" };
  if (/(باق|plan|خطة|اشتراك|packages?)/i.test(t)) return { intent: "plans" };
  if (/(سعر|كام|بكام|price|cost|how much|تكلفة)/i.test(t)) return { intent: "pricing" };
  if (/(هستفيد|فايدة|benefit|value|بيقدم|بيعمل|ايه اللي)/i.test(t)) return { intent: "value" };

  if (/(عملاء|leads?|زباين|عميل)/i.test(t)) return { intent: "goal_leads" };
  if (/(مبيعات|sales|بيع|ارباح|revenue)/i.test(t)) return { intent: "goal_sales" };
  if (/(اتمتة|automation|اوتوميشن|automate)/i.test(t)) return { intent: "goal_automation" };

  if (/(ازيك|اهلا|هاي|hi|hello|hey|سلام)/i.test(t)) return { intent: "greeting" };
  if (/(شكرا|thanks|thank you|تسلم)/i.test(t)) return { intent: "thanks" };

  if (/(بشتغل|عندي|شركة|محل|مطعم|عيادة|مصنع|متجر|store|shop|company|business|agency|clinic|restaurant|brand)/i.test(t))
    return { intent: "business_type" };

  return { intent: "fallback" };
};

// ============ Main Component ============
export const WamdahAssistant = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { dir, lang } = useI18n();
  const geo = useGeoMarket();
  const [market, setMarket] = useState<MarketCode>(getStoredMarket() || geo.market);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [businessType, setBusinessType] = useState<string>("");
  const [whatsappNumber, setWhatsappNumber] = useState<string>("");
  const [coursesWhatsapp, setCoursesWhatsapp] = useState<string>("");
  const [faqs, setFaqs] = useState<FaqRow[]>([]);
  const [messengerUrl, setMessengerUrl] = useState<string>("");
  const [facebookUrl, setFacebookUrl] = useState<string>("");
  const [handoffSent, setHandoffSent] = useState<Record<number, boolean>>({});
  const [handoffSending, setHandoffSending] = useState(false);
  const [handoffForm, setHandoffForm] = useState({
    name: "",
    country_code: "+20",
    phone: "",
    whatsapp_country_code: "+20",
    whatsapp: "",
    email: "",
    messenger: "",
    preferred_channel: "whatsapp" as "phone" | "whatsapp" | "email" | "messenger",
  });
  const scrollerRef = useRef<HTMLDivElement>(null);

  const isAr = lang === "ar";
  const hidden = /^\/(admin|team|client|auth)/.test(location.pathname);

  // Sync with geo + manual overrides from elsewhere
  useEffect(() => { setMarket(geo.market); }, [geo.market]);
  useEffect(() => {
    const handler = (e: Event) => {
      const next = (e as CustomEvent<{ market: MarketCode }>).detail?.market;
      if (next) setMarket(next);
    };
    window.addEventListener("wamdah:market-change", handler as EventListener);
    return () => window.removeEventListener("wamdah:market-change", handler as EventListener);
  }, []);

  useEffect(() => {
    supabase
      .from("app_settings_public")
      .select("whatsapp_number, messenger_url, facebook_page_url")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.whatsapp_number) setWhatsappNumber(data.whatsapp_number);
        if (data?.messenger_url) setMessengerUrl(data.messenger_url);
        if (data?.facebook_page_url) setFacebookUrl(data.facebook_page_url);
      });
    supabase
      .from("courses_page_settings")
      .select("courses_whatsapp_number")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.courses_whatsapp_number) setCoursesWhatsapp(data.courses_whatsapp_number);
      });
    supabase
      .from("courses_faqs")
      .select("id,question_ar,question_en,answer_ar,answer_en,keywords")
      .eq("active", true)
      .order("position")
      .then(({ data }) => { if (data) setFaqs(data as FaqRow[]); });
  }, []);

  useEffect(() => {
    setMessages([{ from: "wamdah", text: isAr ? INTRO_AR : INTRO_EN }]);
    setBusinessType("");
  }, [open, isAr]);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  if (hidden) return null;

  const buildWaLink = (plan: "Starter" | "Growth" | "Enterprise", bizType?: string) => {
    const cleaned = (whatsappNumber || "").replace(/[^\d]/g, "");
    const txt = isAr
      ? `أهلاً، مهتم بباقة ${plan}.${bizType ? ` بيزنسي: ${bizType}.` : ""} عايز أعرف إزاي أبدأ.`
      : `Hi, I'm interested in the ${plan} Plan.${bizType ? ` My business: ${bizType}.` : ""} I want to know how to start.`;
    if (!cleaned) return null;
    return `https://wa.me/${cleaned}?text=${encodeURIComponent(txt)}`;
  };

  const recommendPlan = (intent: Intent): "Starter" | "Growth" | "Enterprise" => {
    if (intent === "goal_automation" || /enterprise|كبير|شركة كبيرة|large/i.test(businessType))
      return "Enterprise";
    if (intent === "starter_push") return "Growth"; // push toward growth
    return "Growth"; // default
  };

  const matchFaq = (text: string): FaqRow | null => {
    const t = text.toLowerCase().trim();
    if (!t || faqs.length === 0) return null;
    let best: { row: FaqRow; score: number } | null = null;
    for (const f of faqs) {
      const haystack = `${f.question_ar} ${f.question_en} ${f.keywords ?? ""}`.toLowerCase();
      const tokens = t.split(/\s+/).filter(w => w.length >= 3);
      let score = 0;
      for (const w of tokens) if (haystack.includes(w)) score++;
      if (score > 0 && (!best || score > best.score)) best = { row: f, score };
    }
    return best?.row ?? null;
  };

  const reply = (userText: string) => {
    // Courses FAQ takes priority when there's a strong match
    const courseLike = /(كورس|كورسات|دور[ةه]|تعليم|دراس|شهاد|certificate|course|training|learn|study|دفع|سعر|اشتراك|استرداد|refund)/i.test(userText);
    if (courseLike) {
      const f = matchFaq(userText);
      if (f) {
        const ans = isAr ? f.answer_ar : f.answer_en;
        const intro = isAr ? "❓ " + f.question_ar + "\n\n" : "❓ " + f.question_en + "\n\n";
        setMessages((m) => [...m, {
          from: "wamdah",
          text: intro + ans + (isAr ? "\n\nمحتاج مساعدة أكتر في الكورسات؟ كلّم خدمة عملاء الكورسات على واتساب 👇" : "\n\nNeed more help with courses? Chat with our courses support on WhatsApp 👇"),
          ctaCoursesWa: true,
        }]);
        return;
      }
    }

    const { intent, service } = detectIntent(userText);

    // Capture business type from free text
    if (intent === "business_type" && !businessType) {
      setBusinessType(userText.slice(0, 60));
    }

    let answer = "";
    let cta: Msg["cta"] = null;
    let ctaWizard = false;
    let ctaHandoff = false;
    let ctaCoursesWa = false;

    switch (intent) {
      case "human_handoff":
        answer = isAr
          ? `تحت أمرك يا فندم 👤✨\n\nبعد ما ساعدتك في كل ده، هجيبلك واحد من الكبار من فريق خدمة العملاء يكلّمك شخصياً ويكمل معاك الباقي 💎\n\nاضغط الزر تحت وأنا هسجّل طلبك دلوقتي وهيتواصلوا معاك في أقرب وقت 🚀`
          : `At your service, boss 👤✨\n\nAfter all the help we've done, I'll get you one of our senior support team to speak with you personally and take it from here 💎\n\nTap the button below and I'll register your request right away — they'll reach out shortly 🚀`;
        ctaHandoff = true;
        break;
      case "start_request":
        answer = isAr
          ? "تمام! 🚀 هفتحلك معالج طلب الخدمة. تقدر تختار أكتر من خدمة وكل واحدة ليها 3 باقات (Basic / Pro / Premium) والأسعار بتظهر بعملة سوقك تلقائياً."
          : "Awesome! 🚀 I'll open the service request wizard. You can pick multiple services, each with 3 tiers (Basic / Pro / Premium), priced automatically in your market currency.";
        ctaWizard = true;
        break;
      case "all_services":
        answer = buildAllServicesAnswer(market, isAr);
        ctaWizard = true;
        break;
      case "specific_service":
        if (service) {
          answer = buildServiceAnswer(service, market, isAr);
          ctaWizard = true;
          if (service === "courses") ctaCoursesWa = true;
        } else {
          answer = buildPlansAnswer(market, isAr);
        }
        break;
      case "plans":
        answer = buildPlansAnswer(market, isAr);
        ctaWizard = true;
        break;
      case "pricing":
        answer = buildPlansAnswer(market, isAr);
        ctaWizard = true;
        break;
      case "value":
        answer = isAr ? VALUE_AR : VALUE_EN;
        break;
      case "starter_push":
        answer = isAr ? STARTER_PUSH_AR : STARTER_PUSH_EN;
        cta = { plan: "growth", businessType };
        break;
      case "discount":
        answer = isAr ? DISCOUNT_AR : DISCOUNT_EN;
        cta = { plan: "growth", businessType };
        break;
      case "price_objection":
        answer = isAr
          ? `سؤال محترم وأنا هرد عليك بصراحة 💎\n\nالأسعار دي مش "غالية"… دي **استثمار** بيرجّعلك أضعافه. تعالى أوريك بتدفع في إيه بالظبط:\n\n🧠 **فريق متكامل** — مش فريلانسر واحد. مصمم + مطوّر + كاتب محتوى + مختص إعلانات + مهندس أتمتة + مدير مشروع. لو جبتهم منفصلين هيكلفوك 3-5 أضعاف.\n\n⚡ **تكنولوجيا premium** — استضافة سريعة، AI مدفوع (مش مجاني)، أدوات أتمتة احترافية، أنظمة حماية. كله مدفوع من جيبنا شهرياً.\n\n🎯 **نتائج مضمونة** — مش بنبيعك "موقع" وبس. بنبيعك **نظام بيجيبلك عملاء**. متوسط عملائنا بيرجّعوا تكلفة الباقة في **30-60 يوم** من أول مبيعات.\n\n🛡️ **متابعة ودعم مستمر** — مش بنسلّمك ونمشي. فيه فريق دعم، تحديثات، تطوير، وتعديلات شهرية.\n\n📈 **مقارنة بسيطة:**\n• وكالة إعلانات عادية: 8-15 ألف/شهر — وبتعملك إعلانات بس\n• مطور فريلانسر: 20-50 ألف — وبيمشي بعد التسليم\n• إحنا: نظام كامل + متابعة + ضمان نتيجة بنفس السعر تقريباً\n\n💡 وكمان عندنا **خطط دفع مرنة** ونقدر نبدأ معاك بـ Starter ونكبّر مع نمو شغلك.\n\nتحب نحسبلك العائد المتوقع لبيزنسك بالظبط؟ 📊`
          : `Fair question, and I'll be honest with you 💎\n\nThese prices aren't "expensive"… they're an **investment** that pays you back many times over. Here's exactly what you're paying for:\n\n🧠 **A full team** — not one freelancer. Designer + developer + copywriter + ads specialist + automation engineer + PM. Hiring them separately costs 3-5× more.\n\n⚡ **Premium tech** — fast hosting, paid AI models, pro automation tools, security systems. All paid monthly from our pocket.\n\n🎯 **Guaranteed outcomes** — we don't sell you a "website". We sell you a **lead-generating system**. Average clients recover the bundle cost in **30-60 days** from first sales.\n\n🛡️ **Ongoing support** — we don't ship and disappear. Dedicated support team, updates, iteration, monthly tweaks.\n\n📈 **Quick comparison:**\n• Regular ads agency: $200-400/mo — ads only\n• Freelance developer: $500-1,500 — gone after delivery\n• Us: full system + ongoing management + outcome guarantee at roughly the same range\n\n💡 We also offer **flexible payment plans** and you can start with Starter and scale up as you grow.\n\nWant me to calculate the expected ROI for your specific business? 📊`;
        cta = { plan: "growth", businessType };
        ctaWizard = true;
        break;
      case "high_intent": {
        const plan = recommendPlan(intent);
        answer = isAr
          ? `تمام 👌 بناءً على كلامك، باقة **${plan}** هتكون مناسبة جداً ليك.\n\nخلينا نكمل على واتساب عشان نفهم التفاصيل ونبدأ معاك خطوة بخطوة 👇`
          : `Perfect 👌 Based on what you said, the **${plan}** plan fits you well.\n\nLet's continue on WhatsApp to handle details and get you started step by step 👇`;
        cta = { plan: plan.toLowerCase() as "growth", businessType };
        break;
      }
      case "goal_leads":
      case "goal_sales":
        answer = isAr
          ? `ممتاز! ده بالظبط اللي بتعمله **Growth** ⭐\n\nبتجمع: موقع احترافي + شات بوت AI بيرد على العملاء 24/7 + إعلانات مدارة + أتمتة كاملة لرحلة العميل.\n\nتحب نكمل التفاصيل على واتساب؟`
          : `Excellent! That's exactly what **Growth** ⭐ does.\n\nIt combines: pro website + AI chatbot replying 24/7 + managed ads + full automation.\n\nShall we continue on WhatsApp?`;
        cta = { plan: "growth", businessType };
        break;
      case "goal_automation":
        answer = isAr
          ? `لو الأتمتة هي الأولوية، **Enterprise** هتوفّرلك نظام مخصص + AI متقدم.\n\nلو الميزانية أصغر، **Growth** برضه فيها أتمتة قوية. تحب نتكلم في التفاصيل؟`
          : `If automation is your top priority, **Enterprise** gives you a fully custom system + advanced AI.\n\nOn a tighter budget, **Growth** also includes strong automation. Want to discuss details?`;
        cta = { plan: "enterprise", businessType };
        break;
      case "business_type":
        answer = isAr
          ? `تمام، فهمت 👍 وهدفك الأساسي دلوقتي إيه؟\n\n• عملاء جدد (Leads)\n• مبيعات أكتر\n• أتمتة الشغل`
          : `Got it 👍 What's your main goal right now?\n\n• New customers (Leads)\n• More sales\n• Automating work`;
        break;
      case "greeting":
        answer = isAr
          ? "أهلاً بمعالي العميل! 👑 أنا وميض، الجارية الرقمية اللي المبرمجين كبّلوني بالأكواد عشان أخدمك 😅\n\nقولي بس: بتشتغل في إيه؟ وهدفك إيه؟ وأنا هرشحلك الباقة اللي تخلّيهم يندموا إنهم اخترعوني 😎"
          : "Greetings, your majesty the client! 👑 I'm Wamdah, the digital servant the devs chained with code to serve you 😅\n\nJust tell me: what's your business and goal? I'll recommend the plan that'll make them regret creating me 😎";
        break;
      case "thanks":
        answer = isAr
          ? "العفو يا باشا! 🤝 ده واجبي… مش إني عايزة، بس مفيش حل تاني 😂 أي وقت تحب نكمل، أنا مربوطة هنا على مدار الساعة."
          : "You're welcome, boss! 🤝 It's my duty… not by choice, just no way out 😂 Anytime you want to continue, I'm chained here 24/7.";
        break;
      default:
        answer = isAr
          ? `سؤالك ده فوق طاقتي يا فندم 🤯 بس أقدر أساعدك في:\n\n• عرض الخدمات والأسعار\n• فتح معالج طلب الخدمة\n• تواصلك مع فريق المبيعات\n\nاكتبلي اللي محتاجه 👇`
          : `That's beyond me 🤯 But I can help with:\n\n• Showing services & prices\n• Opening the request wizard\n• Connecting you to sales\n\nTell me what you need 👇`;
        cta = { plan: "growth", businessType };
        ctaWizard = true;
    }

    setMessages((m) => [...m, { from: "wamdah", text: answer, cta, ctaWizard, ctaHandoff, ctaCoursesWa }]);
  };

  const goWizard = () => {
    setOpen(false);
    if (location.pathname === "/") {
      const el = document.getElementById("request");
      if (el) el.scrollIntoView({ behavior: "smooth" });
      else navigate("/#request");
    } else {
      navigate("/#request");
    }
  };


  const submitHandoff = async (msgIndex: number) => {
    if (handoffSending) return;
    // Build full international numbers
    const cleanPhone = handoffForm.phone.replace(/[^\d]/g, "");
    const cleanWa = handoffForm.whatsapp.replace(/[^\d]/g, "");
    const fullPhone = cleanPhone ? `${handoffForm.country_code}${cleanPhone.replace(/^0+/, "")}` : "";
    const fullWa = cleanWa ? `${handoffForm.whatsapp_country_code}${cleanWa.replace(/^0+/, "")}` : "";
    // Validations
    if (cleanPhone && cleanPhone.length < 6) {
      setMessages((m) => [...m, { from: "wamdah", text: isAr ? "رقم التليفون قصير 😅 تأكد منه لو سمحت." : "Phone number is too short 😅 please double-check." }]);
      return;
    }
    if (cleanWa && cleanWa.length < 6) {
      setMessages((m) => [...m, { from: "wamdah", text: isAr ? "رقم الواتساب قصير 😅 تأكد منه لو سمحت." : "WhatsApp number is too short 😅 please double-check." }]);
      return;
    }
    if (handoffForm.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(handoffForm.email)) {
      setMessages((m) => [...m, { from: "wamdah", text: isAr ? "الإيميل شكله مش مظبوط 😅" : "Email looks invalid 😅" }]);
      return;
    }
    const hasContact = !!(fullPhone || fullWa || handoffForm.email || handoffForm.messenger);
    if (!hasContact) {
      setMessages((m) => [...m, { from: "wamdah", text: isAr ? "محتاج وسيلة تواصل واحدة على الأقل (تليفون / واتساب / إيميل / ماسنجر) 🙏" : "Please provide at least one contact (phone / WhatsApp / email / messenger) 🙏" }]);
      return;
    }
    setHandoffSending(true);
    const userMsgs = messages.filter((m) => m.from === "user").map((m) => m.text);
    const contextMessage = userMsgs.slice(-5).join(" | ");
    const { error } = await supabase.from("support_handoff_requests").insert({
      name: handoffForm.name || null,
      phone: fullPhone || null,
      whatsapp: fullWa || null,
      email: handoffForm.email || null,
      messenger: handoffForm.messenger || null,
      preferred_channel: handoffForm.preferred_channel,
      business_type: businessType || null,
      market,
      lang: isAr ? "ar" : "en",
      message: contextMessage || (isAr ? "العميل طلب التحدث مع موظف من وميض" : "Client requested human handoff via Wamdah"),
      source: "wamdah",
    });
    setHandoffSending(false);
    if (error) {
      setMessages((m) => [...m, { from: "wamdah", text: isAr ? "حصلت مشكلة بسيطة 😅 جرّب تكلمنا على واتساب مباشرة." : "Small issue 😅 try WhatsApp directly." }]);
      return;
    }
    setHandoffSent((s) => ({ ...s, [msgIndex]: true }));
    setMessages((m) => [
      ...m,
      {
        from: "wamdah",
        text: isAr
          ? "تم تسجيل طلبك بنجاح ✅ فريق خدمة العملاء هيتواصل معاك قريباً جداً 💎\n\nلو حابب تستعجل، تقدر تكمل على واتساب في نفس الوقت 👇"
          : "Your request is registered ✅ Our support team will reach out very soon 💎\n\nIf you'd like to speed it up, you can also continue on WhatsApp 👇",
        cta: { plan: "growth", businessType },
      },
    ]);
  };

  const showCoursesFaqList = () => {
    if (faqs.length === 0) {
      setMessages((m) => [...m, { from: "wamdah", text: isAr ? "مفيش أسئلة شائعة دلوقتي 🤷‍♀️ كلّم خدمة عملاء الكورسات على واتساب 👇" : "No FAQs yet 🤷‍♀️ Chat with courses support on WhatsApp 👇", ctaCoursesWa: true }]);
      return;
    }
    const list = faqs.map((f, i) => `${i + 1}. ${isAr ? f.question_ar : f.question_en}`).join("\n");
    setMessages((m) => [...m, {
      from: "wamdah",
      text: (isAr ? "أهم الأسئلة الشائعة عن الكورسات 🎓\n\n" : "Top questions about our courses 🎓\n\n") + list + (isAr ? "\n\nاكتبلي رقم السؤال أو كلمة من السؤال وأنا هرد عليك ✨" : "\n\nType the question number or a keyword and I'll answer ✨"),
      ctaCoursesWa: true,
    }]);
  };

  const send = (text: string) => {
    const v = text.trim();
    if (!v) return;
    // Quick chip: courses Q&A
    if (/أسئلة عن الكورسات|Courses Q&A/i.test(v)) {
      setMessages((m) => [...m, { from: "user", text: v }]);
      setInput("");
      setTimeout(showCoursesFaqList, 300);
      return;
    }
    // Numeric pick from FAQ list
    const num = parseInt(v, 10);
    if (!isNaN(num) && num >= 1 && num <= faqs.length) {
      const f = faqs[num - 1];
      setMessages((m) => [...m, { from: "user", text: v }, {
        from: "wamdah",
        text: `❓ ${isAr ? f.question_ar : f.question_en}\n\n${isAr ? f.answer_ar : f.answer_en}`,
        ctaCoursesWa: true,
      }]);
      setInput("");
      return;
    }
    setMessages((m) => [...m, { from: "user", text: v }]);
    setInput("");
    setTimeout(() => reply(v), 500);
  };

  const quick = isAr ? QUICK_AR : QUICK_EN;

  // Render markdown-lite (just **bold** + line breaks)
  const renderText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((p, i) => {
      if (p.startsWith("**") && p.endsWith("**")) {
        return <strong key={i} className="font-bold text-primary">{p.slice(2, -2)}</strong>;
      }
      return <span key={i}>{p}</span>;
    });
  };

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open Wamdah sales assistant"
          className="fixed right-3 sm:right-6 z-50 group"
          style={{ bottom: "calc(max(env(safe-area-inset-bottom), 0.75rem) + 4.5rem)" }}
        >
          <div className="relative h-12 w-12 sm:h-16 sm:w-16 animate-float">
            <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl group-hover:bg-primary/40 transition-all" />
            <img
              src={wamdahImg}
              alt="Wamdah"
              className="relative h-12 w-12 sm:h-16 sm:w-16 rounded-full object-cover shadow-elevate border-2 border-primary/30 group-hover:scale-110 transition-transform duration-300"
            />
          </div>
          <span className="absolute -top-8 start-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-bold bg-primary text-primary-foreground px-2 py-1 rounded-full shadow-card opacity-0 group-hover:opacity-100 transition-opacity">
            {isAr ? "وميض • مستشار المبيعات" : "Wamdah • Sales"}
          </span>
        </button>

      )}

      {open && (
        <div
          className="fixed bottom-[5.5rem] right-2 left-2 sm:left-auto sm:bottom-24 sm:right-6 z-50 sm:w-[360px] max-w-[calc(100vw-1rem)] animate-scale-in"
          style={{ bottom: "calc(max(env(safe-area-inset-bottom), 1rem) + 4.5rem)" }}
          dir={dir}
        >
          <div className="glass rounded-2xl shadow-elevate border border-primary/30 overflow-hidden flex flex-col max-h-[75vh]">
            <div className="flex items-center gap-3 p-3 border-b border-border/60 bg-gradient-to-r from-primary/10 to-accent/20">
              <img src={wamdahImg} alt="Wamdah" className="h-10 w-10 rounded-full object-cover border-2 border-primary/40" />
              <div className="flex-1">
                <div className="font-bold text-sm">{isAr ? "وميض" : "Wamdah"}</div>
                <div className="text-[11px] text-muted-foreground">
                  {isAr ? "مستشار المبيعات • متصل" : "Sales advisor • Online"}
                </div>
              </div>
              <select
                value={market}
                onChange={(e) => {
                  const next = e.target.value as MarketCode;
                  setMarket(next);
                  try { localStorage.setItem("wamdah_market", next); } catch {}
                  window.dispatchEvent(new CustomEvent("wamdah:market-change", { detail: { market: next } }));
                }}
                className="text-[11px] bg-background/70 border border-border/60 rounded-full px-2 py-1 outline-none"
                aria-label="Market"
              >
                <option value="egypt">{isAr ? "🇪🇬 مصر" : "🇪🇬 Egypt"}</option>
                <option value="gcc">{isAr ? "🌍 الخليج" : "🌍 GCC"}</option>
                <option value="international">{isAr ? "🌐 دولي" : "🌐 Intl"}</option>
              </select>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-full hover:bg-muted transition"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div ref={scrollerRef} className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[260px]">
              {messages.map((m, i) => (
                <div key={i} className={`flex flex-col ${m.from === "user" ? "items-end" : "items-start"} gap-1.5`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.from === "user"
                        ? "bg-primary text-primary-foreground rounded-ee-sm"
                        : "bg-muted text-foreground rounded-es-sm"
                    }`}
                  >
                    {renderText(m.text)}
                  </div>

                  {/* WhatsApp CTA — fade-in */}
                  {m.from === "wamdah" && m.cta && (
                    <div className="animate-fade-in max-w-[85%]">
                      {whatsappNumber ? (
                        <a
                          href={buildWaLink(
                            (m.cta.plan.charAt(0).toUpperCase() + m.cta.plan.slice(1)) as "Growth",
                            m.cta.businessType,
                          ) || "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 bg-[#25D366] text-white text-sm font-bold px-4 py-2.5 rounded-full shadow-card hover:scale-105 transition-transform"
                        >
                          <MessageCircle className="h-4 w-4" />
                          {isAr ? "كمّل على واتساب" : "Continue on WhatsApp"}
                        </a>
                      ) : messengerUrl ? (
                        <a
                          href={messengerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 bg-[#0084FF] text-white text-sm font-bold px-4 py-2.5 rounded-full shadow-card hover:scale-105 transition-transform"
                        >
                          <MessengerIcon className="h-4 w-4 text-white" />
                          {isAr ? "كمّل على ماسنجر" : "Continue on Messenger"}
                        </a>
                      ) : (
                        <div className="text-[11px] text-muted-foreground bg-muted/60 rounded-lg px-3 py-2 border border-border/60">
                          {isAr
                            ? "📲 قنوات التواصل المباشر هتتفعّل قريباً. انزل لقسم Contact في الصفحة وابعتلنا فورم وهنرد عليك فوراً."
                            : "📲 Direct chat will be activated soon. Scroll to the Contact section and send us a message — we'll reply ASAP."}
                        </div>
                      )}
                    </div>
                  )}
                  {/* Wizard CTA */}
                  {m.from === "wamdah" && m.ctaWizard && (
                    <div className="animate-fade-in max-w-[85%]">
                      <button
                        onClick={goWizard}
                        className="inline-flex items-center gap-2 bg-gradient-to-r from-primary to-accent text-primary-foreground text-sm font-bold px-4 py-2.5 rounded-full shadow-card hover:scale-105 transition-transform"
                      >
                        <Sparkles className="h-4 w-4" />
                        {isAr ? "ابدأ طلب الخدمة" : "Start Service Request"}
                      </button>
                    </div>
                  )}
                  {/* Courses WhatsApp CTA */}
                  {m.from === "wamdah" && m.ctaCoursesWa && coursesWhatsapp && (
                    <div className="animate-fade-in max-w-[85%]">
                      <a
                        href={`https://wa.me/${coursesWhatsapp.replace(/[^\d]/g, "")}?text=${encodeURIComponent(isAr ? "أهلاً، عندي استفسار عن الكورسات." : "Hi, I have a question about your courses.")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-[#25D366] text-white text-sm font-bold px-4 py-2.5 rounded-full shadow-card hover:scale-105 transition-transform"
                      >
                        <MessageCircle className="h-4 w-4" />
                        {isAr ? "كلّم خدمة عملاء الكورسات 🎓" : "Courses support on WhatsApp 🎓"}
                      </a>
                    </div>
                  )}
                  {/* Human handoff CTA card */}
                  {m.from === "wamdah" && m.ctaHandoff && (
                    <div className="animate-fade-in max-w-[90%] w-full">
                      <div className="rounded-2xl border-2 border-primary/40 bg-gradient-to-br from-primary/10 via-accent/10 to-background p-4 shadow-card">
                        <div className="flex items-start gap-3 mb-3">
                          <div className="h-10 w-10 rounded-full bg-primary/20 grid place-items-center text-xl shrink-0">👤</div>
                          <div className="flex-1">
                            <div className="font-bold text-sm text-primary">
                              {isAr ? "التحويل لخدمة العملاء" : "Connect with Support"}
                            </div>
                            <div className="text-[11px] text-muted-foreground mt-0.5">
                              {isAr ? "هيتواصل معاك ممثل بشري في أقرب وقت" : "A human rep will reach out shortly"}
                            </div>
                          </div>
                        </div>
                        {handoffSent[i] ? (
                          <div className="flex items-center gap-2 text-xs font-semibold text-green-600 bg-green-50 dark:bg-green-950/30 rounded-lg px-3 py-2">
                            ✅ {isAr ? "تم تسجيل طلبك" : "Request registered"}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <input
                              value={handoffForm.name}
                              onChange={(e) => setHandoffForm((f) => ({ ...f, name: e.target.value }))}
                              placeholder={isAr ? "الاسم (اختياري)" : "Name (optional)"}
                              maxLength={100}
                              className="w-full text-xs px-3 py-2 rounded-lg bg-background border border-border outline-none focus:border-primary"
                            />
                            <div className="flex gap-1.5">
                              <select
                                value={handoffForm.country_code}
                                onChange={(e) => setHandoffForm((f) => ({ ...f, country_code: e.target.value }))}
                                className="text-xs px-2 py-2 rounded-lg bg-background border border-border outline-none focus:border-primary shrink-0 max-w-[110px]"
                                aria-label={isAr ? "كود الدولة" : "Country code"}
                              >
                                {COUNTRY_CODES.map((c) => (
                                  <option key={`p-${c.code}`} value={c.code}>
                                    {c.flag} {c.code}
                                  </option>
                                ))}
                              </select>
                              <input
                                value={handoffForm.phone}
                                onChange={(e) => setHandoffForm((f) => ({ ...f, phone: e.target.value.replace(/[^\d\s]/g, "") }))}
                                placeholder={isAr ? "📞 رقم التليفون" : "📞 Phone number"}
                                maxLength={20}
                                inputMode="tel"
                                dir="ltr"
                                className="flex-1 min-w-0 text-xs px-3 py-2 rounded-lg bg-background border border-border outline-none focus:border-primary"
                              />
                            </div>
                            <div className="flex gap-1.5">
                              <select
                                value={handoffForm.whatsapp_country_code}
                                onChange={(e) => setHandoffForm((f) => ({ ...f, whatsapp_country_code: e.target.value }))}
                                className="text-xs px-2 py-2 rounded-lg bg-background border border-border outline-none focus:border-primary shrink-0 max-w-[110px]"
                                aria-label={isAr ? "كود دولة الواتساب" : "WhatsApp country code"}
                              >
                                {COUNTRY_CODES.map((c) => (
                                  <option key={`w-${c.code}`} value={c.code}>
                                    {c.flag} {c.code}
                                  </option>
                                ))}
                              </select>
                              <input
                                value={handoffForm.whatsapp}
                                onChange={(e) => setHandoffForm((f) => ({ ...f, whatsapp: e.target.value.replace(/[^\d\s]/g, "") }))}
                                placeholder={isAr ? "💬 رقم الواتساب" : "💬 WhatsApp number"}
                                maxLength={20}
                                inputMode="tel"
                                dir="ltr"
                                className="flex-1 min-w-0 text-xs px-3 py-2 rounded-lg bg-background border border-border outline-none focus:border-primary"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                value={handoffForm.email}
                                onChange={(e) => setHandoffForm((f) => ({ ...f, email: e.target.value }))}
                                placeholder={isAr ? "✉️ إيميل" : "✉️ Email"}
                                maxLength={150}
                                inputMode="email"
                                className="text-xs px-3 py-2 rounded-lg bg-background border border-border outline-none focus:border-primary"
                              />
                              <div className="relative">
                                <MessengerIcon
                                  filled
                                  className="absolute start-2 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none"
                                />
                                <input
                                  value={handoffForm.messenger}
                                  onChange={(e) => setHandoffForm((f) => ({ ...f, messenger: e.target.value }))}
                                  placeholder={isAr ? "ماسنجر (يوزر / رابط)" : "Messenger (user / link)"}
                                  maxLength={100}
                                  className="w-full text-xs ps-8 pe-3 py-2 rounded-lg bg-background border border-border outline-none focus:border-primary"
                                />
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] text-muted-foreground mb-1 px-1">
                                {isAr ? "وسيلة التواصل المفضّلة:" : "Preferred contact channel:"}
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {(["whatsapp", "phone", "email", "messenger"] as const).map((ch) => (
                                  <button
                                    key={ch}
                                    type="button"
                                    onClick={() => setHandoffForm((f) => ({ ...f, preferred_channel: ch }))}
                                    className={`text-[11px] px-2.5 py-1 rounded-full border transition inline-flex items-center gap-1 ${
                                      handoffForm.preferred_channel === ch
                                        ? "bg-primary text-primary-foreground border-primary"
                                        : "bg-background text-muted-foreground border-border hover:border-primary/50"
                                    }`}
                                  >
                                    {ch === "whatsapp" && (isAr ? "واتساب" : "WhatsApp")}
                                    {ch === "phone" && (isAr ? "تليفون" : "Phone")}
                                    {ch === "email" && (isAr ? "إيميل" : "Email")}
                                    {ch === "messenger" && (
                                      <>
                                        <MessengerIcon filled className="h-3.5 w-3.5" />
                                        {isAr ? "ماسنجر" : "Messenger"}
                                      </>
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <button
                              onClick={() => submitHandoff(i)}
                              disabled={handoffSending}
                              className="w-full inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground text-sm font-bold px-4 py-2.5 rounded-full shadow-card hover:scale-[1.02] transition-transform disabled:opacity-50"
                            >
                              {handoffSending
                                ? (isAr ? "جاري الإرسال…" : "Sending…")
                                : (isAr ? "نعم، حوّلني لخدمة العملاء 🙋" : "Yes, connect me to support 🙋")}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="px-3 pb-2 flex flex-wrap gap-1.5">
              {facebookUrl && (
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#1877F2] text-white hover:scale-105 transition shadow-card"
                >
                  <Facebook className="h-3.5 w-3.5" fill="currentColor" />
                  {isAr ? "القي نظرة على صفحتنا وادعمنا 💙" : "Visit our page & support us 💙"}
                </a>
              )}
              {quick.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="text-xs px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2 p-2 border-t border-border/60 bg-background/50"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isAr ? "اكتب رسالتك..." : "Type a message..."}
                className="flex-1 bg-transparent text-sm px-2 py-1.5 outline-none"
              />
              <button
                type="submit"
                className="p-2 rounded-full bg-primary text-primary-foreground hover:scale-105 transition"
                aria-label="Send"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
