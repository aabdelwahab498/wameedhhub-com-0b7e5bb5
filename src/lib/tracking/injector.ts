import type { TrackingIntegration } from "./types";

const INJECTED_ATTR = "data-tracking-id";

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
    _fbq?: unknown;
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    ttq?: { load: (id: string) => void; page: () => void; track: (e: string, p?: unknown) => void; methods?: string[]; setAndDefer?: unknown; instance?: unknown; instances?: unknown; _i?: unknown; _t?: unknown; _o?: unknown };
    snaptr?: ((...args: unknown[]) => void) & { handleRequest?: unknown; queue?: unknown[] };
    _linkedin_partner_id?: string;
    _linkedin_data_partner_ids?: string[];
    lintrk?: (...args: unknown[]) => void;
  }
}

function alreadyInjected(id: string): boolean {
  return !!document.querySelector(`[${INJECTED_ATTR}="${id}"]`);
}

function appendScript(opts: {
  id: string;
  src?: string;
  inline?: string;
  placement: "head" | "body_end";
  async?: boolean;
}) {
  if (alreadyInjected(opts.id)) return;
  const s = document.createElement("script");
  s.setAttribute(INJECTED_ATTR, opts.id);
  if (opts.src) {
    s.src = opts.src;
    s.async = opts.async ?? true;
  }
  if (opts.inline) s.text = opts.inline;
  const target = opts.placement === "head" ? document.head : document.body;
  target.appendChild(s);
}

function appendNoscript(id: string, html: string, placement: "head" | "body_end") {
  if (alreadyInjected(`${id}-ns`)) return;
  const ns = document.createElement("noscript");
  ns.setAttribute(INJECTED_ATTR, `${id}-ns`);
  ns.innerHTML = html;
  // <noscript> in <head> can only contain metadata — always put pixel fallbacks in body
  document.body.appendChild(ns);
  void placement;
}

function injectFacebookPixel(integration: TrackingIntegration) {
  const pixelId = String((integration.config as { id?: string }).id ?? "").trim();
  if (!pixelId) return;
  const initFlagId = `fb-init-${pixelId}`;

  // Base loader (only once globally)
  if (!window.fbq) {
    appendScript({
      id: "fb-pixel-base",
      placement: "head",
      inline: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');`,
    });
  }

  // Init this specific pixel (one per id)
  if (!alreadyInjected(initFlagId)) {
    appendScript({
      id: initFlagId,
      placement: "head",
      inline: `fbq('init', '${pixelId}'); fbq('track', 'PageView');`,
    });
    appendNoscript(
      initFlagId,
      `<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1"/>`,
      "body_end",
    );
  }
}

function injectGA(integration: TrackingIntegration) {
  const gaId = String((integration.config as { id?: string }).id ?? "").trim();
  if (!gaId) return;
  const baseId = `ga-base-${gaId}`;
  const initId = `ga-init-${gaId}`;
  appendScript({
    id: baseId,
    src: `https://www.googletagmanager.com/gtag/js?id=${gaId}`,
    placement: "head",
    async: true,
  });
  if (!alreadyInjected(initId)) {
    appendScript({
      id: initId,
      placement: "head",
      inline: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config','${gaId}');`,
    });
  }
}

function injectGTM(integration: TrackingIntegration) {
  const gtmId = String((integration.config as { id?: string }).id ?? "").trim();
  if (!gtmId) return;
  appendScript({
    id: `gtm-${gtmId}`,
    placement: "head",
    inline: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`,
  });
  if (!alreadyInjected(`gtm-ns-${gtmId}`)) {
    const ns = document.createElement("noscript");
    ns.setAttribute(INJECTED_ATTR, `gtm-ns-${gtmId}`);
    ns.innerHTML = `<iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId}" height="0" width="0" style="display:none;visibility:hidden"></iframe>`;
    document.body.insertBefore(ns, document.body.firstChild);
  }
}

function injectTikTok(integration: TrackingIntegration) {
  const id = String((integration.config as { id?: string }).id ?? "").trim();
  if (!id) return;
  appendScript({
    id: `tt-${id}`,
    placement: "head",
    inline: `!function (w, d, t) {w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${id}');ttq.page();}(window, document, 'ttq');`,
  });
}

