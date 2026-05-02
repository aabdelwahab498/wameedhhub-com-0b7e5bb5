export type TrackingIntegrationType =
  | "facebook_pixel"
  | "google_analytics"
  | "google_tag_manager"
  | "tiktok_pixel"
  | "snapchat_pixel"
  | "linkedin_insight"
  | "custom_script";

export type TrackingPlacement = "head" | "body_end";

export interface TrackingIntegration {
  id: string;
  type: TrackingIntegrationType;
  name: string;
  config: Record<string, unknown>;
  is_enabled: boolean;
  placement: TrackingPlacement;
  position: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const INTEGRATION_LABELS: Record<TrackingIntegrationType, string> = {
  facebook_pixel: "Facebook Pixel",
  google_analytics: "Google Analytics (GA4)",
  google_tag_manager: "Google Tag Manager",
  tiktok_pixel: "TikTok Pixel",
  snapchat_pixel: "Snapchat Pixel",
  linkedin_insight: "LinkedIn Insight Tag",
  custom_script: "Custom Script",
};

// Validation patterns for IDs
export const ID_PATTERNS: Partial<Record<TrackingIntegrationType, RegExp>> = {
  facebook_pixel: /^\d{8,20}$/,
  google_analytics: /^G-[A-Z0-9]{4,20}$/i,
  google_tag_manager: /^GTM-[A-Z0-9]{4,15}$/i,
  tiktok_pixel: /^[A-Z0-9]{15,30}$/i,
  snapchat_pixel: /^[a-f0-9-]{20,50}$/i,
  linkedin_insight: /^\d{4,15}$/,
};

export function validateConfig(
  type: TrackingIntegrationType,
  config: Record<string, unknown>,
): string | null {
  if (type === "custom_script") {
    const html = String(config.html ?? "").trim();
    if (!html) return "Script content is required";
    if (html.length > 20000) return "Script too long (max 20,000 chars)";
    return null;
  }
  const id = String(config.id ?? "").trim();
  if (!id) return "ID is required";
  const pattern = ID_PATTERNS[type];
  if (pattern && !pattern.test(id)) return "Invalid ID format";
  return null;
}
