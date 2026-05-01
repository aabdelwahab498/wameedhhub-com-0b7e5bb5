/**
 * 🌍 Regional pricing logic — single source of truth for both the public
 * landing page (BundlesSection) and the admin dashboard (Admin Bundles).
 *
 * Egypt's stored DB row is treated as the canonical reference.
 *   base_price = EG_price / 0.5
 *   final_price (region) = base_price × multiplier
 *
 * Region multipliers:
 *   Egypt  (eg)   → 0.5×
 *   Gulf   (gcc)  → 1.5×
 *   Global (intl) → 2.0×
 *
 * Currency: Egypt displays in EGP, GCC + International display in USD.
 * Conversion uses a fixed reference rate so all surfaces match.
 */

export const REGION_MULTIPLIER: Record<string, number> = {
  eg: 0.5,
  gcc: 1.5,
  intl: 2,
};

export const EG_BASE_MULTIPLIER = 0.5;
export const EGP_PER_USD = 50;

export interface RegionPriceInput {
  min_price_cents: number;
  max_price_cents: number;
  monthly_price_cents: number;
}

export interface MarketLite {
  id: string;
  code: string;
  currency: string;
}

/**
 * Convert an EG-anchored price row into the active market's adjusted price.
 * Returns null if Egypt baseline price is missing.
 */
export function deriveRegionPrice(
  egPrice: RegionPriceInput | null | undefined,
  market: MarketLite | null | undefined,
): RegionPriceInput | null {
  if (!egPrice || !market) return null;
  const mult = REGION_MULTIPLIER[market.code] ?? 1;
  const inEgp = (egpCents: number) =>
    Math.round((egpCents / EG_BASE_MULTIPLIER) * mult);
  const inMarketCurrency = (egpCents: number) => {
    const adjustedEgp = inEgp(egpCents);
    if (market.currency === "EGP") return adjustedEgp;
    return Math.round(adjustedEgp / EGP_PER_USD);
  };
  return {
    min_price_cents: inMarketCurrency(egPrice.min_price_cents),
    max_price_cents: inMarketCurrency(egPrice.max_price_cents),
    monthly_price_cents: inMarketCurrency(egPrice.monthly_price_cents),
  };
}

/** Format cents → display string with currency placement that matches the locale. */
export function formatRegionPrice(
  cents: number,
  market: MarketLite | null | undefined,
  isAr: boolean,
  symbolMap?: Record<string, string>,
): string {
  if (!market) return String(Math.round(cents / 100));
  const symbol = symbolMap?.[market.code] ?? market.currency;
  const v = Math.round(cents / 100).toLocaleString();
  return isAr ? `${v} ${symbol}` : `${symbol} ${v}`;
}

export const REGION_LABELS: Record<
  string,
  { ar: string; en: string; flag: string }
> = {
  eg: { ar: "مصر", en: "Egypt", flag: "🇪🇬" },
  gcc: { ar: "الخليج", en: "Gulf", flag: "🌙" },
  intl: { ar: "دولي", en: "Global", flag: "🌍" },
};
