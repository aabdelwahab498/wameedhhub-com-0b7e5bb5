import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const auth = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: auth } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const orderId = body.subscription_order_id as string;
    if (!orderId) {
      return new Response(JSON.stringify({ error: "subscription_order_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // Fetch order
    const { data: order, error: orderErr } = await admin
      .from("subscription_orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();
    if (orderErr || !order) throw new Error(orderErr?.message ?? "Order not found");

    // Authorization: admin or owner
    const { data: roles } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id);
    const isAdmin = (roles ?? []).some((r) => r.role === "admin");
    if (!isAdmin && order.client_user_id !== userData.user.id) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check existing
    const { data: existing } = await admin
      .from("invoices")
      .select("*")
      .eq("subscription_order_id", orderId)
      .maybeSingle();

    if (existing) {
      return new Response(JSON.stringify({ invoice: existing }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Lookup plan + market names
    const [planRes, marketRes] = await Promise.all([
      admin.from("pricing_plans").select("name_en, name_ar").eq("id", order.plan_id).maybeSingle(),
      admin
        .from("pricing_markets")
        .select("name_en, name_ar, code")
        .eq("id", order.market_id)
        .maybeSingle(),
    ]);

    const { data: numData, error: numErr } = await admin.rpc("generate_invoice_number");
    if (numErr) throw numErr;

    const subtotal =
      (order.subtotal_amount_cents as number) ||
      (order.setup_amount_cents as number) + (order.monthly_amount_cents as number);

    const insertPayload = {
      invoice_number: numData as string,
      subscription_order_id: order.id,
      client_user_id: order.client_user_id,
      client_email: order.client_email,
      client_name: order.client_name,
      currency: order.currency,
      subtotal_cents: subtotal,
      discount_cents: order.discount_amount_cents ?? 0,
      total_cents: order.total_amount_cents,
      setup_cents: order.setup_amount_cents,
      monthly_cents: order.monthly_amount_cents,
      billing: order.billing,
      plan_name: planRes.data?.name_en ?? null,
      market_name: marketRes.data?.name_en ?? null,
      coupon_code: order.coupon_code,
      status: order.status === "active" ? "paid" : "issued",
    };

    const { data: invoice, error: insErr } = await admin
      .from("invoices")
      .insert(insertPayload)
      .select("*")
      .single();
    if (insErr) throw insErr;

    return new Response(JSON.stringify({ invoice }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e instanceof Error ? e.message : e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
