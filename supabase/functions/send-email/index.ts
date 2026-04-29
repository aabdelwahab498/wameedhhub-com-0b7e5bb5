import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const FROM_EMAIL = "FunnelForge <onboarding@resend.dev>";

interface SendBody {
  to: string | string[];
  template:
    | "invoice_issued"
    | "subscription_renewed"
    | "subscription_expiring"
    | "order_received"
    | "admin_new_order"
    | "admin_new_lead"
    | "custom";
  data?: Record<string, any>;
  subject?: string;
  html?: string;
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
        html: wrap(
          "Your subscription has been renewed",
          `<p>Hi ${data.client_name ?? ""},</p>
          <p>Your <strong>${data.plan_name}</strong> subscription has been renewed successfully.</p>
          <p>Next renewal: <strong>${data.next_renewal ?? "—"}</strong></p>`,
        ),
      };
    case "subscription_expiring":
      return {
        subject: `Your subscription expires soon — ${brand}`,
        html: wrap(
          "Your subscription expires soon",
          `<p>Hi ${data.client_name ?? ""},</p>
          <p>Your <strong>${data.plan_name}</strong> subscription will expire on <strong>${data.expires_at}</strong>.</p>
          <p>Renew now to keep your service active.</p>`,
        ),
      };
    case "order_received":
      return {
        subject: `We received your order — ${brand}`,
        html: wrap(
          "Order received",
          `<p>Hi ${data.client_name ?? ""},</p>
          <p>Thanks for subscribing to <strong>${data.plan_name}</strong>. We've received your order and our team will activate it after payment confirmation.</p>`,
        ),
      };
    case "admin_new_order":
      return {
        subject: `🔔 New order: ${data.plan_name ?? "subscription"}`,
        html: wrap(
          "New subscription order",
          `<p><strong>${data.client_name ?? data.client_email}</strong> just placed an order.</p>
          <p>Plan: <strong>${data.plan_name}</strong> (${data.billing})<br/>
          Total: <strong>${data.amount}</strong></p>`,
        ),
      };
    case "admin_new_lead": {
      const servicesHtml: string = Array.isArray(data.services) && data.services.length
        ? `<ul style="padding-left:18px;margin:8px 0 14px;">${data.services
            .map(
              (s: any) =>
                `<li style="margin-bottom:4px;"><strong>${s.name ?? "—"}</strong> — ${s.tier ?? "—"} <span style="color:#3B82F6;font-weight:600;">(${s.price ?? "—"})</span></li>`,
            )
            .join("")}</ul>`
        : "";
      return {
        subject: `🔔 New service request from ${data.client_name ?? data.client_email}`,
        html: wrap(
          "New service request",
          `<p><strong>${data.client_name ?? data.client_email}</strong> just submitted a service request.</p>
          <p style="margin:6px 0 4px;"><strong>Email:</strong> ${data.client_email ?? "—"}<br/>
          <strong>Phone:</strong> ${data.client_phone ?? "—"}<br/>
          <strong>WhatsApp:</strong> ${data.whatsapp ?? "—"}<br/>
          <strong>Market:</strong> ${data.market ?? "—"}</p>
          ${servicesHtml}
          <p><strong>Estimated total:</strong> <span style="color:#3B82F6;font-weight:700;">${data.estimated_total ?? "—"}</span><br/>
          <strong>Deposit:</strong> ${data.deposit ?? "—"}</p>
          ${data.lead_id ? `<p style="margin-top:18px;">${btn("Open lead in admin", `${data.app_url ?? ""}/admin/leads/${data.lead_id}`)}</p>` : ""}`,
        ),
      };
    }
    default:
      return { subject: data.subject ?? "Notification", html: data.html ?? "" };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!RESEND_API_KEY) {
      return new Response(
        JSON.stringify({
          error:
            "RESEND_API_KEY not configured. Add it in project secrets to enable emails.",
        }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const body = (await req.json()) as SendBody;
    if (!body.to || !body.template) {
      return new Response(
        JSON.stringify({ error: "to and template required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const rendered =
      body.template === "custom"
        ? { subject: body.subject ?? "Notification", html: body.html ?? "" }
        : renderTemplate(body.template, body.data ?? {});

    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: Array.isArray(body.to) ? body.to : [body.to],
        subject: rendered.subject,
        html: rendered.html,
      }),
    });

    const json = await resp.json();
    if (!resp.ok) {
      return new Response(
        JSON.stringify({ error: json.message ?? "Email send failed", details: json }),
        {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    return new Response(JSON.stringify({ success: true, id: json.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(
      JSON.stringify({ error: String(e instanceof Error ? e.message : e) }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
