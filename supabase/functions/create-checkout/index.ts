import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Body {
  plan: string;
  planName: string;
  amount: number; // cents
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

    const body = (await req.json()) as Body;
    if (!body.plan || !body.planName || typeof body.amount !== "number" || body.amount < 50) {
      return new Response(JSON.stringify({ error: "Invalid request" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get user (optional — guest checkout supported)
    const auth = req.headers.get("Authorization");
    let customerEmail: string | undefined;
    if (auth) {
      const supa = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: auth } } },
      );
      const { data } = await supa.auth.getUser();
      customerEmail = data.user?.email;
    }

    const origin = req.headers.get("origin") ?? "https://example.com";

    const params = new URLSearchParams();
    params.append("mode", "payment");
    params.append("success_url", `${origin}/thank-you?session_id={CHECKOUT_SESSION_ID}`);
    params.append("cancel_url", `${origin}/checkout-cancelled`);
    params.append("line_items[0][price_data][currency]", "usd");
    params.append("line_items[0][price_data][product_data][name]", body.planName);
    params.append("line_items[0][price_data][unit_amount]", String(body.amount));
    params.append("line_items[0][quantity]", "1");
    params.append("metadata[plan]", body.plan);
    params.append("metadata[planName]", body.planName);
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

    // Record pending payment (best-effort; uses service role)
    const adminSupa = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    await adminSupa.from("payments").insert({
      stripe_session_id: data.id,
      customer_email: customerEmail ?? data.customer_email ?? "guest@unknown",
      plan_name: body.planName,
      amount: body.amount,
      currency: "usd",
      status: "pending",
    });

    return new Response(JSON.stringify({ url: data.url, sessionId: data.id }), {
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
