import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Check, Crown, Sparkles, Star } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { usePaddleCheckout } from "@/hooks/usePaddleCheckout";
import { useDocumentMeta } from "@/lib/useDocumentMeta";

type Plan = {
  id: string;
  code: string;
  tier: "basic" | "pro" | "vip";
  name_en: string;
  name_ar: string;
  tagline_en: string | null;
  tagline_ar: string | null;
  badge_en: string | null;
  badge_ar: string | null;
  features_en: string[] | null;
  features_ar: string[] | null;
  is_recommended: boolean;
  max_courses: number | null;
  max_devices: number;
  certificates_enabled: boolean;
  direct_support_enabled: boolean;
  early_access_enabled: boolean;
  monthly_session_enabled: boolean;
  paddle_product_id: string | null;
  paddle_price_id_monthly: string | null;
  paddle_price_id_yearly: string | null;
};

type Price = {
  plan_id: string;
  market_code: string;
  currency: string;
  monthly_price_cents: number;
  yearly_price_cents: number;
  yearly_discount_percent: number;
};

const LearnPlans = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const navigate = useNavigate();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [prices, setPrices] = useState<Price[]>([]);
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [market, setMarket] = useState<"EG" | "INTL">("EG");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const { openCheckout: openPaddle } = usePaddleCheckout();

  useDocumentMeta({
    title: isAr ? "خطط الاشتراك التعليمية | وميض" : "Learning Subscription Plans | WAMEEDH",
    description: isAr
      ? "اختر خطة اشتراك وميض التعليمية المناسبة لك: أساسي، احترافي، أو VIP. وصول لمكتبة الدورات، شهادات معتمدة، ومميزات حصرية."
      : "Choose the Wameedh learning plan that fits you: Basic, Pro, or VIP. Access the course library, verified certificates, and exclusive features.",
    path: "/learn/plans",
  });

  useEffect(() => {
    (async () => {
      const [p, pr] = await Promise.all([
        supabase
          .from("subscription_plans")
          .select("*")
          .eq("active", true)
          .order("position"),
        supabase.from("plan_market_prices").select("*"),
      ]);
      if (p.data) setPlans(p.data as any);
      if (pr.data) setPrices(pr.data as any);
      setLoading(false);
    })();
  }, []);

  const priceFor = (planId: string) =>
    prices.find((x) => x.plan_id === planId && x.market_code === market);

  const tierIcon = (tier: string) => {
    if (tier === "vip") return <Crown className="h-5 w-5" />;
    if (tier === "pro") return <Sparkles className="h-5 w-5" />;
    return <Star className="h-5 w-5" />;
  };

  const handleSubscribe = async (plan: Plan) => {
    setSubmitting(plan.id);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) {
        toast({ title: isAr ? "سجّل الدخول أولاً" : "Please sign in first" });
        navigate("/auth?redirect=/learn/plans");
        return;
      }
      const price = priceFor(plan.id);
      if (!price) {
        toast({ title: isAr ? "السعر غير متاح" : "Price not available", variant: "destructive" });
        return;
      }
      const paddlePriceId =
        billing === "monthly" ? plan.paddle_price_id_monthly : plan.paddle_price_id_yearly;
      if (!paddlePriceId) {
        toast({
          title: isAr ? "الدفع لسه قيد التجهيز" : "Card payment coming soon",
          description: isAr
            ? "الأسعار النهائية لباقات الأكاديمية لسه بتتحدد. تواصل معنا عبر واتساب لتفعيل اشتراكك يدويًا."
            : "Final Academy prices are still being set. Please contact us via WhatsApp to activate your subscription manually.",
        });
        return;
      }
      await openPaddle({
        priceId: paddlePriceId,
        customerEmail: userData.user.email ?? undefined,
        customData: { userId: userData.user.id, planCode: plan.code },
        successUrl: `${window.location.origin}/learn?welcome=1`,
      });
    } catch (e: any) {
      toast({ title: e.message ?? "Error", variant: "destructive" });
    } finally {
      setSubmitting(null);
    }
  };

  const sorted = useMemo(
    () => [...plans].sort((a, b) => (a.is_recommended === b.is_recommended ? 0 : a.is_recommended ? -1 : 1)),
    [plans],
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-12">
        <div className="text-center mb-10 max-w-2xl mx-auto">
          <Badge variant="secondary" className="mb-3">{isAr ? "أكاديمية وميض" : "WAMEEDH Academy"}</Badge>
          <h1 className="text-3xl sm:text-4xl font-bold mb-3">
            {isAr ? "اختر خطتك التعليمية" : "Choose your learning plan"}
          </h1>
          <p className="text-foreground/70">
            {isAr
              ? "اشتراك واحد، وصول كامل للكورسات، شهادات، ودعم مباشر."
              : "One subscription. Full course access, certificates, and direct support."}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3 mb-8">
          <div className="inline-flex rounded-full bg-muted p-1">
            <button
              onClick={() => setBilling("monthly")}
              className={cn("px-4 py-1.5 text-sm rounded-full font-semibold", billing === "monthly" && "bg-background shadow")}
            >
              {isAr ? "شهري" : "Monthly"}
            </button>
            <button
              onClick={() => setBilling("yearly")}
              className={cn("px-4 py-1.5 text-sm rounded-full font-semibold", billing === "yearly" && "bg-background shadow")}
            >
              {isAr ? "سنوي" : "Yearly"}
            </button>
          </div>
          <div className="inline-flex rounded-full bg-muted p-1">
            <button
              onClick={() => setMarket("EG")}
              className={cn("px-4 py-1.5 text-sm rounded-full font-semibold", market === "EG" && "bg-background shadow")}
            >
              🇪🇬 EGP
            </button>
            <button
              onClick={() => setMarket("INTL")}
              className={cn("px-4 py-1.5 text-sm rounded-full font-semibold", market === "INTL" && "bg-background shadow")}
            >
              🌍 USD
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center text-muted-foreground py-12">{isAr ? "جاري التحميل..." : "Loading..."}</div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {sorted.map((plan) => {
              const price = priceFor(plan.id);
              const cents = price ? (billing === "monthly" ? price.monthly_price_cents : price.yearly_price_cents) : 0;
              const features = (isAr ? plan.features_ar : plan.features_en) ?? [];
              return (
                <Card
                  key={plan.id}
                  className={cn(
                    "p-6 flex flex-col relative",
                    plan.is_recommended && "border-primary border-2 shadow-elevate",
                  )}
                >
                  {plan.is_recommended && (
                    <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">
                      {isAr ? plan.badge_ar ?? "الأكثر شعبية" : plan.badge_en ?? "Most Popular"}
                    </Badge>
                  )}
                  <div className="flex items-center gap-2 mb-2 text-primary">
                    {tierIcon(plan.tier)}
                    <h2 className="text-xl font-bold">{isAr ? plan.name_ar : plan.name_en}</h2>
                  </div>
                  {(plan.tagline_en || plan.tagline_ar) && (
                    <p className="text-sm text-foreground/70 mb-4">{isAr ? plan.tagline_ar : plan.tagline_en}</p>
                  )}
                  <div className="mb-5">
                    {price ? (
                      <>
                        <div className="text-3xl font-bold">
                          {(cents / 100).toFixed(0)} <span className="text-base font-medium">{price.currency}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          / {billing === "monthly" ? (isAr ? "شهرياً" : "month") : isAr ? "سنوياً" : "year"}
                        </div>
                      </>
                    ) : (
                      <div className="text-muted-foreground">{isAr ? "السعر قريباً" : "Price coming soon"}</div>
                    )}
                  </div>
                  <ul className="space-y-2 mb-6 text-sm flex-1">
                    {features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                    <li className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span>{plan.max_devices} {isAr ? "جهاز" : "device(s)"}</span>
                    </li>
                  </ul>
                  <Button
                    onClick={() => handleSubscribe(plan)}
                    disabled={submitting === plan.id || !price}
                    variant={plan.is_recommended ? "default" : "outline"}
                    className="w-full"
                  >
                    {submitting === plan.id ? (isAr ? "..." : "...") : isAr ? "اشترك الآن" : "Subscribe"}
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default LearnPlans;
