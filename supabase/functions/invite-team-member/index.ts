// Invite a new team member by email. Admin-only.
// Creates the auth user (sends invite email) and assigns the team_member role.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify caller is admin
    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(SUPABASE_URL, ANON, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userRes } = await userClient.auth.getUser();
    if (!userRes?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
    }
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: rolesData } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userRes.user.id);
    const isAdmin = (rolesData ?? []).some((r) => r.role === "admin");
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Admins only" }), { status: 403, headers: corsHeaders });
    }

    const body = await req.json().catch(() => ({}));
    const email = String(body.email ?? "").trim().toLowerCase();
    const fullName = body.full_name ? String(body.full_name).trim() : null;
    const phone = body.phone ? String(body.phone).trim() : null;
    const whatsapp = body.whatsapp ? String(body.whatsapp).trim() : null;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: "Invalid email" }), { status: 400, headers: corsHeaders });
    }

    // Check if user already exists
    const { data: existingList } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
    const existing = existingList?.users.find((u) => u.email?.toLowerCase() === email);

    let userId: string;
    if (existing) {
      userId = existing.id;
    } else {
      // Send invite email — after activation, redirect straight to the profile form
      const redirectTo = `${req.headers.get("origin") ?? ""}/team/profile?welcome=1`;
      const { data: invited, error: inviteErr } = await admin.auth.admin.inviteUserByEmail(email, {
        redirectTo,
        data: { full_name: fullName, invited_as: "team_member" },
      });
      if (inviteErr || !invited?.user) {
        return new Response(JSON.stringify({ error: inviteErr?.message ?? "Failed to invite" }), {
          status: 400,
          headers: corsHeaders,
        });
      }
      userId = invited.user.id;
    }

    // Assign team_member role (idempotent)
    await admin.from("user_roles").upsert(
      { user_id: userId, role: "team_member" },
      { onConflict: "user_id,role" }
    );

    // Upsert profile
    await admin.from("team_member_profiles").upsert(
      {
        user_id: userId,
        gmail: email,
        full_name: fullName,
        phone,
        whatsapp,
        active: true,
      },
      { onConflict: "user_id" }
    );

    return new Response(
      JSON.stringify({ ok: true, user_id: userId, invited: !existing }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: String((e as Error).message ?? e) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
