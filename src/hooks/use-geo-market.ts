import { useEffect, useState } from "react";

export type MarketCode = "egypt" | "gcc" | "international";

const GCC_COUNTRIES = ["SA", "AE", "KW", "QA", "BH", "OM", "JO", "LB"];
const STORAGE_KEY = "wamdah_market";
const CONFIRMED_KEY = "wamdah_market_confirmed";

const COUNTRY_LABEL: Record<string, { ar: string; en: string; flag: string }> = {
  EG: { ar: "مصر", en: "Egypt", flag: "🇪🇬" },
  SA: { ar: "السعودية", en: "Saudi Arabia", flag: "🇸🇦" },
  AE: { ar: "الإمارات", en: "UAE", flag: "🇦🇪" },
  KW: { ar: "الكويت", en: "Kuwait", flag: "🇰🇼" },
  QA: { ar: "قطر", en: "Qatar", flag: "🇶🇦" },
  BH: { ar: "البحرين", en: "Bahrain", flag: "🇧🇭" },
  OM: { ar: "عُمان", en: "Oman", flag: "🇴🇲" },
  JO: { ar: "الأردن", en: "Jordan", flag: "🇯🇴" },
  LB: { ar: "لبنان", en: "Lebanon", flag: "🇱🇧" },
};

export function countryToMarket(countryCode: string | null | undefined): MarketCode {
  if (!countryCode) return "international";
  const cc = countryCode.toUpperCase();
  if (cc === "EG") return "egypt";
  if (GCC_COUNTRIES.includes(cc)) return "gcc";
  return "international";
}

function localeToCountry(): string | null {
  try {
    const lang = navigator.language || (navigator as any).userLanguage || "";
    const match = lang.match(/[-_]([A-Z]{2})/i);
    if (match) return match[1].toUpperCase();
    if (lang.toLowerCase().startsWith("ar")) return "EG";
    return null;
  } catch {
    return null;
  }
}

export function getStoredMarket(): MarketCode | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (v === "egypt" || v === "gcc" || v === "international") return v;
  } catch {}
  return null;
}

export function setStoredMarket(m: MarketCode) {
  try {
    localStorage.setItem(STORAGE_KEY, m);
    document.cookie = `${STORAGE_KEY}=${m}; path=/; max-age=${60 * 60 * 24 * 365}`;
  } catch {}
}

export function isMarketConfirmed(): boolean {
  try {
    return localStorage.getItem(CONFIRMED_KEY) === "1";
  } catch {
    return false;
  }
}

export function confirmMarket() {
  try {
    localStorage.setItem(CONFIRMED_KEY, "1");
  } catch {}
}

export function getCountryLabel(cc: string | null, lang: "ar" | "en") {
  if (!cc) return { name: lang === "ar" ? "عالمي" : "International", flag: "🌍" };
  const entry = COUNTRY_LABEL[cc.toUpperCase()];
  if (entry) return { name: lang === "ar" ? entry.ar : entry.en, flag: entry.flag };
  return { name: cc.toUpperCase(), flag: "🌍" };
}

interface GeoResult {
  loading: boolean;
  country: string | null;
  market: MarketCode;
  source: "stored" | "ip" | "locale" | "default" | null;
}

/**
 * Detect user country via IP, falling back to browser locale.
 * Returns the detected market and country code.
 */
export function useGeoMarket(): GeoResult {
  const [state, setState] = useState<GeoResult>({
    loading: true,
    country: null,
    market: getStoredMarket() ?? "international",
    source: getStoredMarket() ? "stored" : null,
  });

  useEffect(() => {
    let cancelled = false;

    const stored = getStoredMarket();
    if (stored) {
      setState({ loading: false, country: null, market: stored, source: "stored" });
      return;
    }

    const finishWithLocale = () => {
      const cc = localeToCountry();
      const market = countryToMarket(cc);
      if (!cancelled) {
        setState({ loading: false, country: cc, market, source: cc ? "locale" : "default" });
      }
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    fetch("https://ipapi.co/json/", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: any) => {
        clearTimeout(timeout);
        const cc: string | null = data?.country_code ?? data?.country ?? null;
        if (!cc) return finishWithLocale();
        const market = countryToMarket(cc);
        if (!cancelled) {
          setState({ loading: false, country: cc.toUpperCase(), market, source: "ip" });
        }
      })
      .catch(() => {
        clearTimeout(timeout);
        finishWithLocale();
      });

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);

  return state;
}
