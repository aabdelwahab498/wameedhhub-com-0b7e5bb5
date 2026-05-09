import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface PricingMarket {
  id: string;
  code: string;
  name_en: string;
  name_ar: string;
  currency: string;
  currency_symbol: string;
  enabled: boolean;
  position: number;
}

export interface PricingPlan {
  id: string;
  code: string;
  name_en: string;
  name_ar: string;
  tagline_en: string | null;
  tagline_ar: string | null;
  description_en: string | null;
  description_ar: string | null;
  is_recommended: boolean;
  is_custom_pricing: boolean;
  active: boolean;
  position: number;
  cta_label_en: string | null;
  cta_label_ar: string | null;
  service_type: "website" | "web_app" | "mobile_app" | "dashboard_erp";
  paddle_product_id: string | null;
  paddle_price_id_monthly: string | null;
  paddle_price_id_yearly: string | null;
}

export interface PricingMarketPrice {
  id: string;
  plan_id: string;
  market_id: string;
  setup_amount_cents: number;
  monthly_amount_cents: number;
  yearly_discount_percent: number;
}

export interface PricingFeature {
  id: string;
  plan_id: string;
  label_en: string;
  label_ar: string;
  included: boolean;
  position: number;
}

export interface PricingData {
  loading: boolean;
  markets: PricingMarket[];
  plans: PricingPlan[];
  prices: PricingMarketPrice[];
  features: PricingFeature[];
  refresh: () => Promise<void>;
}

/**
 * Hook to load all pricing data (markets, plans, prices, features) from the DB.
 * Used by both the public Pricing section and the Admin pricing manager.
 *
 * @param adminMode - if true, returns ALL rows (incl. disabled/inactive) for admin editing.
 */
export function usePricingData(adminMode = false): PricingData {
  const [loading, setLoading] = useState(true);
  const [markets, setMarkets] = useState<PricingMarket[]>([]);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [prices, setPrices] = useState<PricingMarketPrice[]>([]);
  const [features, setFeatures] = useState<PricingFeature[]>([]);

  const load = async () => {
    setLoading(true);
    let mq = supabase.from("pricing_markets").select("*").order("position");
    let pq = supabase.from("pricing_plans").select("*").order("position");
    if (!adminMode) {
      mq = mq.eq("enabled", true);
      pq = pq.eq("active", true);
    }
    const [{ data: m }, { data: p }, { data: pr }, { data: f }] = await Promise.all([
      mq,
      pq,
      supabase.from("pricing_market_prices").select("*"),
      supabase.from("pricing_features").select("*").order("position"),
    ]);
    setMarkets((m ?? []) as PricingMarket[]);
    setPlans((p ?? []) as PricingPlan[]);
    setPrices((pr ?? []) as PricingMarketPrice[]);
    setFeatures((f ?? []) as PricingFeature[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminMode]);

  return { loading, markets, plans, prices, features, refresh: load };
}

export function findPrice(
  prices: PricingMarketPrice[],
  planId: string,
  marketId: string,
): PricingMarketPrice | undefined {
  return prices.find((p) => p.plan_id === planId && p.market_id === marketId);
}

export function planFeatures(features: PricingFeature[], planId: string): PricingFeature[] {
  return features.filter((f) => f.plan_id === planId).sort((a, b) => a.position - b.position);
}
