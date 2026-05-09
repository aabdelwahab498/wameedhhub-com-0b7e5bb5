import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { startVersionCheck } from "./lib/version-check";

// Auto-recover from stale chunk errors after a new deploy.
// When the browser caches an old index referencing a hashed chunk that no
// longer exists, dynamic import() throws "Failed to fetch dynamically
// imported module". Force a one-time hard reload to fetch the latest assets.
const RELOAD_KEY = "__chunk_reload_attempt__";
const isChunkLoadError = (msg: unknown) =>
  typeof msg === "string" &&
  (msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("error loading dynamically imported module"));

const tryReload = () => {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || "0");
    if (Date.now() - last > 10_000) {
      sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
};

window.addEventListener("error", (e) => {
  if (isChunkLoadError(e?.message)) tryReload();
});
window.addEventListener("unhandledrejection", (e) => {
  const reason = (e?.reason && (e.reason.message || String(e.reason))) || "";
  if (isChunkLoadError(reason)) tryReload();
});

startVersionCheck();
createRoot(document.getElementById("root")!).render(<App />);
