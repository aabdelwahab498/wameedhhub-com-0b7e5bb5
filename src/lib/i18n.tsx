import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type Lang = "en" | "ar";

type Dict = Record<string, string>;

const en: Dict = {
  // Nav
  "nav.features": "Features",
  "nav.pricing": "Pricing",
  "nav.testimonials": "Testimonials",
  "nav.contact": "Contact",
  "nav.signIn": "Sign In",
  "nav.dashboard": "Dashboard",
  "nav.getStarted": "Get Started",

  // Hero
  "hero.badge": "✨ Sales Funnels & Marketing Automation",
  "hero.title": "Ignite Your Sales with AI‑Driven Automation.",
  "hero.subtitle": "Build high‑converting funnels, capture qualified leads, and automate every touchpoint — websites, marketing, and business systems in one platform.",
  "hero.cta.primary": "Get Started",
  "hero.cta.secondary": "Book a Call",
  "hero.stat1": "47% more leads",
  "hero.stat2": "3x faster funnels",
  "hero.stat3": "24/7 automation",

  // Flash
  "flash.badge": "🔥 Limited Offer",
  "flash.title": "Save 40% on annual plans",
  "flash.endsIn": "Ends in",
  "flash.days": "Days",
  "flash.hours": "Hours",
  "flash.minutes": "Minutes",
  "flash.seconds": "Seconds",

  // Services
  "services.eyebrow": "What we do",
  "services.title": "Solutions That Drive Impact",
  "services.subtitle": "From concept to hyper-automation — the systems that move your business forward.",
  "services.web.title": "Web Development",
  "services.web.desc": "Lightning-fast, conversion-optimized websites and apps built on modern stacks.",
  "services.marketing.title": "Marketing Automation",
  "services.marketing.desc": "Smart funnels, drip campaigns, and lead scoring that nurture buyers automatically.",
  "services.systems.title": "Business Systems",
  "services.systems.desc": "Integrate CRM, payments, and ops with n8n workflows and webhooks.",

  // Pricing
  "pricing.eyebrow": "Pricing",
  "pricing.title": "Plans Built for Acceleration",
  "pricing.subtitle": "Start free. Scale as you grow. Cancel anytime.",
  "pricing.popular": "Most Popular",
  "pricing.basic.name": "Basic",
  "pricing.basic.tagline": "For solo founders & small teams",
  "pricing.basic.price": "$49",
  "pricing.pro.name": "Pro",
  "pricing.pro.tagline": "For growing businesses",
  "pricing.pro.price": "$149",
  "pricing.ent.name": "Enterprise",
  "pricing.ent.tagline": "Custom solutions at scale",
  "pricing.ent.price": "$499",
  "pricing.month": "/month",
  "pricing.choose": "Choose Plan",
  "pricing.feat.leads": "leads / month",
  "pricing.feat.funnels": "funnels",
  "pricing.feat.automation": "automation workflows",
  "pricing.feat.support": "support",
  "pricing.feat.support.email": "Email support",
  "pricing.feat.support.priority": "Priority support",
  "pricing.feat.support.dedicated": "Dedicated manager",
  "pricing.feat.analytics": "Advanced analytics",
  "pricing.feat.whatsapp": "WhatsApp integration",
  "pricing.feat.webhook": "n8n / webhook automation",
  "pricing.feat.unlimited": "Unlimited",

  // Testimonials
  "testimonials.eyebrow": "Loved by 1,200+ founders",
  "testimonials.title": "Real results from real teams",
  "t1.quote": "We saw a 47% lift in qualified leads within the first month. The automation pays for itself.",
  "t1.name": "Amina Al-Farsi",
  "t1.role": "CEO, Bloom Organics",
  "t2.quote": "The funnel builder is by far the cleanest I've used. Launched a full campaign in a single afternoon.",
  "t2.name": "David Chen",
  "t2.role": "Founder, Northwind Studio",
  "t3.quote": "WhatsApp + email automation in one place. Our response time dropped from hours to seconds.",
  "t3.name": "Layla Hassan",
  "t3.role": "Head of Growth, Meridian",

  // Lead form
  "lead.eyebrow": "Get in touch",
  "lead.title": "Let's grow your business",
  "lead.subtitle": "Drop your details — we'll respond within 24 hours.",
  "lead.name": "Full name",
  "lead.email": "Email",
  "lead.phone": "Phone (with country code)",
  "lead.message": "Tell us about your project",
  "lead.submit": "Request a Free Strategy Call",
  "lead.whatsapp": "Or chat on WhatsApp",
  "lead.success": "Thanks! We've received your request.",
  "lead.error": "Something went wrong. Please try again.",
  "lead.invalid": "Please fill in your name and a valid email.",

  // Urgency
  "urgency.viewing": "people are viewing this offer right now",

  // Footer
  "footer.tagline": "The all-in-one funnel & automation platform.",
  "footer.product": "Product",
  "footer.company": "Company",
  "footer.legal": "Legal",
  "footer.rights": "All rights reserved.",

  // Auth
  "auth.signIn": "Sign In",
  "auth.signUp": "Sign Up",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.signInBtn": "Sign In",
  "auth.signUpBtn": "Create Account",
  "auth.toggle.toSignUp": "Don't have an account? Sign up",
  "auth.toggle.toSignIn": "Already have an account? Sign in",
  "auth.signOut": "Sign Out",

  // Dashboard
  "dash.title": "Admin Dashboard",
  "dash.leads": "Leads",
  "dash.payments": "Payments",
  "dash.analytics": "Analytics",
  "dash.totalLeads": "Total Leads",
  "dash.newLeads": "New Leads",
  "dash.converted": "Converted",
  "dash.revenue": "Revenue",
  "dash.status.new": "New",
  "dash.status.contacted": "Contacted",
  "dash.status.converted": "Converted",
  "dash.status.lost": "Lost",
  "dash.notAdmin": "You don't have admin access. Ask an admin to grant you the role.",

  // Checkout
  "checkout.title": "Checkout",
  "checkout.processing": "Redirecting to secure checkout…",
  "checkout.thanks.title": "Thank you for your purchase!",
  "checkout.thanks.subtitle": "Your payment is confirmed. We'll be in touch shortly with onboarding details.",
  "checkout.thanks.cta": "Back to home",
  "checkout.cancel.title": "Checkout cancelled",
  "checkout.cancel.subtitle": "No charge was made. Want to try again?",
  "checkout.cancel.cta": "View plans",
};

