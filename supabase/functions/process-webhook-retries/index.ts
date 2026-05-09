// Cron-triggered: retry failed Paddle webhook events with exponential backoff.
// Backoff schedule (minutes): 5, 15, 60, 240, 1440. Max 5 retries.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const BACKOFF_MINUTES = [5, 15, 60, 240, 1440];
const MAX_RETRIES = BACKOFF_MINUTES.length;

function mapStatus(s: string): string {
  switch (s) {
    case "active":
    case "trialing": return "active";
    case "past_due":
    case "paused": return "awaiting_review";
    case "canceled": return "cancelled";
    default: return "pending_payment";
  }
}

async function syncOrder(supa: any, data: any, env: string) {
  const orderId = data?.customData?.orderId;
  if (!orderId) return;
  const periodEnd = data?.currentBillingPeriod?.endsAt ?? null;
  const orderStatus = mapStatus(data?.status);
  await supa.from("subscription_orders").update({
    paddle_subscription_id: data.id,
    paddle_customer_id: data.customerId,
    payment_environment: env,
    status: orderStatus,
    current_period_start: data?.currentBillingPeriod?.startsAt ?? null,
    current_period_end: periodEnd,
    next_renewal_at: periodEnd,
    activated_at: orderStatus === "active" ? new Date().toISOString() : null,
    cancelled_at: orderStatus === "cancelled" ? new Date().toISOString() : null,
    auto_renew: !(data?.scheduledChange?.action === "cancel"),
    updated_at: new Date().toISOString(),
  }).eq("id", orderId);
}

async function processEvent(supa: any, event: any, env: string) {
  const t = event.eventType ?? event.event_type;
  const data = event.data;
  switch (t) {
    case "subscription.created":
    case "subscription.updated":
      await supa.from("subscriptions").upsert({
        user_id: data?.customData?.userId,
        paddle_subscription_id: data.id,
        paddle_customer_id: data.customerId,
        product_id: data?.items?.[0]?.product?.importMeta?.externalId,
        price_id: data?.items?.[0]?.price?.importMeta?.externalId,
        status: data.status,
        current_period_start: data?.currentBillingPeriod?.startsAt,
        current_period_end: data?.currentBillingPeriod?.endsAt,
        environment: env,
        cancel_at_period_end: data?.scheduledChange?.action === "cancel",
        updated_at: new Date().toISOString(),
      }, { onConflict: "paddle_subscription_id" });
      await syncOrder(supa, data, env);
      break;
    case "subscription.canceled":
      await supa.from("subscriptions")
        .update({ status: "canceled", updated_at: new Date().toISOString() })
        .eq("paddle_subscription_id", data.id);
      await supa.from("subscription_orders")
        .update({ status: "cancelled", cancelled_at: new Date().toISOString(), auto_renew: false, updated_at: new Date().toISOString() })
        .eq("paddle_subscription_id", data.id);
      break;
    default:
      break;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supa = createClient(SUPABASE_URL, SERVICE_KEY);
  const nowIso = new Date().toISOString();

  // Pick failed events whose next_retry_at is due (or null = first retry).
  const { data: events, error } = await supa
    .from("paddle_webhook_events")
    .select("id, environment, payload, event_type, retry_count")
    .eq("status", "failed")
    .eq("retry_exhausted", false)
    .or(`next_retry_at.is.null,next_retry_at.lte.${nowIso}`)
    .order("created_at", { ascending: true })
    .limit(20);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const processed: { id: string; ok: boolean; error?: string }[] = [];

  for (const ev of events ?? []) {
    const attemptNumber = (ev.retry_count ?? 0) + 1;
    const start = Date.now();
    let ok = false;
    let errMsg: string | null = null;

    try {
      await processEvent(supa, ev.payload, ev.environment);
      ok = true;
    } catch (e) {
      errMsg = e instanceof Error ? e.message : String(e);
    }

    const duration = Date.now() - start;

    await supa.from("paddle_webhook_retry_attempts").insert({
      event_row_id: ev.id,
      attempt_number: attemptNumber,
      status: ok ? "success" : "failed",
      error_message: errMsg,
      duration_ms: duration,
      triggered_by: "cron",
    });

    if (ok) {
      await supa.from("paddle_webhook_events").update({
        status: "processed",
        error_message: null,
        last_retry_at: new Date().toISOString(),
        retry_count: attemptNumber,
        next_retry_at: null,
        processed_at: new Date().toISOString(),
      }).eq("id", ev.id);

      await supa.from("admin_notifications").insert({
        type: "webhook_recovered",
        severity: "info",
        title: "تمت إعادة معالجة Webhook بنجاح",
        message: `${ev.event_type} (${ev.environment}) — بعد ${attemptNumber} محاولة`,
        metadata: { event_row_id: ev.id, attempts: attemptNumber },
      });
    } else {
      const exhausted = attemptNumber >= MAX_RETRIES;
      const nextMin = exhausted ? null : BACKOFF_MINUTES[attemptNumber] ?? 1440;
      const nextRetryAt = nextMin
        ? new Date(Date.now() + nextMin * 60 * 1000).toISOString()
        : null;

      await supa.from("paddle_webhook_events").update({
        last_retry_at: new Date().toISOString(),
        retry_count: attemptNumber,
        next_retry_at: nextRetryAt,
        retry_exhausted: exhausted,
        error_message: `retry ${attemptNumber}: ${errMsg}`,
      }).eq("id", ev.id);

      if (exhausted) {
        await supa.from("admin_notifications").insert({
          type: "webhook_retry_exhausted",
          severity: "error",
          title: "فشل نهائي لإعادة معالجة Webhook",
          message: `${ev.event_type} (${ev.environment}) — استنفدت كل المحاولات (${MAX_RETRIES})`,
          metadata: { event_row_id: ev.id, last_error: errMsg },
        });
      }
    }

    processed.push({ id: ev.id, ok, error: errMsg ?? undefined });
  }

  return new Response(JSON.stringify({ ok: true, processed }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
