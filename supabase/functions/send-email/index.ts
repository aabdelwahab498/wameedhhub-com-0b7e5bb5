// Send transactional emails via Resend.
// SECURITY: Requires authenticated admin OR service-role caller.
// Public callers cannot invoke this function (prevents spam relay abuse).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const FROM_EMAIL = "FunnelForge <onboarding@resend.dev>";
const ALLOWED_TEMPLATES = new Set([
  "invoice_issued",
  "subscription_renewed",
  "subscription_expiring",
  "order_received",
  "admin_new_order",
  "admin_new_lead",
  "custom",
]);

interface SendBody {
  to: string | string[];
  template: string;
  data?: Record<string, any>;
  subject?: string;
  html?: string;
}

function isValidEmail(e: unknown): e is string {
  return typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254;
}

function renderTemplate(template: string, data: Record<string, any> = {}) {
  const brand = "FunnelForge";
  const accent = "#3B82F6";
  const wrap = (title: string, body: string) => `
<!DOCTYPE html>
<html><body style="margin:0;background:#f6f7fb;font-family:Arial,sans-serif;color:#1a1a2e;">
  <div style="max-width:560px;margin:32px auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e7eaf3;">
    <div style="padding:22px 28px;border-bottom:1px solid #eef0f7;">
      <div style="font-weight:700;font-size:18px;color:${accent};">${brand}</div>
    </div>
    <div style="padding:28px;">
      <h1 style="font-size:20px;margin:0 0 14px;">${title}</h1>
      ${body}
    </div>
    <div style="padding:18px 28px;background:#fafbff;font-size:12px;color:#888;border-top:1px solid #eef0f7;">
      © ${new Date().getFullYear()} ${brand}. All rights reserved.
    </div>
  </div>
</body></html>`;

  const btn = (label: string, url: string) =>
    `<a href="${url}" style="display:inline-block;background:${accent};color:#fff;padding:11px 22px;border-radius:8px;text-decoration:none;font-weight:600;">${label}</a>`;

  switch (template) {
    case "invoice_issued":
      return {
        subject: `Invoice ${data.invoice_number} from ${brand}`,
        html: wrap(
          "Your invoice is ready",
          `<p>Hi ${data.client_name ?? ""},</p>
          <p>Your invoice <strong>${data.invoice_number}</strong> for <strong>${data.amount}</strong> has been issued.</p>
          ${data.download_url ? `<p style="margin:20px 0;">${btn("Download invoice", data.download_url)}</p>` : ""}
          <p style="color:#666;font-size:13px;">Plan: ${data.plan_name ?? "—"}</p>`,
        ),
      };
    case "subscription_renewed":
      return {
        subject: `Subscription renewed — ${brand}`,
        html: wrap("Subscription renewed", `<p>Your subscription has been renewed successfully.</p>`),
      };
    case "subscription_expiring":
      return {
        subject: `Your subscription is expiring soon — ${brand}`,
        html: wrap("Subscription expiring", `<p>Your subscription expires soon. Renew to keep access.</p>`),
      };
    case "order_received":
      return {
        subject: `We received your order — ${brand}`,
        html: wrap("Thank you for your order", `<p>We received your order and will be in touch shortly.</p>`),
      };
    case "admin_new_order":
      return {
        subject: `New order received`,
        html: wrap("New order", `<pre style="white-space:pre-wrap">${JSON.stringify(data, null, 2)}</pre>`),
      };
    case "admin_new_lead":
      return {
        subject: `New lead received`,
        html: wrap("New lead", `<pre style="white-space:pre-wrap">${JSON.stringify(data, null, 2)}</pre>`),
      };
    default:
      return { subject: `Notification from ${brand}`, html: wrap("Notification", "") };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    // === AUTH GATE ===
    // Allow only: (1) admin user, OR (2) service-role caller (other edge functions).
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");

    let allowed = false;
    let isCustomAllowed = false; // only admin can use template="custom"

    if (token && token === SERVICE_KEY) {
      allowed = true;
      isCustomAllowed = true;
    } else if (token) {
      const userClient = createClient(SUPABASE_URL, ANON, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: u } = await userClient.auth.getUser();
      if (u?.user) {
        const admin = createClient(SUPABASE_URL, SERVICE_KEY);
        const { data: roles } = await admin
          .from("user_roles").select("role").eq("user_id", u.user.id);
        if ((roles ?? []).some((r: any) => r.role === "admin")) {
          allowed = true;
          isCustomAllowed = true;
        }
      }
    }

    if (!allowed) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      return new Response(
        JSON.stringify({ error: "RESEND_API_KEY not configured." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const body = (await req.json()) as SendBody;
    if (!body.to || !body.template) {
      return new Response(JSON.stringify({ error: "to and template required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!ALLOWED_TEMPLATES.has(body.template)) {
      return new Response(JSON.stringify({ error: "Invalid template" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (body.template === "custom" && !isCustomAllowed) {
      return new Response(JSON.stringify({ error: "Custom template not allowed" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const recipients = Array.isArray(body.to) ? body.to : [body.to];
    if (recipients.length === 0 || recipients.length > 50 || !recipients.every(isValidEmail)) {
      return new Response(JSON.stringify({ error: "Invalid recipient list" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const rendered =
      body.template === "custom"
        ? {
            subject: String(body.subject ?? "Notification").slice(0, 200),
            html: String(body.html ?? "").slice(0, 100_000),
          }
        : renderTemplate(body.template, body.data ?? {});

    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: recipients,
        subject: rendered.subject,
        html: rendered.html,
      }),
    });

    const json = await resp.json();
    if (!resp.ok) {
      return new Response(
        JSON.stringify({ error: json.message ?? "Email send failed", details: json }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    return new Response(JSON.stringify({ success: true, id: json.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(
      JSON.stringify({ error: String(e instanceof Error ? e.message : e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
