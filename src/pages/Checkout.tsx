import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Upload, Loader2, ShieldCheck, ArrowLeft, Check } from "lucide-react";
import { usePricingData, findPrice, planFeatures } from "@/hooks/use-pricing-data";
import { PaymentProofDialog } from "@/components/payments/PaymentProofDialog";
import { useGeoMarket, getStoredMarket } from "@/hooks/use-geo-market";
import { initializePaddle, getPaddlePriceId } from "@/lib/paddle";
import { CreditCard, Building2 } from "lucide-react";

const GEO_TO_MARKET: Record<string, string> = { egypt: "eg", gcc: "gcc", international: "intl" };

type Billing = "monthly" | "yearly";

export default function Checkout() {
  const { planCode = "" } = useParams();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const { t, lang } = useI18n();
  const ar = lang === "ar";

  const { loading: pricingLoading, markets, plans, prices, features } = usePricingData();
  const geo = useGeoMarket();
  const [marketCode, setMarketCode] = useState<string>(search.get("market") || "");
  const [billing, setBilling] = useState<Billing>(
    (search.get("billing") as Billing) || "monthly",
  );
  const [payMethod, setPayMethod] = useState<"transfer" | "card">("transfer");
  const [cardLoading, setCardLoading] = useState(false);
  const [me, setMe] = useState<{ id: string; email: string; name: string | null } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [creating, setCreating] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [proofOpen, setProofOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    coupon_id: string;
    code: string;
    setup_discount_cents: number;
    monthly_discount_cents: number;
    total_discount_cents: number;
  } | null>(null);

  // Auth
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (u) {
        setMe({
          id: u.id,
          email: u.email ?? "",
          name: (u.user_metadata?.full_name as string) ?? null,
        });
        setName((u.user_metadata?.full_name as string) ?? "");
      }
      setAuthChecked(true);
    });
  }, []);

  // Auto-select market from geo / stored when none provided in URL
  useEffect(() => {
    if (marketCode || markets.length === 0) return;
    const stored = getStoredMarket();
    const targetGeo = stored ?? (!geo.loading ? geo.market : null);
    const targetCode = targetGeo ? GEO_TO_MARKET[targetGeo] : null;
    if (!targetCode) return;
    if (markets.find((m) => m.code === targetCode)) setMarketCode(targetCode);
  }, [markets, marketCode, geo.loading, geo.market]);

  const plan = useMemo(() => plans.find((p) => p.code === planCode), [plans, planCode]);
  const market = useMemo(
    () => markets.find((m) => m.code === marketCode) || markets[0],
    [markets, marketCode],
  );
  const price = useMemo(
    () => (plan && market ? findPrice(prices, plan.id, market.id) : undefined),
    [prices, plan, market],
  );
  const planFeats = useMemo(
    () => (plan ? planFeatures(features, plan.id) : []),
    [features, plan],
  );

  const setupCents = price?.setup_amount_cents ?? 0;
  const monthlyCents = price?.monthly_amount_cents ?? 0;
  const yearlyDiscount = price?.yearly_discount_percent ?? 20;
  const recurringCents =
    billing === "yearly"
      ? Math.round(monthlyCents * 12 * (1 - yearlyDiscount / 100))
      : monthlyCents;
  const subtotalCents = setupCents + recurringCents;
  // Apply coupon discounts (monthly_discount applies once to recurring portion)
  const couponSetupOff = appliedCoupon?.setup_discount_cents ?? 0;
  const couponMonthlyOff = appliedCoupon?.monthly_discount_cents ?? 0;
  // Scale monthly discount by 12 for yearly billing
  const recurringDiscount =
    billing === "yearly" && couponMonthlyOff > 0
      ? Math.min(recurringCents, couponMonthlyOff * 12)
      : Math.min(recurringCents, couponMonthlyOff);
  const setupDiscount = Math.min(setupCents, couponSetupOff);
  const totalDiscount = setupDiscount + recurringDiscount;
  const totalCents = Math.max(0, subtotalCents - totalDiscount);
  const isCustom = plan?.is_custom_pricing ?? false;

  const fmt = (cents: number) => {
    if (!market) return "—";
    const v = cents / 100;
    return market.currency === "USD"
      ? `$${v.toLocaleString()}`
      : `${v.toLocaleString()} ${market.currency_symbol}`;
  };

  const ensureLoggedIn = () => {
    if (!me) {
      toast.error(ar ? "سجّل الدخول لإكمال الطلب" : "Please sign in to continue");
      navigate(`/auth?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return false;
    }
    return true;
  };

  const applyCoupon = async () => {
    if (!couponInput.trim() || !plan || !market) return;
    setCouponLoading(true);
    try {
      const { data, error } = await supabase.rpc("validate_coupon", {
        _code: couponInput.trim(),
        _plan_id: plan.id,
        _market_id: market.id,
        _setup_cents: setupCents,
        _monthly_cents: monthlyCents,
        _user_id: me?.id ?? null,
      });
      if (error) throw error;
      const result = data as {
        valid: boolean;
        reason?: string;
        coupon_id?: string;
        code?: string;
        setup_discount_cents?: number;
        monthly_discount_cents?: number;
        total_discount_cents?: number;
      };
      if (!result.valid) {
        const reasons: Record<string, string> = ar
          ? {
              not_found: "كود غير موجود",
              not_started: "لم يبدأ بعد",
              expired: "منتهي الصلاحية",
              limit_reached: "تم الوصول للحد الأقصى",
              plan_not_allowed: "لا يطبّق على هذه الباقة",
              market_not_allowed: "لا يطبّق على هذا السوق",
              per_user_limit: "استخدمته من قبل",
            }
          : {
              not_found: "Code not found",
              not_started: "Not started yet",
              expired: "Expired",
              limit_reached: "Limit reached",
              plan_not_allowed: "Not applicable to this plan",
              market_not_allowed: "Not applicable to this market",
              per_user_limit: "Already used",
            };
        toast.error(reasons[result.reason ?? ""] ?? (ar ? "كود غير صالح" : "Invalid code"));
        setAppliedCoupon(null);
        return;
      }
      setAppliedCoupon({
        coupon_id: result.coupon_id!,
        code: result.code!,
        setup_discount_cents: result.setup_discount_cents ?? 0,
        monthly_discount_cents: result.monthly_discount_cents ?? 0,
        total_discount_cents: result.total_discount_cents ?? 0,
      });
      toast.success(ar ? "تم تطبيق الكوبون" : "Coupon applied");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
  };

  const createOrder = async (): Promise<string | null> => {
    if (!plan || !market) return null;
    if (!ensureLoggedIn() || !me) return null;
    if (orderId) return orderId;
    setCreating(true);
    try {
      const { data, error } = await supabase
        .from("subscription_orders")
        .insert({
          client_user_id: me.id,
          client_email: me.email,
          client_name: name || me.name,
          client_phone: phone || null,
          plan_id: plan.id,
          market_id: market.id,
          billing,
          setup_amount_cents: setupCents,
          monthly_amount_cents: monthlyCents,
          subtotal_amount_cents: subtotalCents,
          discount_amount_cents: totalDiscount,
          total_amount_cents: totalCents,
          coupon_id: appliedCoupon?.coupon_id ?? null,
          coupon_code: appliedCoupon?.code ?? null,
          currency: market.currency,
          status: "pending_payment",
        })
        .select("id")
        .single();
      if (error) throw error;
      setOrderId(data.id);
      // Record redemption (best-effort)
      if (appliedCoupon) {
        await supabase.from("coupon_redemptions").insert({
          coupon_id: appliedCoupon.coupon_id,
          subscription_order_id: data.id,
          client_user_id: me.id,
          client_email: me.email,
          discount_amount_cents: totalDiscount,
          currency: market.currency,
        });
      }
      // Send notifications (best-effort, non-blocking)
      const planName = ar ? plan.name_ar : plan.name_en;
      const amount = `${(totalCents / 100).toLocaleString()} ${market.currency}`;
      supabase.functions.invoke("send-email", {
        body: {
          to: me.email,
          template: "order_received",
          data: { client_name: name || me.name, plan_name: planName },
        },
      }).catch(() => {});
      // Notify admins
      supabase.from("app_settings_public").select("contact_email, notify_on_new_lead").maybeSingle()
        .then(({ data: settings }) => {
          if (settings?.contact_email && settings.notify_on_new_lead !== false) {
            supabase.functions.invoke("send-email", {
              body: {
                to: settings.contact_email,
                template: "admin_new_order",
                data: {
                  client_name: name || me.name,
                  client_email: me.email,
                  plan_name: planName,
                  billing,
                  amount,
                },
              },
            }).catch(() => {});
          }
        });
      return data.id;
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to create order");
      return null;
    } finally {
      setCreating(false);
    }
  };

  const handleProofClick = async () => {
    const id = await createOrder();
    if (!id) return;
    setProofOpen(true);
  };

  const handleCardClick = async () => {
    if (!plan || !market || !price?.paddle_price_id_monthly) return;
    if (!ensureLoggedIn() || !me) return;
    setCardLoading(true);
    try {
      const id = await createOrder();
      if (!id) return;
      await initializePaddle();
      const paddlePriceId = await getPaddlePriceId(price.paddle_price_id_monthly);
      window.Paddle.Checkout.open({
        items: [{ priceId: paddlePriceId, quantity: 1 }],
        customer: { email: me.email },
        customData: { userId: me.id, orderId: id },
        settings: {
          displayMode: "overlay",
          successUrl: `${window.location.origin}/client?checkout=success`,
          allowLogout: false,
          variant: "one-page",
        },
      });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to open checkout");
    } finally {
      setCardLoading(false);
    }
  };
    const id = await createOrder();
    if (!id) return;
    setProofOpen(true);
  };

  const onProofSuccess = async () => {
    if (orderId) {
      await supabase
        .from("subscription_orders")
        .update({ status: "awaiting_review" })
        .eq("id", orderId);
    }
    toast.success(ar ? "تم إرسال الطلب، فريقنا هيراجع الدفع" : "Order submitted, our team will review your payment");
    navigate("/client");
  };

  if (pricingLoading || !authChecked) {
    return (
      <div className="min-h-screen grid place-items-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Card className="p-8 max-w-md text-center">
          <h1 className="font-bold text-xl mb-2">{ar ? "الباقة غير موجودة" : "Plan not found"}</h1>
          <Button onClick={() => navigate("/#pricing")} className="mt-4">
            {ar ? "العودة للأسعار" : "Back to pricing"}
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      
      <main className="container max-w-6xl py-10">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/#pricing")}
          className="mb-6"
        >
          <ArrowLeft className={`h-4 w-4 ${ar ? "rotate-180" : ""}`} />
          {ar ? "تغيير الباقة" : "Change plan"}
        </Button>

        <div className="grid lg:grid-cols-[1fr_400px] gap-8">
          {/* LEFT: Checkout */}
          <div className="space-y-6">
            <div>
              <Badge className="mb-3">{ar ? "إتمام الطلب" : "Checkout"}</Badge>
              <h1 className="text-3xl font-extrabold mb-1">
                {ar ? plan.name_ar : plan.name_en}
              </h1>
              {plan.tagline_en && (
                <p className="text-muted-foreground">
                  {ar ? plan.tagline_ar : plan.tagline_en}
                </p>
              )}
            </div>

            {/* Market & Billing */}
            <Card className="p-5 space-y-4">
              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground mb-2 block">
                  {ar ? "السوق" : "Market"}
                </Label>
                <div className="flex flex-wrap gap-2">
                  {markets.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMarketCode(m.code)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold border transition ${
                        market?.id === m.id
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      {ar ? m.name_ar : m.name_en} ({m.currency})
                    </button>
                  ))}
                </div>
              </div>
              {!isCustom && (
                <div>
                  <Label className="text-xs uppercase tracking-wider text-muted-foreground mb-2 block">
                    {ar ? "نوع الفوترة" : "Billing"}
                  </Label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setBilling("monthly")}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold border transition ${
                        billing === "monthly"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      {ar ? "شهري" : "Monthly"}
                    </button>
                    <button
                      onClick={() => setBilling("yearly")}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold border transition ${
                        billing === "yearly"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "border-border hover:bg-muted"
                      }`}
                    >
                      {ar ? `سنوي (وفّر ${yearlyDiscount}%)` : `Yearly (save ${yearlyDiscount}%)`}
                    </button>
                  </div>
                </div>
              )}
            </Card>

            {/* Customer info */}
            {me && (
              <Card className="p-5 space-y-4">
                <h3 className="font-bold">{ar ? "بياناتك" : "Your info"}</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">{ar ? "الاسم" : "Name"}</Label>
                    <Input value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <Label className="text-xs">{ar ? "رقم الهاتف" : "Phone"}</Label>
                    <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  {ar ? "البريد المرتبط بحسابك: " : "Account email: "}
                  <span className="font-mono">{me.email}</span>
                </p>
              </Card>
            )}

            {/* Payment methods */}
            <Card className="p-5">
              <h3 className="font-bold mb-4">{ar ? "اختر طريقة الدفع" : "Choose payment method"}</h3>
              {isCustom ? (
                <div className="rounded-lg bg-muted/40 p-5 text-center">
                  <p className="text-sm mb-3">
                    {ar
                      ? "هذه الباقة بسعر مخصص. تواصل مع فريق المبيعات للحصول على عرض."
                      : "This plan has custom pricing. Contact our sales team for a quote."}
                  </p>
                  <Button onClick={() => navigate("/#contact")}>
                    {ar ? "تواصل معنا" : "Contact sales"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Method tabs (card visible only when monthly + paddle id available) */}
                  {(() => {
                    const cardAvailable =
                      billing === "monthly" && !!price?.paddle_price_id_monthly;
                    return (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setPayMethod("transfer")}
                          className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-semibold transition ${
                            payMethod === "transfer"
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border hover:bg-muted"
                          }`}
                        >
                          <Building2 className="h-4 w-4" />
                          {ar ? "تحويل بنكي / إيصال" : "Bank transfer"}
                        </button>
                        <button
                          onClick={() => cardAvailable && setPayMethod("card")}
                          disabled={!cardAvailable}
                          className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-semibold transition ${
                            payMethod === "card" && cardAvailable
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                          }`}
                          title={
                            cardAvailable
                              ? ""
                              : ar
                                ? "متوفر للاشتراك الشهري فقط حالياً"
                                : "Available for monthly billing only"
                          }
                        >
                          <CreditCard className="h-4 w-4" />
                          {ar ? "بطاقة (تجديد تلقائي)" : "Card (auto-renew)"}
                        </button>
                      </div>
                    );
                  })()}

                  {payMethod === "transfer" ? (
                    <>
                      <p className="text-sm text-muted-foreground">
                        {ar
                          ? "حوّل المبلغ إلى أحد حساباتنا (إنستا باي / فودافون كاش / تحويل بنكي / Wise / PayPal) ثم ارفع صورة الإيصال هنا، وفريقنا هيراجع الدفع ويبدأ الخدمة."
                          : "Transfer the amount to one of our accounts (InstaPay, Vodafone Cash, Bank Transfer, Wise, PayPal) then upload the receipt. Our team will review and start your service."}
                      </p>
                      <div className="rounded-lg bg-muted/40 p-4 text-sm space-y-1">
                        <div className="font-bold">{ar ? "المبلغ المطلوب:" : "Amount due:"}</div>
                        <div className="text-2xl font-extrabold text-primary">{fmt(totalCents)}</div>
                      </div>
                      <Button
                        onClick={handleProofClick}
                        disabled={creating || !me}
                        size="lg"
                        variant="default"
                        className="w-full"
                      >
                        {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                        <Upload className="h-4 w-4" />
                        {ar ? "رفع إيصال الدفع" : "Upload payment receipt"}
                      </Button>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {ar ? "مراجعة يدوية من فريقنا خلال 24 ساعة" : "Reviewed by our team within 24 hours"}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm space-y-2">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            {ar ? "اشتراك شهري بالبطاقة" : "Monthly subscription (card)"}
                          </span>
                          <span className="font-extrabold text-primary text-lg">
                            {fmt(monthlyCents)}
                            <span className="text-xs text-muted-foreground"> /{ar ? "شهر" : "mo"}</span>
                          </span>
                        </div>
                        {setupCents > 0 && (
                          <div className="flex justify-between text-xs pt-2 border-t border-border">
                            <span className="text-muted-foreground">
                              {ar ? "رسوم التأسيس (مرة واحدة، تحويل يدوي)" : "Setup fee (one-time, transfer)"}
                            </span>
                            <span className="font-bold">{fmt(setupCents)}</span>
                          </div>
                        )}
                      </div>
                      {setupCents > 0 && (
                        <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
                          {ar
                            ? "ملاحظة: البطاقة تخصم الاشتراك الشهري تلقائياً. رسوم التأسيس تتدفع تحويل بنكي منفصل من تبويب 'تحويل بنكي'."
                            : "Note: Card charges only the monthly subscription. Setup fee must be paid separately via the Bank transfer tab."}
                        </p>
                      )}
                      <Button
                        onClick={handleCardClick}
                        disabled={cardLoading || creating || !me}
                        size="lg"
                        variant="default"
                        className="w-full"
                      >
                        {(cardLoading || creating) && <Loader2 className="h-4 w-4 animate-spin" />}
                        <CreditCard className="h-4 w-4" />
                        {ar ? "ادفع بالبطاقة" : "Pay with card"}
                      </Button>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {ar ? "دفع آمن عبر Paddle، تجديد تلقائي شهرياً" : "Secure checkout via Paddle, auto-renews monthly"}
                      </div>
                    </>
                  )}
                </div>
              )}
              {!me && (
                <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                  {ar ? "لازم تسجّل الدخول الأول. " : "You need to sign in first. "}
                  <button
                    className="underline font-semibold"
                    onClick={() =>
                      navigate(`/auth?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`)
                    }
                  >
                    {ar ? "تسجيل الدخول" : "Sign in"}
                  </button>
                </div>
              )}
            </Card>
          </div>

          {/* RIGHT: Summary */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Card className="p-5 space-y-4">
              <h3 className="font-bold text-lg">{ar ? "ملخص الطلب" : "Order summary"}</h3>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {ar ? "تأسيس (مرة واحدة)" : "Setup (one-time)"}
                  </span>
                  <span className="font-bold">{fmt(setupCents)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    {billing === "yearly"
                      ? ar
                        ? "اشتراك سنوي"
                        : "Yearly subscription"
                      : ar
                        ? "اشتراك شهري"
                        : "Monthly subscription"}
                  </span>
                  <span className="font-bold">{fmt(recurringCents)}</span>
                </div>
                {totalDiscount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>
                      {ar ? "خصم" : "Discount"}{" "}
                      {appliedCoupon && (
                        <span className="font-mono text-xs">({appliedCoupon.code})</span>
                      )}
                    </span>
                    <span className="font-bold">-{fmt(totalDiscount)}</span>
                  </div>
                )}
                <div className="border-t border-border pt-2 mt-2 flex justify-between text-base">
                  <span className="font-bold">{ar ? "الإجمالي اليوم" : "Total today"}</span>
                  <span className="font-extrabold text-primary text-lg">{fmt(totalCents)}</span>
                </div>
              </div>

              {/* Coupon */}
              {!isCustom && (
                <div className="border-t border-border pt-4 space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {ar ? "كوبون خصم" : "Promo code"}
                  </Label>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between rounded-lg bg-green-500/10 border border-green-500/30 p-3">
                      <div className="text-sm">
                        <div className="font-mono font-bold">{appliedCoupon.code}</div>
                        <div className="text-xs text-green-700 dark:text-green-400">
                          {ar ? "تم التطبيق" : "Applied"} · -{fmt(totalDiscount)}
                        </div>
                      </div>
                      <Button size="sm" variant="ghost" onClick={removeCoupon}>
                        {ar ? "إزالة" : "Remove"}
                      </Button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Input
                        placeholder={ar ? "أدخل الكود" : "Enter code"}
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        className="font-mono uppercase"
                      />
                      <Button
                        variant="outline"
                        onClick={applyCoupon}
                        disabled={couponLoading || !couponInput.trim()}
                      >
                        {couponLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : ar ? (
                          "تطبيق"
                        ) : (
                          "Apply"
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {planFeats.length > 0 && (
                <div className="border-t border-border pt-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                    {ar ? "تشمل الباقة" : "What's included"}
                  </div>
                  <ul className="space-y-1.5">
                    {planFeats.slice(0, 8).map((f) => (
                      <li key={f.id} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
                        <span>{ar ? f.label_ar : f.label_en}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>

      {me && plan && (
        <PaymentProofDialog
          open={proofOpen}
          onOpenChange={setProofOpen}
          projectId={null}
          proofType="deposit"
          defaultAmountCents={totalCents}
          defaultCurrency={market?.currency ?? "USD"}
          clientEmail={me.email}
          clientName={name || me.name}
          onSuccess={onProofSuccess}
        />
      )}
    </div>
  );
}
