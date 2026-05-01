import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type InclusionType = "included" | "optional" | "locked";

export interface Bundle {
  id: string;
  code: string;
  name_en: string;
  name_ar: string;
  tagline_en: string | null;
  tagline_ar: string | null;
  description_en: string | null;
  description_ar: string | null;
  badge_en: string | null;
  badge_ar: string | null;
  tier_rank: number;
  is_recommended: boolean;
  active: boolean;
  position: number;
}

export interface BundleService {
  id: string;
  code: string;
  name_en: string;
  name_ar: string;
  description_en: string | null;
  description_ar: string | null;
  icon: string | null;
  base_price_cents: number;
  active: boolean;
  position: number;
}

export interface BundleServiceLink {
  id: string;
  bundle_id: string;
  service_id: string;
  inclusion_type: InclusionType;
  discount_percent: number;
  notes_en: string | null;
  notes_ar: string | null;
  position: number;
}

export interface BundleMarketPrice {
  id: string;
  bundle_id: string;
  market_id: string;
  min_price_cents: number;
  max_price_cents: number;
  monthly_price_cents: number;
}

export interface BundlesData {
  loading: boolean;
  bundles: Bundle[];
  services: BundleService[];
  links: BundleServiceLink[];
  prices: BundleMarketPrice[];
  refresh: () => Promise<void>;
}

export function useBundlesData(adminMode = false): BundlesData {
  const [loading, setLoading] = useState(true);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [services, setServices] = useState<BundleService[]>([]);
  const [links, setLinks] = useState<BundleServiceLink[]>([]);
  const [prices, setPrices] = useState<BundleMarketPrice[]>([]);

  const load = async () => {
    setLoading(true);
    let bq = supabase.from("bundles").select("*").order("position");
    let sq = supabase.from("bundle_services").select("*").order("position");
    if (!adminMode) {
      bq = bq.eq("active", true);
      sq = sq.eq("active", true);
    }
    const [{ data: b }, { data: s }, { data: l }, { data: p }] = await Promise.all([
      bq,
      sq,
      supabase.from("bundle_service_links").select("*").order("position"),
      supabase.from("bundle_market_prices").select("*"),
    ]);
    setBundles((b ?? []) as Bundle[]);
    setServices((s ?? []) as BundleService[]);
    setLinks((l ?? []) as BundleServiceLink[]);
    setPrices((p ?? []) as BundleMarketPrice[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminMode]);

  return { loading, bundles, services, links, prices, refresh: load };
}

export function getLink(
  links: BundleServiceLink[],
  bundleId: string,
  serviceId: string,
): BundleServiceLink | undefined {
  return links.find((l) => l.bundle_id === bundleId && l.service_id === serviceId);
}

export function getBundlePrice(
  prices: BundleMarketPrice[],
  bundleId: string,
  marketId: string,
): BundleMarketPrice | undefined {
  return prices.find((p) => p.bundle_id === bundleId && p.market_id === marketId);
}
