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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supa = createClient(SUPABASE_URL, SERVICE_KEY);

  // Optional body: { force?: boolean, order_id?: string }
  let force = false;
  let onlyOrderId: string | null = null;
  if (req.method === "POST") {
    try {
      const body = await req.json();
      force = !!body?.force;
      onlyOrderId = body?.order_id ?? null;
    } catch (_) { /* ignore */ }
  }

  try {
    const { data: settings } = await supa
      .from("app_settings")
      .select("renewal_reminder_days, renewal_reminder_email_subject, renewal_reminder_email_body")
      .maybeSingle();
    const days: number[] = (settings?.renewal_reminder_days as number[] | null) ?? [7, 3, 1];
    const customSubject = (settings as any)?.renewal_reminder_email_subject as string | null;
    const customBody = (settings as any)?.renewal_reminder_email_body as string | null;

    const maxDays = Math.max(...days, 7);
    const horizon = new Date(Date.now() + maxDays * 24 * 3600 * 1000).toISOString();

    let q = supa
      .from("subscription_orders")
      .select(
        "id, client_email, client_name, currency, monthly_amount_cents, next_renewal_at, plan_id, " +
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

    for (const o of orders ?? []) {
      const renewMs = o.next_renewal_at
        ? new Date(o.next_renewal_at as string).getTime()
        : now + 7 * 24 * 3600 * 1000; // fake horizon for force tests w/o renewal date
      const daysLeft = Math.max(1, Math.ceil((renewMs - now) / (24 * 3600 * 1000)));

      let triggerDay: number | null = null;
      if (force) {
        // Pick smallest configured day for testing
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

      try {
        await supa.functions.invoke("send-email", {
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
        if (!force) {
          const col = REMINDER_COLS[triggerDay];
          await supa
            .from("subscription_orders")
            .update({ [col]: new Date().toISOString() })
            .eq("id", o.id);
        }
        sent++;
      } catch (e) {
        console.error("Reminder failed", o.id, e);
      }
    }

    return new Response(
      JSON.stringify({ ok: true, scanned: orders?.length ?? 0, sent, force }),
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
