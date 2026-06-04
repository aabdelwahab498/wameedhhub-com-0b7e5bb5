import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { injectIntegration, trackEvent } from "./injector";
import type { TrackingIntegration } from "./types";

const CACHE_KEY = "wameedh.tracking.cache.v1";
const CACHE_TTL_MS = 5 * 60 * 1000;

interface CacheShape {
  ts: number;
  items: TrackingIntegration[];
}

function readCache(): TrackingIntegration[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheShape;
    if (Date.now() - parsed.ts > CACHE_TTL_MS) return null;
    return parsed.items;
  } catch {
    return null;
  }
}

function writeCache(items: TrackingIntegration[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), items } satisfies CacheShape));
  } catch {
    /* ignore quota errors */
  }
}

export function TrackingProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  // Initial load + fetch
  useEffect(() => {
    const cached = readCache();
    if (cached) cached.forEach(injectIntegration);

    (async () => {
      const { data, error } = await supabase
        .from("tracking_integrations_public" as any)
        .select("id, type, name, config, placement, position")
        .order("position", { ascending: true });
      if (error) {
        console.warn("[tracking] fetch failed", error.message);
        return;
      }
      const items = (data ?? []) as unknown as TrackingIntegration[];
      writeCache(items);
      items.forEach(injectIntegration);
    })();
  }, []);

  // Fire PageView on every route change (after initial load)
  useEffect(() => {
    trackEvent("PageView", { page_path: location.pathname + location.search });
  }, [location.pathname, location.search]);

  return <>{children}</>;
}
