// Daily job: emails clients before their service renewal date.
// Reads renewal_reminder_days from app_settings (default [7,3,1]).

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const REMINDER_COLS: Record<number, string> = {
  7: "renewal_reminder_7_sent_at",
  3: "renewal_reminder_3_sent_at",
  1: "renewal_reminder_1_sent_at",
};

interface PerOrderResult {
  order_id: string;
  client_email: string;
  plan_name: string;
  days_left: number;
  email: { status: "sent" | "failed" | "skipped"; error?: string };
  whatsapp: { status: "sent" | "failed" | "skipped"; error?: string; link?: string };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supa = createClient(SUPABASE_URL, SERVICE_KEY);

  // Optional body: { force?: boolean, order_id?: string, retry?: boolean }
  let force = false;
  let onlyOrderId: string | null = null;
  let isRetry = false;
  if (req.method === "POST") {
    try {
      const body = await req.json();
      force = !!body?.force;
      onlyOrderId = body?.order_id ?? null;
      isRetry = !!body?.retry;
    } catch (_) { /* ignore */ }
  }
  const triggerType = isRetry ? "retry" : force ? "manual" : "auto";

  try {
    const { data: settings } = await supa
      .from("app_settings")
      .select(
        "renewal_reminder_days, renewal_reminder_email_subject, renewal_reminder_email_body, whatsapp_number",
      )
      .maybeSingle();
    const days: number[] = (settings?.renewal_reminder_days as number[] | null) ?? [7, 3, 1];
    const customSubject = (settings as any)?.renewal_reminder_email_subject as string | null;
    const customBody = (settings as any)?.renewal_reminder_email_body as string | null;

    const maxDays = Math.max(...days, 7);
    const horizon = new Date(Date.now() + maxDays * 24 * 3600 * 1000).toISOString();

    let q = supa
      .from("subscription_orders")
      .select(
        "id, client_email, client_name, client_phone, currency, monthly_amount_cents, next_renewal_at, plan_id, " +
          "renewal_reminder_7_sent_at, renewal_reminder_3_sent_at, renewal_reminder_1_sent_at, " +
          "auto_renew, paddle_subscription_id, status",
      );

    if (onlyOrderId) {
      q = q.eq("id", onlyOrderId);
    } else {
      q = q
        .eq("status", "active")
        .not("next_renewal_at", "is", null)
        .lte("next_renewal_at", horizon)
        .gte("next_renewal_at", new Date().toISOString());
    }

    const { data: orders, error } = await q;
    if (error) throw error;

    const planIds = [...new Set((orders ?? []).map((o) => o.plan_id))];
    const { data: plans } = await supa
      .from("pricing_plans")
      .select("id, name_en, name_ar")
      .in("id", planIds.length ? planIds : ["00000000-0000-0000-0000-000000000000"]);
    const planById = new Map((plans ?? []).map((p: any) => [p.id, p]));

    let sent = 0;
    const now = Date.now();
    const results: PerOrderResult[] = [];

    for (const o of orders ?? []) {
      const renewMs = o.next_renewal_at
        ? new Date(o.next_renewal_at as string).getTime()
        : now + 7 * 24 * 3600 * 1000;
      const daysLeft = Math.max(1, Math.ceil((renewMs - now) / (24 * 3600 * 1000)));

      let triggerDay: number | null = null;
      if (force) {
        triggerDay = [...days].sort((a, b) => a - b)[0] ?? 1;
      } else {
        const sortedDays = [...days].sort((a, b) => a - b);
        for (const d of sortedDays) {
          const col = REMINDER_COLS[d];
          if (!col) continue;
          if (daysLeft <= d && !(o as any)[col]) {
            triggerDay = d;
            break;
          }
        }
      }
      if (triggerDay === null) continue;

      const plan = planById.get(o.plan_id) as any;
      const planName = plan?.name_ar || plan?.name_en || "خطتك";
      const amount = `${((o.monthly_amount_cents ?? 0) / 100).toLocaleString()} ${o.currency}`;
      const renewDate = o.next_renewal_at
        ? new Date(o.next_renewal_at as string).toLocaleDateString("ar-EG")
        : "-";

      const interpolate = (tpl: string) =>
        tpl
          .replaceAll("{{client_name}}", o.client_name || "")
          .replaceAll("{{plan_name}}", planName)
          .replaceAll("{{days_left}}", String(triggerDay))
          .replaceAll("{{renew_date}}", renewDate)
          .replaceAll("{{amount}}", amount);

      const subject = customSubject?.trim()
        ? interpolate(customSubject)
        : `تنبيه: تجديد اشتراكك في ${planName} خلال ${triggerDay} ${triggerDay === 1 ? "يوم" : "أيام"}`;

      const result: PerOrderResult = {
        order_id: o.id,
        client_email: o.client_email,
        plan_name: planName,
        days_left: triggerDay,
        email: { status: "skipped" },
        whatsapp: { status: "skipped" },
      };

      // --- EMAIL ---
      try {
        const { error: eErr } = await supa.functions.invoke("send-email", {
          body: {
            to: o.client_email,
            template: "subscription_expiring",
            subject,
            data: {
              client_name: o.client_name || "",
              plan_name: planName,
              days_left: triggerDay,
              renew_date: renewDate,
              amount,
              auto_renew: !!o.paddle_subscription_id && o.auto_renew,
              custom_body: customBody?.trim() ? interpolate(customBody) : null,
              is_test: force,
            },
          },
        });
        if (eErr) throw eErr;
        result.email = { status: "sent" };
        sent++;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        result.email = { status: "failed", error: msg };
        await supa.from("admin_notifications").insert({
          type: "reminder_failed",
          severity: "error",
          title: "فشل إرسال تذكير التجديد",
          message: `فشل إرسال إيميل تذكير لـ ${o.client_email}: ${msg}`,
          metadata: { order_id: o.id, channel: "email", trigger: triggerType, error: msg },
        });
        // Send admin alert email
        const adminEmail = (settings as any)?.contact_email;
        if (adminEmail) {
          try {
            await supa.functions.invoke("send-email", {
              body: {
                to: adminEmail,
                template: "custom",
                subject: `⚠️ فشل إرسال تذكير تجديد لـ ${o.client_email}`,
                html: `
                  <h2 style="color:#dc2626;">فشل إرسال تذكير تجديد</h2>
                  <p><b>العميل:</b> ${o.client_email}</p>
                  <p><b>الباقة:</b> ${planName}</p>
                  <p><b>Order ID:</b> <code>${o.id}</code></p>
                  <p><b>الخطأ:</b> <code style="background:#fee;padding:4px;">${msg}</code></p>
                  <p style="margin-top:20px;"><a href="https://wameedhhub.com/admin/system-alerts">عرض التنبيهات →</a></p>
                `,
              },
            });
          } catch (_) { /* ignore */ }
        }
      }
      await supa.from("renewal_reminder_logs").insert({
        order_id: o.id,
        channel: "email",
        status: result.email.status,
        trigger_type: triggerType,
        days_before: triggerDay,
        recipient: o.client_email,
        error_message: result.email.error ?? null,
        metadata: { subject },
      });

      // --- WHATSAPP (wa.me link mode — no API integration) ---
      const supportNumber = (settings as any)?.whatsapp_number as string | null;
      const supportDigits = (supportNumber ?? "").replace(/\D/g, "");
      if (!supportDigits) {
        result.whatsapp = { status: "skipped", error: "لم يتم ضبط رقم واتساب الدعم في الإعدادات" };
      } else {
        const waText =
          `مرحباً ${o.client_name || ""}،\n` +
          `تذكير: اشتراكك في "${planName}" سيتجدد خلال ${triggerDay} ${triggerDay === 1 ? "يوم" : "أيام"} ` +
          `بتاريخ ${renewDate} بمبلغ ${amount}.\n` +
          `لأي استفسار تواصل معنا.`;
        const link = `https://wa.me/${supportDigits}?text=${encodeURIComponent(waText)}`;
        result.whatsapp = { status: "sent", link };
      }
      await supa.from("renewal_reminder_logs").insert({
        order_id: o.id,
        channel: "whatsapp",
        status: result.whatsapp.status,
        trigger_type: triggerType,
        days_before: triggerDay,
        recipient: o.client_phone ?? null,
        error_message: result.whatsapp.error ?? null,
        metadata: result.whatsapp.link ? { link: result.whatsapp.link, mode: "wa_me_link" } : null,
      });

      if (!force && result.email.status === "sent") {
        const col = REMINDER_COLS[triggerDay];
        if (col) {
          await supa
            .from("subscription_orders")
            .update({ [col]: new Date().toISOString() })
            .eq("id", o.id);
        }
      }

      results.push(result);
    }

    return new Response(
      JSON.stringify({ ok: true, scanned: orders?.length ?? 0, sent, force, trigger: triggerType, results }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error(e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
