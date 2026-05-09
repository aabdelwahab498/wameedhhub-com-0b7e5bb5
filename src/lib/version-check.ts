// Polls /version.json after each deploy to detect when the running tab is
// stale, then triggers a one-time hard reload so the user picks up the new
// hashed bundle instead of failing on a missing chunk.

declare const __BUILD_ID__: string;

const VERSION_URL = "/version.json";
const POLL_INTERVAL_MS = 5 * 60 * 1000; // every 5 minutes
const RELOAD_KEY = "__version_reload_at__";

let currentBuildId: string | null = null;
try {
  currentBuildId = typeof __BUILD_ID__ !== "undefined" ? __BUILD_ID__ : null;
} catch {
  currentBuildId = null;
}
if (!currentBuildId) {
  currentBuildId = document
    .querySelector('meta[name="build-id"]')
    ?.getAttribute("content") ?? null;
}

const reloadOnce = () => {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || "0");
    if (Date.now() - last < 30_000) return;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
  window.location.reload();
};

const checkVersion = async () => {
  if (!currentBuildId) return;
  try {
    const res = await fetch(`${VERSION_URL}?t=${Date.now()}`, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
    });
    if (!res.ok) return;
    const data = (await res.json()) as { buildId?: string };
    if (data?.buildId && data.buildId !== currentBuildId) {
      reloadOnce();
    }
  } catch {
    // network errors: ignore
  }
};

export const startVersionCheck = () => {
  if (typeof window === "undefined") return;
  // Check on focus (cheapest UX trigger) and on a slow interval.
  window.addEventListener("focus", checkVersion);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkVersion();
  });
  setInterval(checkVersion, POLL_INTERVAL_MS);
};
