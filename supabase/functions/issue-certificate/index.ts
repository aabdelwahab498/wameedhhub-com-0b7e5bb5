// Issues a course completion certificate when:
// - User completed all published lessons in the course
// - User's plan tier supports certificates (Pro/VIP) OR has direct course enrollment
// Returns existing certificate if already issued.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface Body { course_id: string }

function randomCode(len = 12) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
  const admin = createClient(SUPABASE_URL, SERVICE_KEY);

  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json({ error: "Unauthenticated" }, 401);

    const userClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: auth } } });
    const { data: userData } = await userClient.auth.getUser();
    const user = userData?.user;
    if (!user?.email) return json({ error: "Unauthenticated" }, 401);

    const body = (await req.json()) as Body;
    if (!body?.course_id) return json({ error: "course_id required" }, 400);

    // Already issued?
    const { data: existing } = await admin
      .from("course_certificates")
      .select("*")
      .eq("user_id", user.id)
      .eq("course_id", body.course_id)
      .maybeSingle();
    if (existing) return json({ certificate: existing, already_issued: true });

    // Verify completion: all published lessons completed
    const { data: lessons } = await admin
      .from("course_lessons")
      .select("id")
      .eq("course_id", body.course_id)
      .eq("is_published", true);

    if (!lessons || lessons.length === 0) {
      return json({ error: "Course has no lessons", code: "no_lessons" }, 400);
    }

    const lessonIds = lessons.map((l: any) => l.id);
    const { data: progress } = await admin
      .from("lesson_progress")
      .select("lesson_id, completed_at")
      .eq("user_id", user.id)
      .in("lesson_id", lessonIds);

    const completedSet = new Set((progress ?? []).filter((p: any) => p.completed_at).map((p: any) => p.lesson_id));
    if (completedSet.size < lessonIds.length) {
      return json({
        error: "Course not fully completed",
        code: "incomplete",
        completed: completedSet.size,
        total: lessonIds.length,
      }, 400);
    }

    // Eligibility: certificates_enabled on plan OR direct enrollment
    const { data: enrollment } = await admin
      .from("course_enrollments")
      .select("id")
      .eq("student_user_id", user.id)
      .eq("course_id", body.course_id)
      .in("status", ["active", "completed"])
      .maybeSingle();

    let eligible = !!enrollment;
    if (!eligible) {
      const { data: subs } = await admin
        .from("student_subscriptions")
        .select("id, status, expires_at, subscription_plans:plan_id(certificates_enabled)")
        .eq("student_user_id", user.id)
        .eq("status", "active");
      const active = (subs ?? []).find((s: any) =>
        (!s.expires_at || new Date(s.expires_at) > new Date()) &&
        s.subscription_plans?.certificates_enabled === true
      );
      eligible = !!active;
    }

    if (!eligible) {
      return json({ error: "Your plan does not include certificates. Upgrade to Pro or higher.", code: "plan_no_certificates" }, 403);
    }

    // Fetch course + user profile for display name
    const { data: course } = await admin
      .from("courses")
      .select("title_en, title_ar")
      .eq("id", body.course_id)
      .maybeSingle();

    const fullName = (user.user_metadata?.full_name as string)
      ?? (user.user_metadata?.name as string)
      ?? user.email.split("@")[0];

    // Generate unique numbers
    const certNumber = `WMD-${new Date().getFullYear()}-${randomCode(8)}`;
    const verificationCode = randomCode(12);

    const { data: cert, error: cErr } = await admin
      .from("course_certificates")
      .insert({
        user_id: user.id,
        user_email: user.email,
        user_full_name: fullName,
        course_id: body.course_id,
        certificate_number: certNumber,
        verification_code: verificationCode,
        metadata: {
          course_title_en: course?.title_en,
          course_title_ar: course?.title_ar,
          lessons_total: lessonIds.length,
        },
      })
      .select("*")
      .single();
    if (cErr) throw cErr;

    return json({ certificate: cert, already_issued: false });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    return json({ error: msg }, 500);
  }

  function json(payload: unknown, status = 200) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
