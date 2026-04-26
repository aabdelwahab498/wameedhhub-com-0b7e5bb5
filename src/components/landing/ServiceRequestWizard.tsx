import { useMemo, useState } from "react";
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
  Megaphone,
  Bot,
  Globe,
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
} from "lucide-react";

type ServiceKey = "ads" | "chatbot" | "website" | "custom" | "courses";
type Lang = "en" | "ar";

interface ServiceDef {
  key: ServiceKey;
  title: { en: string; ar: string };
  desc: { en: string; ar: string };
  icon: React.ComponentType<{ className?: string }>;
  basePrice: number; // USD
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
  },
  {
    key: "custom",
    title: { en: "Custom Systems", ar: "أنظمة مخصصة" },
    desc: { en: "Tailored internal tools, dashboards & automations.", ar: "أدوات داخلية ولوحات تحكم وأتمتة على مقاسك." },
    icon: Cog,
    basePrice: 1200,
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

const userInfoSchema = z.object({
  name: z.string().trim().min(2).max(200),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(5).max(40),
  whatsapp: z.string().trim().min(5).max(40),
});

type DynamicAnswers = Record<string, string>;

interface DynamicField {
  id: string;
  label: { en: string; ar: string };
  type: "text" | "number" | "email" | "tel" | "select" | "textarea";
  placeholder?: { en: string; ar: string };
  options?: { en: string; ar: string }[];
  required?: boolean;
}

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
        pickService: "اختر الخدمة",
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
        payDeposit: (amt: number) => `ادفع العربون (${amt}$) للبدء`,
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
        pickService: "Pick a service",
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
        payDeposit: (amt: number) => `Pay Deposit ($${amt}) to Start`,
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
  const [service, setService] = useState<ServiceKey | null>(null);
  const [answers, setAnswers] = useState<DynamicAnswers>({});
  const [user, setUser] = useState({ name: "", email: "", phone: "", whatsapp: "" });
  const [pkg, setPkg] = useState<PackageDef["key"]>("pro");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const selectedService = useMemo(() => SERVICES.find((s) => s.key === service) || null, [service]);
  const selectedPackage = useMemo(() => PACKAGES.find((p) => p.key === pkg)!, [pkg]);
  const estimatedPrice = useMemo(() => {
    if (!selectedService) return 0;
    return Math.round(selectedService.basePrice * selectedPackage.multiplier);
  }, [selectedService, selectedPackage]);
  const depositAmount = useMemo(() => Math.round(estimatedPrice * 0.3), [estimatedPrice]);

  const progress = ((step + 1) / STEPS.length) * 100;

  const fieldSections = useMemo<FieldSection[]>(() => {
    switch (service) {
      case "website":
        return [
          {
            title: "Project understanding",
            icon: Target,
            fields: [
              { id: "websiteType", label: "Website type", type: "select", options: ["Business website", "E-commerce store", "Landing page", "Web app / SaaS"], required: true },
              { id: "mainGoal", label: "Main goal", type: "select", options: ["Sales", "Lead generation", "Showcase services", "Bookings"], required: true },
            ],
          },
          {
            title: "Project scope",
            icon: PackageIcon,
            fields: [
              { id: "pages", label: "Number of pages", type: "number", placeholder: "e.g. 5", required: true },
              { id: "contentReady", label: "Do you have content ready? (texts / images)", type: "select", options: ["Yes, fully ready", "Partially ready", "No, I need help"], required: true },
            ],
          },
          {
            title: "Design",
            icon: Palette,
            fields: [
              { id: "references", label: "Any website example you like? (URLs)", type: "textarea", placeholder: "Paste 1-3 inspiration URLs", required: false },
              { id: "brandIdentity", label: "Do you have brand identity? (Logo / Colors)", type: "select", options: ["Yes, complete identity", "Logo only", "No, I need design"], required: true },
            ],
          },
          {
            title: "Technical",
            icon: Settings2,
            fields: [
              { id: "needsDashboard", label: "Do you need an admin dashboard?", type: "select", options: ["Yes", "No", "Not sure"], required: true },
              { id: "needsPayment", label: "Do you need online payment integration?", type: "select", options: ["Yes", "No", "Maybe later"], required: true },
            ],
          },
          {
            title: "Timeline",
            icon: Clock,
            fields: [
              { id: "deadline", label: "When do you want it delivered?", type: "select", options: ["ASAP (within 2 weeks)", "1 month", "2-3 months", "Flexible"], required: true },
            ],
          },
        ];
      case "ads":
        return [
          {
            title: "Business",
            icon: Target,
            fields: [
              { id: "businessType", label: "Business type", type: "text", placeholder: "e.g. E-commerce, SaaS, Local store", required: true },
              { id: "goal", label: "Campaign goal", type: "select", options: ["Leads", "Sales", "Brand awareness", "App installs"], required: true },
            ],
          },
          {
            title: "Budget & audience",
            icon: PackageIcon,
            fields: [
              { id: "budget", label: "Monthly ad budget (USD)", type: "number", placeholder: "e.g. 1000", required: true },
              { id: "audience", label: "Target audience / location", type: "text", placeholder: "e.g. Women 25-40, Cairo", required: false },
            ],
          },
          {
            title: "Assets",
            icon: Palette,
            fields: [
              { id: "creatives", label: "Do you have creatives ready? (images / videos)", type: "select", options: ["Yes", "Partially", "No, I need design"], required: true },
              { id: "landingPage", label: "Do you have a landing page?", type: "select", options: ["Yes", "No, I need one"], required: true },
            ],
          },
          {
            title: "Timeline",
            icon: Clock,
            fields: [
              { id: "deadline", label: "When do you want to launch?", type: "select", options: ["ASAP", "Within 2 weeks", "Within a month", "Flexible"], required: true },
            ],
          },
        ];
      case "chatbot":
        return [
          {
            title: "Platform & purpose",
            icon: Target,
            fields: [
              { id: "platform", label: "Platform", type: "select", options: ["WhatsApp", "Facebook Messenger", "Instagram", "Website widget"], required: true },
              { id: "useCase", label: "Main use case", type: "select", options: ["Lead qualification", "Customer support", "Bookings", "Sales / orders"], required: true },
            ],
          },
          {
            title: "Scope",
            icon: PackageIcon,
            fields: [
              { id: "languages", label: "Supported languages", type: "select", options: ["Arabic only", "English only", "Arabic + English", "Other"], required: true },
              { id: "integrations", label: "Integrations needed", type: "text", placeholder: "e.g. CRM, Google Sheets, Stripe", required: false },
            ],
          },
          {
            title: "Technical",
            icon: Settings2,
            fields: [
              { id: "humanHandoff", label: "Do you need human handoff?", type: "select", options: ["Yes", "No"], required: true },
              { id: "aiPowered", label: "AI-powered (GPT) or rule-based?", type: "select", options: ["AI-powered (smart)", "Rule-based (flows)", "Hybrid"], required: true },
            ],
          },
          {
            title: "Timeline",
            icon: Clock,
            fields: [
              { id: "deadline", label: "Desired delivery date", type: "select", options: ["ASAP", "Within 2 weeks", "Within a month", "Flexible"], required: true },
            ],
          },
        ];
      case "custom":
        return [
          {
            title: "System overview",
            icon: Target,
            fields: [
              { id: "systemType", label: "System type", type: "select", options: ["Internal dashboard", "Booking system", "CRM", "Marketplace", "Other"], required: true },
              { id: "description", label: "Describe what the system should do", type: "textarea", placeholder: "Main features, workflows…", required: true },
            ],
          },
          {
            title: "Scale",
            icon: PackageIcon,
            fields: [
              { id: "users", label: "Expected number of users", type: "number", placeholder: "e.g. 50", required: true },
              { id: "roles", label: "User roles needed", type: "text", placeholder: "e.g. Admin, Manager, Customer", required: false },
            ],
          },
          {
            title: "Integrations",
            icon: Settings2,
            fields: [
              { id: "integrations", label: "Required integrations", type: "text", placeholder: "e.g. Stripe, WhatsApp API, Google Sheets", required: false },
              { id: "auth", label: "Authentication method", type: "select", options: ["Email + password", "Social login (Google)", "Phone OTP", "Not sure"], required: false },
            ],
          },
          {
            title: "Timeline",
            icon: Clock,
            fields: [
              { id: "deadline", label: "When do you need it delivered?", type: "select", options: ["ASAP", "1 month", "2-3 months", "Flexible"], required: true },
            ],
          },
        ];
      case "courses":
        return [
          {
            title: "Your interest",
            icon: Target,
            fields: [
              { id: "courseInterest", label: "Course interest", type: "select", options: ["Marketing", "Freelancing", "E-commerce", "Mini SaaS", "AI Publishing"], required: true },
              { id: "level", label: "Your current level", type: "select", options: ["Beginner", "Intermediate", "Advanced"], required: true },
            ],
          },
          {
            title: "Goals",
            icon: PackageIcon,
            fields: [
              { id: "goal", label: "What do you want to achieve?", type: "textarea", placeholder: "e.g. Launch a freelance career in 3 months", required: true },
              { id: "timePerWeek", label: "Hours you can dedicate per week", type: "select", options: ["1-3 hours", "4-7 hours", "8+ hours"], required: false },
            ],
          },
        ];
      default:
        return [];
    }
  }, [service]);

  const dynamicFields = useMemo(
    () => fieldSections.flatMap((s) => s.fields),
    [fieldSections]
  );

  const validateDynamic = (): boolean => {
    for (const f of dynamicFields) {
      if (f.required && !answers[f.id]?.trim()) {
        toast.error(`Please fill: ${f.label}`);
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (step === 0 && !service) {
      toast.error("Please select a service");
      return;
    }
    if (step === 1 && !validateDynamic()) return;
    if (step === 2) {
      const parsed = userInfoSchema.safeParse(user);
      if (!parsed.success) {
        toast.error(parsed.error.issues[0]?.message || "Invalid info");
        return;
      }
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const goBack = () => setStep((s) => Math.max(s - 1, 0));

  const handleSubmit = async () => {
    if (!selectedService) return;
    setSubmitting(true);
    try {
      const message = [
        `Service: ${selectedService.title}`,
        `Package: ${selectedPackage.name}`,
        `Estimated price: $${estimatedPrice}`,
        `Deposit: $${depositAmount}`,
        `WhatsApp: ${user.whatsapp}`,
        "",
        "Details:",
        ...dynamicFields.map((f) => `- ${f.label}: ${answers[f.id] || "—"}`),
      ].join("\n");

      const { error } = await supabase.from("leads").insert({
        name: user.name,
        email: user.email,
        phone: user.phone,
        message,
        source: `service-request:${service}`,
      });
      if (error) throw error;

      // Fire-and-forget automation webhook (n8n)
      supabase.functions
        .invoke("lead-automation", {
          body: {
            name: user.name,
            email: user.email,
            phone: user.phone,
            whatsapp: user.whatsapp,
            service: selectedService.title,
            serviceKey: service,
            package: selectedPackage.name,
            estimatedPrice,
            depositAmount,
            answers,
          },
        })
        .catch(() => {});

      setSubmitted(true);
      setStep(STEPS.length - 1);
      toast.success("Request submitted successfully!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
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
            Service Request
          </div>
          <h2 className="text-4xl lg:text-5xl mb-3">Tell us what you need</h2>
          <p className="text-foreground/70">Answer a few quick questions and get an instant estimate.</p>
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
                <span className="hidden sm:inline">{s.label}</span>
              </div>
            ))}
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        <div className="rounded-3xl bg-card border border-border shadow-card p-6 sm:p-8">
          {/* Step 1: Service */}
          {step === 0 && (
            <div className="space-y-4">
              <h3 className="text-2xl font-semibold mb-2">Pick a service</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {SERVICES.map((s) => {
                  const Icon = s.icon;
                  const active = service === s.key;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setService(s.key)}
                      className={`text-left rounded-2xl border p-4 transition-all hover:border-primary/50 hover:shadow-card ${
                        active ? "border-primary bg-primary/5 shadow-card" : "border-border bg-background"
                      }`}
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
                          <div className="font-semibold">{s.title}</div>
                          <div className="text-sm text-foreground/60 mt-0.5">{s.desc}</div>
                          <div className="text-xs text-primary mt-2 font-medium">From ${s.basePrice}</div>
                        </div>
                        {active && <Check className="h-5 w-5 text-primary shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 2: Dynamic Questions (grouped by section) */}
          {step === 1 && selectedService && (
            <div className="space-y-7">
              <div>
                <h3 className="text-2xl font-semibold mb-1">A few details about your {selectedService.title.toLowerCase()}</h3>
                <p className="text-sm text-foreground/60">Help us tailor the perfect solution for you.</p>
              </div>

              {fieldSections.map((section) => {
                const SecIcon = section.icon;
                return (
                  <div key={section.title} className="rounded-2xl border border-border bg-background/50 p-5">
                    <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <SecIcon className="h-4 w-4" />
                      </div>
                      <h4 className="font-semibold text-base">{section.title}</h4>
                    </div>
                    <div className="space-y-4">
                      {section.fields.map((f) => (
                        <div key={f.id} className="space-y-2">
                          <Label htmlFor={f.id}>
                            {f.label} {f.required && <span className="text-destructive">*</span>}
                          </Label>
                          {f.type === "select" ? (
                            <select
                              id={f.id}
                              value={answers[f.id] || ""}
                              onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <option value="">Select an option…</option>
                              {f.options?.map((o) => (
                                <option key={o} value={o}>
                                  {o}
                                </option>
                              ))}
                            </select>
                          ) : f.type === "textarea" ? (
                            <Textarea
                              id={f.id}
                              placeholder={f.placeholder}
                              value={answers[f.id] || ""}
                              onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
                              rows={3}
                              maxLength={1000}
                            />
                          ) : (
                            <Input
                              id={f.id}
                              type={f.type}
                              placeholder={f.placeholder}
                              value={answers[f.id] || ""}
                              onChange={(e) => setAnswers({ ...answers, [f.id]: e.target.value })}
                              maxLength={300}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Step 3: User Info */}
          {step === 2 && (
            <div className="space-y-5">
              <h3 className="text-2xl font-semibold mb-2">Your contact info</h3>
              <div className="space-y-2">
                <Label htmlFor="name">Full name *</Label>
                <Input id="name" value={user.name} onChange={(e) => setUser({ ...user, name: e.target.value })} maxLength={200} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email (Gmail preferred) *</Label>
                  <Input id="email" type="email" value={user.email} onChange={(e) => setUser({ ...user, email: e.target.value })} maxLength={320} placeholder="you@gmail.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone *</Label>
                  <Input id="phone" type="tel" value={user.phone} onChange={(e) => setUser({ ...user, phone: e.target.value })} maxLength={40} placeholder="+20 100 000 0000" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="whatsapp" className="flex items-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5 text-primary" />
                  WhatsApp number *
                </Label>
                <Input id="whatsapp" type="tel" value={user.whatsapp} onChange={(e) => setUser({ ...user, whatsapp: e.target.value })} maxLength={40} placeholder="+20 100 000 0000" />
                <p className="text-xs text-foreground/60">We'll reach out on WhatsApp within 24 hours.</p>
              </div>
            </div>
          )}


          {/* Step 4: Pricing */}
          {step === 3 && selectedService && (
            <div className="space-y-6">
              <div>
                <h3 className="text-2xl font-semibold mb-1">Choose your package</h3>
                <p className="text-sm text-foreground/60">Estimated for {selectedService.title}</p>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {PACKAGES.map((p) => {
                  const active = pkg === p.key;
                  const price = Math.round(selectedService.basePrice * p.multiplier);
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => setPkg(p.key)}
                      className={`relative text-left rounded-2xl border p-4 transition-all hover:border-primary/50 ${
                        active ? "border-primary bg-primary/5 shadow-card" : "border-border bg-background"
                      }`}
                    >
                      {p.highlight && (
                        <span className="absolute -top-2 right-3 text-[10px] font-semibold bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                          POPULAR
                        </span>
                      )}
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-2xl font-bold mt-1">${price}</div>
                      <ul className="mt-3 space-y-1.5">
                        {p.features.map((f) => (
                          <li key={f} className="text-xs text-foreground/70 flex items-start gap-1.5">
                            <Check className="h-3 w-3 text-primary mt-0.5 shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-foreground/70">Estimated total</span>
                  <span className="text-2xl font-bold">${estimatedPrice}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground/70">Deposit to start (30%)</span>
                  <span className="font-semibold text-primary">${depositAmount}</span>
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
                {submitting ? "Submitting…" : `Pay Deposit ($${depositAmount}) to Start`}
              </Button>
            </div>
          )}

          {/* Step 5: Done */}
          {step === 4 && submitted && (
            <div className="text-center py-6 space-y-4">
              <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                <PartyPopper className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-2xl font-semibold">Request received!</h3>
              <p className="text-foreground/70 max-w-md mx-auto">
                Thanks {user.name.split(" ")[0]}! We received your request for{" "}
                <span className="font-semibold">{selectedService?.title}</span>. Our team will reach out within 24 hours
                at <span className="font-semibold">{user.email}</span>.
              </p>
            </div>
          )}

          {/* Nav buttons */}
          {step < 3 && (
            <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
              <Button variant="ghost" onClick={goBack} disabled={step === 0}>
                <ChevronLeft /> Back
              </Button>
              <Button variant="hero" onClick={goNext}>
                Continue <ChevronRight />
              </Button>
            </div>
          )}
          {step === 3 && (
            <div className="flex items-center justify-start mt-6">
              <Button variant="ghost" onClick={goBack}>
                <ChevronLeft /> Back
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
