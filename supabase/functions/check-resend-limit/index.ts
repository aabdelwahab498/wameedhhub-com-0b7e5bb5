import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const DAILY_LIMIT = 5;
const WINDOW_MS = 24 * 60 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { email: raw } = await req.json().catch(() => ({}));
    const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";

    if (!email || !EMAIL_RE.test(email)) {
      return json({ error: "invalid_email" }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("cf-connecting-ip") ||
      null;
    const ua = req.headers.get("user-agent") || null;

    const sinceIso = new Date(Date.now() - WINDOW_MS).toISOString();

    // Read recent attempts (last 24h) for this email
    const { data: recent, error: readErr } = await admin
      .from("auth_resend_attempts")
      .select("id, created_at, ok, reason")
      .eq("email", email)
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(20);

    if (readErr) return json({ error: "db_read_failed" }, 500);

    const attempts = recent ?? [];
    const used = attempts.length;
    const remaining = Math.max(0, DAILY_LIMIT - used);

    if (used >= DAILY_LIMIT) {
      const oldestInWindow = attempts[attempts.length - 1];
      const nextAllowedAt = oldestInWindow
        ? new Date(new Date(oldestInWindow.created_at).getTime() + WINDOW_MS).toISOString()
        : new Date(Date.now() + WINDOW_MS).toISOString();

      // Log the blocked attempt as well for visibility
      await admin.from("auth_resend_attempts").insert({
        email,
        ok: false,
        reason: "daily_limit_blocked",
        ip,
        user_agent: ua,
      });

      return json(
        {
          allowed: false,
          reason: "daily_limit",
          used,
          remaining: 0,
          limit: DAILY_LIMIT,
          nextAllowedAt,
          recent: attempts.slice(0, 5),
        },
        200,
      );
    }

    // Record allowed attempt
    const { error: insErr } = await admin.from("auth_resend_attempts").insert({
      email,
      ok: true,
      reason: "allowed",
      ip,
      user_agent: ua,
    });
    if (insErr) return json({ error: "db_write_failed" }, 500);

    return json(
      {
        allowed: true,
        used: used + 1,
        remaining: remaining - 1,
        limit: DAILY_LIMIT,
        recent: [
          { id: "now", created_at: new Date().toISOString(), ok: true, reason: "allowed" },
          ...attempts.slice(0, 4),
        ],
      },
      200,
    );
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
