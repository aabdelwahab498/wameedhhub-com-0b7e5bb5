// Admin-only: re-run the handler logic for a previously failed Paddle webhook event,
// using the stored payload from paddle_webhook_events.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;

function mapStatus(paddleStatus: string): string {
  switch (paddleStatus) {
    case "active":
    case "trialing":
      return "active";
    case "past_due":
    case "paused":
      return "awaiting_review";
    case "canceled":
      return "cancelled";
    default:
      return "pending_payment";
  }
}

async function syncOrderFromSubscription(supa: any, data: any, env: string) {
  const orderId = data?.customData?.orderId;
  if (!orderId) return;
  const periodEnd = data?.currentBillingPeriod?.endsAt ?? null;
  const orderStatus = mapStatus(data?.status);
  await supa
    .from("subscription_orders")
    .update({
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
      renewal_reminder_7_sent_at: null,
      renewal_reminder_3_sent_at: null,
      renewal_reminder_1_sent_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", orderId);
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
      await syncOrderFromSubscription(supa, data, env);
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
      // ignore
      break;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  // Auth: require admin user
  const authHeader = req.headers.get("Authorization") ?? "";
  const userClient = createClient(SUPABASE_URL, ANON, { global: { headers: { Authorization: authHeader } } });
  const { data: userData } = await userClient.auth.getUser();
  if (!userData?.user) return new Response(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  const supa = createClient(SUPABASE_URL, SERVICE_KEY);
  const { data: roleRow } = await supa.from("user_roles").select("role").eq("user_id", userData.user.id).eq("role", "admin").maybeSingle();
  if (!roleRow) return new Response(JSON.stringify({ error: "forbidden" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  let body: any = {};
  try { body = await req.json(); } catch (_) {}
  const eventRowId = body?.event_row_id as string | undefined;
  if (!eventRowId) return new Response(JSON.stringify({ error: "event_row_id required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  const { data: row, error: rowErr } = await supa
    .from("paddle_webhook_events")
    .select("id, environment, payload, event_type, event_id")
    .eq("id", eventRowId)
    .maybeSingle();
  if (rowErr || !row) return new Response(JSON.stringify({ error: "event not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    await processEvent(supa, row.payload, row.environment);
    await supa.from("paddle_webhook_events").update({
      status: "processed",
      error_message: null,
      processed_at: new Date().toISOString(),
    }).eq("id", row.id);
    return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await supa.from("paddle_webhook_events").update({
      status: "failed",
      error_message: `retry: ${msg}`,
      processed_at: new Date().toISOString(),
    }).eq("id", row.id);
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
