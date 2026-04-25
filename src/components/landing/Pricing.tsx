import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Check, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Plan {
  id: "basic" | "pro" | "enterprise";
  name: string;
  tagline: string;
  price: string;
  amount: number; // cents
  popular?: boolean;
  features: string[];
}

export const Pricing = () => {
  const { t } = useI18n();
  const [loading, setLoading] = useState<string | null>(null);

  const plans: Plan[] = [
    {
      id: "basic",
      name: t("pricing.basic.name"),
      tagline: t("pricing.basic.tagline"),
      price: t("pricing.basic.price"),
      amount: 4900,
      features: [
        `500 ${t("pricing.feat.leads")}`,
        `3 ${t("pricing.feat.funnels")}`,
        `5 ${t("pricing.feat.automation")}`,
        t("pricing.feat.support.email"),
      ],
    },
    {
      id: "pro",
      name: t("pricing.pro.name"),
      tagline: t("pricing.pro.tagline"),
      price: t("pricing.pro.price"),
      amount: 14900,
      popular: true,
      features: [
        `5,000 ${t("pricing.feat.leads")}`,
        `25 ${t("pricing.feat.funnels")}`,
        `50 ${t("pricing.feat.automation")}`,
        t("pricing.feat.support.priority"),
        t("pricing.feat.analytics"),
        t("pricing.feat.whatsapp"),
      ],
    },
    {
      id: "enterprise",
      name: t("pricing.ent.name"),
      tagline: t("pricing.ent.tagline"),
      price: t("pricing.ent.price"),
      amount: 49900,
      features: [
        `${t("pricing.feat.unlimited")} ${t("pricing.feat.leads")}`,
        `${t("pricing.feat.unlimited")} ${t("pricing.feat.funnels")}`,
        `${t("pricing.feat.unlimited")} ${t("pricing.feat.automation")}`,
        t("pricing.feat.support.dedicated"),
        t("pricing.feat.analytics"),
        t("pricing.feat.whatsapp"),
        t("pricing.feat.webhook"),
      ],
    },
  ];

  const handleCheckout = async (plan: Plan) => {
    setLoading(plan.id);
    try {
      const { data, error } = await supabase.functions.invoke("create-checkout", {
        body: { plan: plan.id, planName: plan.name, amount: plan.amount },
      });
      if (error) throw error;
      if (data?.url) {
        window.open(data.url, "_blank");
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Checkout error";
      toast.error(msg);
    } finally {
      setLoading(null);
    }
  };

  return (
    <section id="pricing" className="py-24 lg:py-32 relative">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 h-96 w-[600px] rounded-full bg-primary/10 blur-[120px]" />
      </div>
      <div className="container">
        <div className="text-center mb-14 max-w-2xl mx-auto">
          <div className="text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            {t("pricing.eyebrow")}
          </div>
          <h2 className="text-4xl lg:text-5xl font-bold mb-4">{t("pricing.title")}</h2>
          <p className="text-lg text-muted-foreground">{t("pricing.subtitle")}</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
          {plans.map((p) => (
            <div
              key={p.id}
              className={`relative flex flex-col p-8 rounded-2xl border transition-all ${
                p.popular
                  ? "border-primary shadow-elevate bg-gradient-to-b from-primary/5 to-card scale-[1.02]"
                  : "border-border bg-card shadow-card hover:border-primary/30"
              }`}
            >
              {p.popular && (
                <div className="absolute -top-3 start-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-gradient-primary px-4 py-1 text-xs font-bold text-primary-foreground shadow-glow">
                  <Sparkles className="h-3 w-3" />
                  {t("pricing.popular")}
                </div>
              )}
              <h3 className="text-2xl font-bold">{p.name}</h3>
              <p className="text-sm text-muted-foreground mt-1 mb-6">{p.tagline}</p>
              <div className="mb-6 flex items-baseline gap-1">
                <span className="text-5xl font-bold gradient-text">{p.price}</span>
                <span className="text-muted-foreground">{t("pricing.month")}</span>
              </div>
              <ul className="flex-grow space-y-3 mb-8">
                {p.features.map((f, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm">
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${p.popular ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"}`}>
                      <Check className="h-3 w-3" />
                    </span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button
                variant={p.popular ? "hero" : "glow"}
                size="lg"
                disabled={loading === p.id}
                onClick={() => handleCheckout(p)}
              >
                {loading === p.id ? "…" : t("pricing.choose")}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
