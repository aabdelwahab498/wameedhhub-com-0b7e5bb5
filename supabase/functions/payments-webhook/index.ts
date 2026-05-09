import { createClient } from 'npm:@supabase/supabase-js@2';
import { verifyWebhook, EventName, type PaddleEnv } from '../_shared/paddle.ts';

let _supabase: ReturnType<typeof createClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );
  }
  return _supabase;
}

function mapStatus(paddleStatus: string): string {
  // map paddle status -> subscription_orders.status enum
  switch (paddleStatus) {
    case 'active':
    case 'trialing':
      return 'active';
    case 'past_due':
    case 'paused':
      return 'awaiting_review';
    case 'canceled':
      return 'cancelled';
    default:
      return 'pending_payment';
  }
}

async function syncOrderFromSubscription(data: any, env: PaddleEnv) {
  const { id, customerId, status, currentBillingPeriod, customData, scheduledChange } = data;
  const orderId = customData?.orderId;
  if (!orderId) return;
  const periodEnd = currentBillingPeriod?.endsAt ?? null;
  const orderStatus = mapStatus(status);
  await getSupabase()
    .from('subscription_orders')
    .update({
      paddle_subscription_id: id,
      paddle_customer_id: customerId,
      payment_environment: env,
      status: orderStatus,
      current_period_start: currentBillingPeriod?.startsAt ?? null,
      current_period_end: periodEnd,
      next_renewal_at: periodEnd,
      activated_at: orderStatus === 'active' ? new Date().toISOString() : null,
      cancelled_at: orderStatus === 'cancelled' ? new Date().toISOString() : null,
      auto_renew: !(scheduledChange?.action === 'cancel'),
      // reset reminders so the new period gets fresh reminders
      renewal_reminder_7_sent_at: null,
      renewal_reminder_3_sent_at: null,
      renewal_reminder_1_sent_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId);
}

async function handleSubscriptionCreated(data: any, env: PaddleEnv) {
  const { id, customerId, items, status, currentBillingPeriod, customData } = data;
  const userId = customData?.userId;
  if (userId) {
    const item = items?.[0];
    const priceId = item?.price?.importMeta?.externalId;
    const productId = item?.product?.importMeta?.externalId;
    if (priceId && productId) {
      await getSupabase().from('subscriptions').upsert({
        user_id: userId,
        paddle_subscription_id: id,
        paddle_customer_id: customerId,
        product_id: productId,
        price_id: priceId,
        status,
        current_period_start: currentBillingPeriod?.startsAt,
        current_period_end: currentBillingPeriod?.endsAt,
        environment: env,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'paddle_subscription_id' });
    }
  }
  await syncOrderFromSubscription(data, env);
}

async function handleSubscriptionUpdated(data: any, env: PaddleEnv) {
  const { id, status, currentBillingPeriod, scheduledChange } = data;
  await getSupabase().from('subscriptions')
    .update({
      status,
      current_period_start: currentBillingPeriod?.startsAt,
      current_period_end: currentBillingPeriod?.endsAt,
      cancel_at_period_end: scheduledChange?.action === 'cancel',
      updated_at: new Date().toISOString(),
    })
    .eq('paddle_subscription_id', id)
    .eq('environment', env);
  await syncOrderFromSubscription(data, env);
}

async function handleSubscriptionCanceled(data: any, env: PaddleEnv) {
  await getSupabase().from('subscriptions')
    .update({ status: 'canceled', updated_at: new Date().toISOString() })
    .eq('paddle_subscription_id', data.id)
    .eq('environment', env);
  await getSupabase().from('subscription_orders')
    .update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      auto_renew: false,
      updated_at: new Date().toISOString(),
    })
    .eq('paddle_subscription_id', data.id);
}

async function logEvent(row: Record<string, unknown>) {
  try {
    await getSupabase().from('paddle_webhook_events').insert(row);
  } catch (e) {
    console.error('Failed to log webhook event', e);
  }
}

async function processEvent(event: any, env: PaddleEnv) {
  switch (event.eventType) {
    case EventName.SubscriptionCreated:
      await handleSubscriptionCreated(event.data, env); break;
    case EventName.SubscriptionUpdated:
      await handleSubscriptionUpdated(event.data, env); break;
    case EventName.SubscriptionCanceled:
      await handleSubscriptionCanceled(event.data, env); break;
    case EventName.TransactionCompleted:
      console.log('transaction.completed', { id: event.data?.id }); break;
    case EventName.TransactionPaymentFailed:
      console.warn('transaction.payment_failed', { id: event.data?.id }); break;
    default:
      console.log('Unhandled event:', event.eventType);
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const url = new URL(req.url);
  const env = (url.searchParams.get('env') || 'sandbox') as PaddleEnv;
  let event: any = null;
  try {
    event = await verifyWebhook(req, env);
    await processEvent(event, env);
    await logEvent({
      event_id: event.eventId ?? null,
      event_type: event.eventType,
      environment: env,
      status: 'processed',
      payload: event,
      occurred_at: event.occurredAt ?? null,
      processed_at: new Date().toISOString(),
    });
    return new Response(JSON.stringify({ received: true }), {
      status: 200, headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('Webhook error:', e);
    const errMsg = e instanceof Error ? e.message : String(e);
    await logEvent({
      event_id: event?.eventId ?? null,
      event_type: event?.eventType ?? 'unknown',
      environment: env,
      status: 'failed',
      error_message: errMsg,
      payload: event,
      occurred_at: event?.occurredAt ?? null,
      processed_at: new Date().toISOString(),
    });
    try {
      // Schedule first auto-retry in 5 minutes
      const nextRetryAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      const { data: lastRow } = await getSupabase()
        .from('paddle_webhook_events')
        .select('id')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (lastRow?.id) {
        await getSupabase().from('paddle_webhook_events')
          .update({ next_retry_at: nextRetryAt, retry_count: 0, retry_exhausted: false })
          .eq('id', lastRow.id);
      }

      await getSupabase().from('admin_notifications').insert({
        type: 'webhook_failed',
        severity: 'error',
        title: 'فشل معالجة Paddle Webhook',
        message: `${event?.eventType ?? 'unknown'} (${env}): ${errMsg}`,
        metadata: { event_id: event?.eventId, event_type: event?.eventType, environment: env, error: errMsg, auto_retry_at: nextRetryAt },
      });

      // Send email alert to admin
      const { data: settings } = await getSupabase()
        .from('app_settings')
        .select('contact_email')
        .maybeSingle();
      const adminEmail = (settings as any)?.contact_email;
      if (adminEmail) {
        await getSupabase().functions.invoke('send-email', {
          body: {
            to: adminEmail,
            template: 'custom',
            subject: `🚨 Paddle Webhook فشل — ${event?.eventType ?? 'unknown'}`,
            html: `
              <h2 style="color:#dc2626;">فشل معالجة Paddle Webhook</h2>
              <p><b>الحدث:</b> ${event?.eventType ?? 'unknown'}</p>
              <p><b>البيئة:</b> ${env}</p>
              <p><b>Event ID:</b> ${event?.eventId ?? '—'}</p>
              <p><b>الخطأ:</b> <code style="background:#fee;padding:4px;">${errMsg}</code></p>
              <p>سيتم محاولة إعادة المعالجة تلقائياً بعد 5 دقائق.</p>
              <p style="margin-top:20px;"><a href="https://wameedhhub.com/admin/system-alerts">عرض جميع التنبيهات →</a></p>
            `,
          },
        });
      }
    } catch (_) { /* ignore */ }
    return new Response('Webhook error', { status: 400 });
  }
});
