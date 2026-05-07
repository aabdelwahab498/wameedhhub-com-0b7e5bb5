import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Body {
  plan: string;        // pricing_plans.code
  billing?: "monthly" | "yearly";
  marketCode?: string; // pricing_markets.code; defaults to 'us'
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      return new Response(
        JSON.stringify({ error: "STRIPE_SECRET_KEY not set. Add it in project secrets." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // REQUIRE authentication — prevents anonymous price-manipulated checkouts
    const auth = req.headers.get("Authorization");
    if (!auth) {
      return new Response(JSON.stringify({ error: "Authentication required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const userClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
    });
    const { data: userData } = await userClient.auth.getUser();
    const user = userData?.user;
    if (!user) {
      return new Response(JSON.stringify({ error: "Authentication required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = (await req.json()) as Body;
    const planCode = typeof body.plan === "string" ? body.plan.trim() : "";
    const billing = body.billing === "yearly" ? "yearly" : "monthly";
    const marketCode = (typeof body.marketCode === "string" && body.marketCode.trim()) || "us";
    if (!planCode) {
      return new Response(JSON.stringify({ error: "Plan required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Server-side price lookup — never trust client amount
    const admin = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: plan } = await admin
      .from("pricing_plans")
      .select("id, code, name_en, is_custom_pricing, active")
      .eq("code", planCode)
      .maybeSingle();

    if (!plan || !plan.active || plan.is_custom_pricing) {
      return new Response(JSON.stringify({ error: "Plan not available" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: market } = await admin
      .from("pricing_markets")
      .select("id, code, currency")
      .eq("code", marketCode)
      .eq("enabled", true)
      .maybeSingle();

    if (!market) {
      return new Response(JSON.stringify({ error: "Market not available" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: price } = await admin
      .from("pricing_market_prices")
      .select("monthly_amount_cents, yearly_discount_percent, setup_amount_cents")
      .eq("plan_id", plan.id)
      .eq("market_id", market.id)
      .maybeSingle();

    if (!price) {
      return new Response(JSON.stringify({ error: "Price not configured" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Compute total cents in market currency
    const monthly = Number(price.monthly_amount_cents) || 0;
    const setup = Number(price.setup_amount_cents) || 0;
    const discount = Number(price.yearly_discount_percent) || 0;
    let totalCents: number;
    if (billing === "yearly") {
      totalCents = setup + Math.round(monthly * 12 * (1 - discount / 100));
    } else {
      totalCents = setup + monthly;
    }

    // Convert to USD if market currency isn't USD (rough fallback for legacy Stripe USD checkout)
    const usdCents = market.currency === "USD" ? totalCents : Math.max(50, Math.round(totalCents / 30));
    if (usdCents < 50) {
      return new Response(JSON.stringify({ error: "Invalid amount" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const planName = `${plan.name_en} - ${billing}`;
    const customerEmail = user.email;
    const origin = req.headers.get("origin") ?? "https://example.com";

    const params = new URLSearchParams();
    params.append("mode", "payment");
    params.append("success_url", `${origin}/thank-you?session_id={CHECKOUT_SESSION_ID}`);
    params.append("cancel_url", `${origin}/checkout-cancelled`);
    params.append("line_items[0][price_data][currency]", "usd");
    params.append("line_items[0][price_data][product_data][name]", planName);
    params.append("line_items[0][price_data][unit_amount]", String(usdCents));
    params.append("line_items[0][quantity]", "1");
    params.append("metadata[plan]", plan.code);
    params.append("metadata[planName]", planName);
    params.append("metadata[billing]", billing);
    params.append("metadata[market]", market.code);
    params.append("metadata[user_id]", user.id);
    if (customerEmail) params.append("customer_email", customerEmail);

    const resp = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const data = await resp.json();
    if (!resp.ok) {
      return new Response(JSON.stringify({ error: data?.error?.message ?? "Stripe error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await admin.from("payments").insert({
      stripe_session_id: data.id,
      customer_email: customerEmail ?? data.customer_email ?? "guest@unknown",
      plan_name: planName,
      amount: usdCents,
      currency: "usd",
      status: "pending",
    });

    return new Response(JSON.stringify({ url: data.url, sessionId: data.id, session_id: data.id }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
