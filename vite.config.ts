import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// Unique build id baked at build time. Used by the runtime version-checker
// to detect when a new deploy is live and trigger a hard reload, so users
// never end up with a stale index referencing missing chunks.
const BUILD_ID = Date.now().toString(36);

// Inject the build id into index.html and emit a /version.json file the
// client can poll cheaply to detect new deploys. We intentionally DO NOT
// inject `no-cache` meta tags — hashed asset filenames already invalidate
// caches per-deploy, and disabling caching forces every visitor to redownload
// ~1.5MB of JS on every visit (major perf regression).
const cacheBustingPlugin = (): Plugin => ({
  name: "wameedh-cache-busting",
  transformIndexHtml(html) {
    const tags = [
      `<meta name="build-id" content="${BUILD_ID}" />`,
    ].join("\n    ");
    return html.replace("</head>", `    ${tags}\n  </head>`);
  },
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "version.json",
      source: JSON.stringify({ buildId: BUILD_ID, builtAt: new Date().toISOString() }),
    });
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    cacheBustingPlugin(),
  ].filter(Boolean),
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
  build: {
    // Hashed filenames so each deploy invalidates browser caches automatically.
    rollupOptions: {
      output: {
        entryFileNames: "assets/[name]-[hash].js",
        chunkFileNames: "assets/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash].[ext]",
      },
    },
  },
}));
