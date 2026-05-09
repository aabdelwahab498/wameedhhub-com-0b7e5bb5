// Server-side rate limiting for sign-in attempts.
// Modes:
//   action=check   → check if email/IP is currently locked out (no write)
//   action=record  → record an attempt (success or failure) and return updated lockout
//
// Limits (per email):
//   - 5 failed attempts in last 15 min  → block 15 min
//   - 10 failed attempts in last 60 min → block 60 min
// Per IP (anti-spray):
//   - 20 failed attempts in last 15 min → block 15 min
//
// A successful attempt clears nothing (history is kept for audit) but also
// does not count as a failure. The block is computed only from failures.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface Body {
  action: "check" | "record";
  email: string;
  success?: boolean;
}

const norm = (e: string) => e.trim().toLowerCase();

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return json(400, { error: "invalid_json" });
  }

  if (!body || (body.action !== "check" && body.action !== "record")) {
    return json(400, { error: "invalid_action" });
  }
  if (typeof body.email !== "string" || !body.email.includes("@") || body.email.length > 320) {
    return json(400, { error: "invalid_email" });
  }

  const email = norm(body.email);
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("cf-connecting-ip") ||
    "unknown";
  const ua = req.headers.get("user-agent")?.slice(0, 300) || null;

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey);

  // Record first (if asked) — so check after record returns the latest state
  if (body.action === "record") {
    const success = body.success === true;
    await admin.from("auth_login_attempts").insert({
      email_norm: email,
      ip,
      success,
      user_agent: ua,
    });
  }

  // Compute lockout from FAILED attempts only
  const since60 = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data: failures } = await admin
    .from("auth_login_attempts")
    .select("attempted_at, ip")
    .eq("email_norm", email)
    .eq("success", false)
    .gte("attempted_at", since60)
    .order("attempted_at", { ascending: false });

  const now = Date.now();
  const fails15 = (failures ?? []).filter(
    (r) => now - new Date(r.attempted_at).getTime() <= 15 * 60 * 1000,
  );
  const fails60 = failures ?? [];

  // Per-IP failures (anti credential-spray across many emails)
  const { data: ipFailures } = await admin
    .from("auth_login_attempts")
    .select("attempted_at")
    .eq("ip", ip)
    .eq("success", false)
    .gte("attempted_at", new Date(Date.now() - 15 * 60 * 1000).toISOString());
  const ipFails15 = (ipFailures ?? []).length;

  let blocked = false;
  let blockSeconds = 0;
  let reason: "email_15" | "email_60" | "ip_15" | null = null;

  // Email-based locks
  if (fails60.length >= 10) {
    const oldestRelevant = fails60[Math.min(fails60.length - 1, 9)];
    const unlockAt =
      new Date(oldestRelevant.attempted_at).getTime() + 60 * 60 * 1000;
    const remaining = Math.ceil((unlockAt - now) / 1000);
    if (remaining > 0) {
      blocked = true;
      blockSeconds = remaining;
      reason = "email_60";
    }
  } else if (fails15.length >= 5) {
    const oldestRelevant = fails15[Math.min(fails15.length - 1, 4)];
    const unlockAt =
      new Date(oldestRelevant.attempted_at).getTime() + 15 * 60 * 1000;
    const remaining = Math.ceil((unlockAt - now) / 1000);
    if (remaining > 0) {
      blocked = true;
      blockSeconds = remaining;
      reason = "email_15";
    }
  }

  // IP-based lock (only if not already harder-blocked)
  if (!blocked && ipFails15 >= 20) {
    blocked = true;
    blockSeconds = 15 * 60;
    reason = "ip_15";
  }

  return json(200, {
    blocked,
    blockSeconds,
    reason,
    failsLast15: fails15.length,
    failsLast60: fails60.length,
  });
});
