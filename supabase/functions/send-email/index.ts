// Queue-backed app email sender.
// SECURITY: Requires authenticated admin OR service-role caller.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SITE_NAME = "Wameedh Hub";
const SENDER_DOMAIN = "notify.wameedhhub.com";
const FROM_DOMAIN = SENDER_DOMAIN;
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
  data?: Record<string, unknown>;
  subject?: string;
  html?: string;
  idempotencyKey?: string;
}

function isValidEmail(e: unknown): e is string {
  return typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function renderTemplate(template: string, data: Record<string, unknown> = {}) {
  const accent = "#111111";
  const muted = "#55575d";
  const border = "#e5e7eb";
  const wrap = (title: string, body: string) => `
<!DOCTYPE html>
<html lang="en" dir="ltr"><body style="margin:0;background:#ffffff;font-family:Arial,sans-serif;color:#111111;">
  <div style="max-width:560px;margin:0 auto;padding:20px 25px;">
    <div style="font-weight:700;font-size:18px;margin:0 0 20px;">${SITE_NAME}</div>
    <div style="border:1px solid ${border};border-radius:12px;padding:24px;">
      <h1 style="font-size:22px;margin:0 0 16px;color:#111111;">${title}</h1>
      ${body}
    </div>
    <p style="font-size:12px;line-height:1.5;color:#999999;margin:16px 0 0;">© ${new Date().getFullYear()} ${SITE_NAME}</p>
  </div>
</body></html>`;

  const btn = (label: string, url: string) =>
    `<a href="${escapeHtml(url)}" style="display:inline-block;background:${accent};color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">${escapeHtml(label)}</a>`;

  switch (template) {
    case "invoice_issued":
      return {
        subject: `Invoice ${escapeHtml(data.invoice_number)} from ${SITE_NAME}`,
        html: wrap(
          "Your invoice is ready",
          `<p style="font-size:14px;line-height:1.6;color:${muted};margin:0 0 16px;">Hi ${escapeHtml(data.client_name)},</p>
          <p style="font-size:14px;line-height:1.6;color:${muted};margin:0 0 16px;">Your invoice <strong>${escapeHtml(data.invoice_number)}</strong> for <strong>${escapeHtml(data.amount)}</strong> is ready.</p>
          ${data.download_url ? `<p style="margin:0 0 16px;">${btn("Download invoice", String(data.download_url))}</p>` : ""}
          <p style="font-size:13px;line-height:1.6;color:${muted};margin:0;">Plan: ${escapeHtml(data.plan_name ?? "—")}</p>`,
        ),
      };
    case "subscription_renewed":
      return {
        subject: `Subscription renewed — ${SITE_NAME}`,
        html: wrap(
          "Subscription renewed",
          `<p style="font-size:14px;line-height:1.6;color:${muted};margin:0;">Your subscription has been renewed successfully.</p>`,
        ),
      };
    case "subscription_expiring": {
      const days = data.days_left;
      const planName = escapeHtml(data.plan_name ?? "");
      const renewDate = escapeHtml(data.renew_date ?? "");
      const amount = escapeHtml(data.amount ?? "");
      const auto = !!data.auto_renew;
      const customBody = (data.custom_body as string | null | undefined) ?? null;
      const isTest = !!data.is_test;
      const defaultBody = `<p style="font-size:14px;line-height:1.6;color:${muted};margin:0 0 12px;">مرحباً ${escapeHtml(data.client_name ?? "")}،</p>
        <p style="font-size:14px;line-height:1.6;color:${muted};margin:0 0 16px;">اشتراكك في باقة <strong>${planName}</strong> هيتجدد بتاريخ <strong>${renewDate}</strong> بمبلغ <strong>${amount}</strong>.</p>
        <p style="font-size:13px;line-height:1.6;color:${muted};margin:0 0 16px;">${auto
          ? "هيتم التجديد تلقائياً بالبطاقة المسجلة. لو عايز تلغي أو تعدّل، تواصل معانا قبل التاريخ."
          : "للتجديد: حوّل المبلغ على حساباتنا وارفع الإيصال من لوحة التحكم."}</p>`;
      const bodyHtml = customBody
        ? `<div style="font-size:14px;line-height:1.7;color:${muted};white-space:pre-wrap;">${escapeHtml(customBody)}</div>`
        : defaultBody;
      const testBanner = isTest
        ? `<div style="background:#FEF3C7;color:#92400E;padding:10px;border-radius:8px;margin-bottom:14px;font-size:12px;text-align:center;">⚠️ هذا اختبار يدوي للإشعار — لم يتم تسجيل وقت الإرسال</div>`
        : "";
      return {
        subject: `تنبيه: تجديد اشتراكك في ${planName} خلال ${days} ${days === 1 ? "يوم" : "أيام"}`,
        html: wrap(
          `تجديد اشتراكك خلال ${days} ${days === 1 ? "يوم" : "أيام"}`,
          testBanner + bodyHtml,
        ),
      };
    }
    case "order_received":
      return {
        subject: `We received your order — ${SITE_NAME}`,
        html: wrap(
          "Thank you for your order",
          `<p style="font-size:14px;line-height:1.6;color:${muted};margin:0 0 16px;">We received your order and will follow up shortly.</p>
          <p style="font-size:13px;line-height:1.6;color:${muted};margin:0;">Plan: ${escapeHtml(data.plan_name ?? "—")}</p>`,
        ),
      };
    case "admin_new_order":
      return {
        subject: "New order received",
        html: wrap(
          "New order",
          `<pre style="white-space:pre-wrap;font-size:13px;line-height:1.6;color:${muted};margin:0;">${escapeHtml(JSON.stringify(data, null, 2))}</pre>`,
        ),
      };
    case "admin_new_lead":
      return {
        subject: "New lead received",
        html: wrap(
          "New lead",
          `<pre style="white-space:pre-wrap;font-size:13px;line-height:1.6;color:${muted};margin:0;">${escapeHtml(JSON.stringify(data, null, 2))}</pre>`,
        ),
      };
    default:
      return {
        subject: `Notification from ${SITE_NAME}`,
        html: wrap(
          "Notification",
          `<p style="font-size:14px;line-height:1.6;color:${muted};margin:0;">You have a new notification.</p>`,
        ),
      };
  }
}

async function getOrCreateUnsubscribeToken(
  admin: ReturnType<typeof createClient>,
  email: string,
) {
  const { data: existing } = await admin
    .from("email_unsubscribe_tokens")
    .select("token")
    .eq("email", email)
    .maybeSingle();

  if (existing?.token) {
    return existing.token;
  }

  const token = crypto.randomUUID();
  const { data: inserted, error } = await admin
    .from("email_unsubscribe_tokens")
    .insert({ email, token })
    .select("token")
    .single();

  if (inserted?.token) {
    return inserted.token;
  }

  if (error) {
    const { data: retry } = await admin
      .from("email_unsubscribe_tokens")
      .select("token")
      .eq("email", email)
      .maybeSingle();
    if (retry?.token) {
      return retry.token;
    }
    throw error;
  }

  return token;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace(/^Bearer\s+/i, "");

    let allowed = false;
    let isCustomAllowed = false;

    if (token && token === SERVICE_KEY) {
      allowed = true;
      isCustomAllowed = true;
    } else if (token) {
      const userClient = createClient(SUPABASE_URL, ANON, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: userResult } = await userClient.auth.getUser();
      if (userResult?.user) {
        const admin = createClient(SUPABASE_URL, SERVICE_KEY);
        const { data: roles } = await admin
          .from("user_roles")
          .select("role")
          .eq("user_id", userResult.user.id);
        if ((roles ?? []).some((r: { role: string }) => r.role === "admin")) {
          allowed = true;
          isCustomAllowed = true;
        }
      }
    }

    if (!allowed) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as SendBody;
    if (!body.to || !body.template) {
      return new Response(JSON.stringify({ error: "to and template required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!ALLOWED_TEMPLATES.has(body.template)) {
      return new Response(JSON.stringify({ error: "Invalid template" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (body.template === "custom" && !isCustomAllowed) {
      return new Response(JSON.stringify({ error: "Custom template not allowed" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const recipients = Array.isArray(body.to) ? body.to : [body.to];
    if (recipients.length !== 1 || !recipients.every(isValidEmail)) {
      return new Response(JSON.stringify({ error: "Exactly one valid recipient is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const recipient = recipients[0].trim().toLowerCase();
    const rendered =
      body.template === "custom"
        ? {
            subject: String(body.subject ?? "Notification").slice(0, 200),
            html: String(body.html ?? "").slice(0, 100_000),
          }
        : renderTemplate(body.template, body.data ?? {});

    const text = htmlToText(rendered.html);
    const admin = createClient(SUPABASE_URL, SERVICE_KEY);
    const unsubscribeToken = await getOrCreateUnsubscribeToken(admin, recipient);
    const messageId = crypto.randomUUID();

    await admin.from("email_send_log").insert({
      message_id: messageId,
      template_name: body.template,
      recipient_email: recipient,
      status: "pending",
    });

    const { error: enqueueError } = await admin.rpc("enqueue_email", {
      queue_name: "transactional_emails",
      payload: {
        idempotency_key: body.idempotencyKey ?? `${body.template}-${messageId}`,
        message_id: messageId,
        to: recipient,
        from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
        sender_domain: SENDER_DOMAIN,
        subject: rendered.subject,
        html: rendered.html,
        text,
        purpose: "transactional",
        label: body.template,
        unsubscribe_token: unsubscribeToken,
        queued_at: new Date().toISOString(),
      },
    });

    if (enqueueError) {
      await admin.from("email_send_log").insert({
        message_id: messageId,
        template_name: body.template,
        recipient_email: recipient,
        status: "failed",
        error_message: enqueueError.message,
      });

      return new Response(JSON.stringify({ error: "Failed to enqueue email" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, queued: true, message_id: messageId }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(
      JSON.stringify({ error: String(e instanceof Error ? e.message : e) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
