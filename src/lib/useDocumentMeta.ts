import { useEffect } from "react";

interface DocumentMetaOptions {
  title?: string;
  description?: string;
  /** Relative path like "/courses" — combined with the project origin. */
  path?: string;
  ogType?: "website" | "article";
  /** Optional JSON-LD structured data injected into <head>. */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const ORIGIN = "https://wameedhhub.com";

function upsertMeta(attr: "name" | "property", key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", value);
}

function upsertLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Sets per-route <title>, meta description, canonical and OpenGraph URL.
 * Lightweight alternative to react-helmet — runs after hydration only.
 */
export function useDocumentMeta({ title, description, path, ogType = "website", jsonLd }: DocumentMetaOptions) {
  useEffect(() => {
    if (title) {
      document.title = title;
      upsertMeta("property", "og:title", title);
      upsertMeta("name", "twitter:title", title);
    }
    if (description) {
      upsertMeta("name", "description", description);
      upsertMeta("property", "og:description", description);
      upsertMeta("name", "twitter:description", description);
    }
    if (path) {
      const url = `${ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
      upsertLink("canonical", url);
      upsertMeta("property", "og:url", url);
    }
    upsertMeta("property", "og:type", ogType);

    let script: HTMLScriptElement | null = null;
    if (jsonLd) {
      script = document.createElement("script");
      script.type = "application/ld+json";
      script.dataset.routeJsonld = "true";
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
    return () => {
      if (script && script.parentNode) script.parentNode.removeChild(script);
    };
  }, [title, description, path, ogType, JSON.stringify(jsonLd ?? null)]);
}