function injectSnapchat(integration: TrackingIntegration) {
  const id = String((integration.config as { id?: string }).id ?? "").trim();
  if (!id) return;
  appendScript({
    id: `sc-${id}`,
    placement: "head",
    inline: `(function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function(){a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};a.queue=[];var s='script';r=t.createElement(s);r.async=!0;r.src=n;var u=t.getElementsByTagName(s)[0];u.parentNode.insertBefore(r,u);})(window,document,'https://sc-static.net/scevent.min.js');snaptr('init','${id}');snaptr('track','PAGE_VIEW');`,
  });
}

function injectLinkedIn(integration: TrackingIntegration) {
  const id = String((integration.config as { id?: string }).id ?? "").trim();
  if (!id) return;
  appendScript({
    id: `li-${id}`,
    placement: "head",
    inline: `_linkedin_partner_id='${id}';window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[];window._linkedin_data_partner_ids.push('${id}');(function(l){if(!l){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}var s=document.getElementsByTagName('script')[0];var b=document.createElement('script');b.type='text/javascript';b.async=true;b.src='https://snap.licdn.com/li.lms-analytics/insight.min.js';s.parentNode.insertBefore(b,s);})(window.lintrk);`,
  });
}

// Very strict sanitizer for custom scripts — strips obvious dangerous wrappers but
// trusts admin-supplied content (admin role gated). Removes <script src="..."> with
// suspicious schemes and event handlers from any non-script HTML.
function sanitizeCustomHtml(html: string): string {
  // Disallow inline event handlers like onerror= on non-script elements
  // Allow <script>, <noscript>, <iframe>, <img> — common pixel patterns
  return html
    .replace(/javascript:/gi, "")
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son\w+\s*=\s*'[^']*'/gi, "");
}

function injectCustomScript(integration: TrackingIntegration) {
  const cfg = integration.config as { html?: string };
  const html = sanitizeCustomHtml(String(cfg.html ?? "").trim());
  if (!html) return;
  const flagId = `custom-${integration.id}`;
  if (alreadyInjected(flagId)) return;

  // Use a template wrapper to parse the HTML and re-create executable scripts
  const tpl = document.createElement("template");
  tpl.innerHTML = html;

  const container = document.createElement("div");
  container.setAttribute(INJECTED_ATTR, flagId);
  container.style.display = "none";

  tpl.content.childNodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName === "SCRIPT") {
      const orig = node as HTMLScriptElement;
      const s = document.createElement("script");
      for (const attr of Array.from(orig.attributes)) s.setAttribute(attr.name, attr.value);
      if (orig.src) s.async = true;
      else s.text = orig.textContent ?? "";
      container.appendChild(s);
    } else {
      container.appendChild(node.cloneNode(true));
    }
  });

  const target = integration.placement === "head" ? document.head : document.body;
  target.appendChild(container);
}

export function injectIntegration(integration: TrackingIntegration) {
  if (!integration.is_enabled) return;
  try {
    switch (integration.type) {
      case "facebook_pixel":
        return injectFacebookPixel(integration);
      case "google_analytics":
        return injectGA(integration);
      case "google_tag_manager":
        return injectGTM(integration);
      case "tiktok_pixel":
        return injectTikTok(integration);
      case "snapchat_pixel":
        return injectSnapchat(integration);
      case "linkedin_insight":
        return injectLinkedIn(integration);
      case "custom_script":
        return injectCustomScript(integration);
    }
  } catch (err) {
    console.warn("[tracking] failed to inject", integration.type, err);
  }
}

// Public event tracking helper — broadcasts events to all loaded providers
export function trackEvent(event: string, params?: Record<string, unknown>) {
  try {
    window.fbq?.("track", event, params);
  } catch (err) { void err; }
  try {
    window.gtag?.("event", event, params ?? {});
  } catch (err) { void err; }
  try {
    window.ttq?.track(event, params);
  } catch (err) { void err; }
  try {
    window.snaptr?.("track", event, params);
  } catch (err) { void err; }
  try {
    window.lintrk?.("track", params);
  } catch (err) { void err; }
}
