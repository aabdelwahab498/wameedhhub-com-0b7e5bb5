import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Use the anon key — this verifies what a regular public visitor sees
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
    );

    const { data, error } = await supabase
      .from("app_settings_public")
      .select(
        "whatsapp_number, facebook_page_url, instagram_page_url, linkedin_page_url, messenger_url, telegram_url, youtube_url, whatsapp_community_url",
      )
      .limit(1)
      .maybeSingle();

    if (error) {
      return new Response(
        JSON.stringify({ ok: false, stage: "query", error: error.message }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const checks = {
      whatsapp_number: {
        present: !!data?.whatsapp_number,
        value: data?.whatsapp_number ?? null,
        valid_format: /^\+\d{8,15}$/.test(data?.whatsapp_number ?? ""),
      },
      facebook_page_url: {
        present: !!data?.facebook_page_url,
        value: data?.facebook_page_url ?? null,
      },
      instagram_page_url: {
        present: !!data?.instagram_page_url,
        value: data?.instagram_page_url ?? null,
      },
      youtube_url: {
        present: !!data?.youtube_url,
        value: data?.youtube_url ?? null,
      },
      whatsapp_community_url: {
        present: !!data?.whatsapp_community_url,
        value: data?.whatsapp_community_url ?? null,
      },
      telegram_url: {
        present: !!data?.telegram_url,
        value: data?.telegram_url ?? null,
      },
      linkedin_page_url: {
        present: !!data?.linkedin_page_url,
        value: data?.linkedin_page_url ?? null,
      },
      messenger_url: {
        present: !!data?.messenger_url,
        value: data?.messenger_url ?? null,
      },
    };

    const allOk = checks.whatsapp_number.present &&
      checks.whatsapp_number.valid_format &&
      checks.facebook_page_url.present &&
      checks.instagram_page_url.present &&
      checks.youtube_url.present;

    return new Response(
      JSON.stringify({
        ok: allOk,
        timestamp: new Date().toISOString(),
        message: allOk
          ? "✅ كل الإعدادات العامة ظاهرة بشكل صحيح للزوار."
          : "⚠️ بعض الحقول مفقودة أو رقم الواتساب بصيغة غير صحيحة.",
        checks,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({
        ok: false,
        stage: "exception",
        error: e instanceof Error ? e.message : String(e),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