const ar: Dict = {
  "nav.features": "المميزات",
  "nav.pricing": "الأسعار",
  "nav.testimonials": "آراء العملاء",
  "nav.contact": "تواصل معنا",
  "nav.signIn": "تسجيل الدخول",
  "nav.dashboard": "لوحة التحكم",
  "nav.getStarted": "ابدأ الآن",

  "hero.badge": "✨ قمع المبيعات وأتمتة التسويق",
  "hero.title": "أشعل مبيعاتك بأتمتة مدعومة بالذكاء الاصطناعي.",
  "hero.subtitle": "ابنِ قمع تحويل عالٍ، التقط عملاء محتملين مؤهلين، وأتمت كل نقطة تواصل — مواقع، تسويق وأنظمة أعمال في منصة واحدة.",
  "hero.cta.primary": "ابدأ الآن",
  "hero.cta.secondary": "احجز مكالمة",
  "hero.stat1": "زيادة 47٪ بالعملاء",
  "hero.stat2": "قمعات أسرع 3 مرات",
  "hero.stat3": "أتمتة 24/7",

  "flash.badge": "🔥 عرض محدود",
  "flash.title": "وفّر 40٪ على الباقات السنوية",
  "flash.endsIn": "ينتهي خلال",
  "flash.days": "يوم",
  "flash.hours": "ساعة",
  "flash.minutes": "دقيقة",
  "flash.seconds": "ثانية",

  "services.eyebrow": "ماذا نقدم",
  "services.title": "حلول تحقق نتائج حقيقية",
  "services.subtitle": "من الفكرة إلى الأتمتة الكاملة — الأنظمة التي تنقل أعمالك إلى الأمام.",
  "services.web.title": "تطوير المواقع",
  "services.web.desc": "مواقع وتطبيقات سريعة ومحسّنة للتحويل مبنية بأحدث التقنيات.",
  "services.marketing.title": "أتمتة التسويق",
  "services.marketing.desc": "قمعات ذكية، حملات بريدية وتقييم العملاء المحتملين تلقائياً.",
  "services.systems.title": "أنظمة الأعمال",
  "services.systems.desc": "ادمج CRM والمدفوعات والعمليات مع n8n وWebhooks.",

  "pricing.eyebrow": "الأسعار",
  "pricing.title": "باقات مصممة للنمو السريع",
  "pricing.subtitle": "ابدأ مجاناً. توسّع مع نموك. ألغِ في أي وقت.",
  "pricing.popular": "الأكثر شيوعاً",
  "pricing.basic.name": "أساسي",
  "pricing.basic.tagline": "للمؤسسين الأفراد والفرق الصغيرة",
  "pricing.basic.price": "$49",
  "pricing.pro.name": "احترافي",
  "pricing.pro.tagline": "للأعمال النامية",
  "pricing.pro.price": "$149",
  "pricing.ent.name": "مؤسسات",
  "pricing.ent.tagline": "حلول مخصصة للمؤسسات",
  "pricing.ent.price": "$499",
  "pricing.month": "/شهر",
  "pricing.choose": "اختر الباقة",
  "pricing.feat.leads": "عميل محتمل / شهر",
  "pricing.feat.funnels": "قمع",
  "pricing.feat.automation": "سير عمل",
  "pricing.feat.support": "دعم",
  "pricing.feat.support.email": "دعم بالبريد",
  "pricing.feat.support.priority": "دعم أولوية",
  "pricing.feat.support.dedicated": "مدير حساب مخصص",
  "pricing.feat.analytics": "تحليلات متقدمة",
  "pricing.feat.whatsapp": "تكامل واتساب",
  "pricing.feat.webhook": "أتمتة n8n / Webhook",
  "pricing.feat.unlimited": "غير محدود",

  "testimonials.eyebrow": "محبوب من +1,200 مؤسس",
  "testimonials.title": "نتائج حقيقية من فرق حقيقية",
  "t1.quote": "شاهدنا زيادة 47٪ في العملاء المؤهلين خلال الشهر الأول. الأتمتة تسدد ثمنها بنفسها.",
  "t1.name": "أمينة الفارسي",
  "t1.role": "الرئيس التنفيذي، Bloom Organics",
  "t2.quote": "بنّاء القمع هو الأنظف من نوعه. أطلقت حملة كاملة في عصر واحد.",
  "t2.name": "ديفيد تشن",
  "t2.role": "مؤسس، Northwind Studio",
  "t3.quote": "واتساب وبريد إلكتروني وأتمتة في مكان واحد. وقت الاستجابة لدينا انخفض من ساعات إلى ثوانٍ.",
  "t3.name": "ليلى حسن",
  "t3.role": "مدير النمو، Meridian",

  "lead.eyebrow": "تواصل معنا",
  "lead.title": "لنُنمي أعمالك",
  "lead.subtitle": "اترك بياناتك — سنرد خلال 24 ساعة.",
  "lead.name": "الاسم الكامل",
  "lead.email": "البريد الإلكتروني",
  "lead.phone": "الهاتف (مع رمز الدولة)",
  "lead.message": "أخبرنا عن مشروعك",
  "lead.submit": "اطلب جلسة استشارية مجانية",
  "lead.whatsapp": "أو راسلنا على واتساب",
  "lead.success": "شكراً! تم استلام طلبك.",
  "lead.error": "حدث خطأ. حاول مجدداً.",
  "lead.invalid": "يرجى إدخال الاسم وبريد إلكتروني صحيح.",

  "urgency.viewing": "شخص يشاهد هذا العرض الآن",

  "footer.tagline": "منصة القمع والأتمتة المتكاملة.",
  "footer.product": "المنتج",
  "footer.company": "الشركة",
  "footer.legal": "قانوني",
  "footer.rights": "جميع الحقوق محفوظة.",

  "auth.signIn": "تسجيل الدخول",
  "auth.signUp": "إنشاء حساب",
  "auth.email": "البريد الإلكتروني",
  "auth.password": "كلمة المرور",
  "auth.signInBtn": "دخول",
  "auth.signUpBtn": "إنشاء حساب",
  "auth.toggle.toSignUp": "ليس لديك حساب؟ سجّل",
  "auth.toggle.toSignIn": "لديك حساب؟ سجّل دخول",
  "auth.signOut": "تسجيل الخروج",

  "dash.title": "لوحة تحكم المسؤول",
  "dash.leads": "العملاء المحتملون",
  "dash.payments": "المدفوعات",
  "dash.analytics": "التحليلات",
  "dash.totalLeads": "إجمالي العملاء",
  "dash.newLeads": "عملاء جدد",
  "dash.converted": "تم التحويل",
  "dash.revenue": "الإيرادات",
  "dash.status.new": "جديد",
  "dash.status.contacted": "تم التواصل",
  "dash.status.converted": "تم التحويل",
  "dash.status.lost": "مفقود",
  "dash.notAdmin": "ليس لديك صلاحية مسؤول. اطلب من مسؤول منحك الدور.",

  "checkout.title": "الدفع",
  "checkout.processing": "جارٍ التوجيه إلى الدفع الآمن…",
  "checkout.thanks.title": "شكراً لشرائك!",
  "checkout.thanks.subtitle": "تم تأكيد الدفع. سنتواصل قريباً بتفاصيل الانطلاق.",
  "checkout.thanks.cta": "العودة للرئيسية",
  "checkout.cancel.title": "تم إلغاء الدفع",
  "checkout.cancel.subtitle": "لم يتم خصم أي مبلغ. هل تود المحاولة مجدداً؟",
  "checkout.cancel.cta": "عرض الباقات",
};

const dicts: Record<Lang, Dict> = { en, ar };

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  dir: "ltr" | "rtl";
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window === "undefined") return "en";
    return (localStorage.getItem("lang") as Lang) || "en";
  });

  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    localStorage.setItem("lang", lang);
  }, [lang, dir]);

  const setLang = (l: Lang) => setLangState(l);
  const t = (key: string) => dicts[lang][key] ?? dicts.en[key] ?? key;

  return (
    <I18nContext.Provider value={{ lang, setLang, t, dir }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
};
