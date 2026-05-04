// Returns the protected video URL for a lesson after validating:
// 1. User is authenticated
// 2. User has active subscription OR active course enrollment OR lesson is free preview
// 3. Device limit not exceeded (per active subscription plan)
// Logs every access attempt to lesson_access_logs.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface Body {
  lesson_id: string;
  device_fingerprint?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

  // Admin client (bypasses RLS for logging)
  const admin = createClient(SUPABASE_URL, SERVICE_KEY);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const userAgent = req.headers.get("user-agent") ?? null;
  const referer = req.headers.get("referer") ?? null;

  const log = async (
    result: string,
    user_id: string | null,
    user_email: string | null,
    lesson_id: string | null,
    course_id: string | null,
    device_fingerprint: string | null,
    metadata: Record<string, unknown> = {},
  ) => {
    await admin.from("lesson_access_logs").insert({
      result,
      user_id,
      user_email,
      lesson_id,
      course_id,
      device_fingerprint,
      ip_address: ip,
      user_agent: userAgent,
      referer,
      metadata,
    });
  };

  try {
    const body = (await req.json()) as Body;
    if (!body?.lesson_id) {
      return json({ error: "lesson_id required" }, 400);
    }

    // Authenticate user
    const auth = req.headers.get("Authorization");
    if (!auth) {
      await log("denied_unauthenticated", null, null, body.lesson_id, null, body.device_fingerprint ?? null);
      return json({ error: "Unauthenticated" }, 401);
    }
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: auth } },
    });
    const { data: userData } = await userClient.auth.getUser();
    const user = userData?.user;
    if (!user) {
      await log("denied_unauthenticated", null, null, body.lesson_id, null, body.device_fingerprint ?? null);
      return json({ error: "Unauthenticated" }, 401);
    }

    // Fetch lesson + course (using admin to bypass is_published filter for free_preview check)
    const { data: lesson, error: lErr } = await admin
      .from("course_lessons")
      .select("id, course_id, video_url, video_provider, title_en, title_ar, is_published, is_free_preview, duration_seconds")
      .eq("id", body.lesson_id)
      .maybeSingle();
    if (lErr || !lesson) {
      await log("denied_not_found", user.id, user.email ?? null, body.lesson_id, null, body.device_fingerprint ?? null);
      return json({ error: "Lesson not found" }, 404);
    }
    if (!lesson.is_published) {
      await log("denied_not_published", user.id, user.email ?? null, lesson.id, lesson.course_id, body.device_fingerprint ?? null);
      return json({ error: "Lesson not available" }, 403);
    }

    // FREE PREVIEW — anyone authenticated can watch
    if (lesson.is_free_preview) {
      await log("granted", user.id, user.email ?? null, lesson.id, lesson.course_id, body.device_fingerprint ?? null, { reason: "free_preview" });
      return json({
        video_url: lesson.video_url,
        video_provider: lesson.video_provider,
        title_en: lesson.title_en,
        title_ar: lesson.title_ar,
        duration_seconds: lesson.duration_seconds,
        access_reason: "free_preview",
      });
    }

    // Check active subscription (any plan tier)
    const { data: subs } = await admin
      .from("student_subscriptions")
      .select("id, plan_id, status, expires_at, subscription_plans:plan_id(tier, max_courses, max_devices)")
      .eq("student_user_id", user.id)
      .eq("status", "active")
      .order("expires_at", { ascending: false });

    const activeSub = (subs ?? []).find((s: any) => !s.expires_at || new Date(s.expires_at) > new Date());

    // Check direct course enrollment (one-time purchase)
    const { data: enrollment } = await admin
      .from("course_enrollments")
      .select("id, status")
      .eq("course_id", lesson.course_id)
      .eq("student_user_id", user.id)
      .in("status", ["active", "completed"])
      .maybeSingle();

    let accessReason: string | null = null;
    let maxDevices: number | null = null;

    if (enrollment) {
      accessReason = "course_enrollment";
    } else if (activeSub) {
      const plan: any = activeSub.subscription_plans;
      maxDevices = plan?.max_devices ?? null;

      // Basic plan: limited to N courses — verify this course is in their allowed set
      // We allow any course for now if max_courses is null (Pro/VIP). For Basic, we check
      // course_enrollments OR a separate allowed_courses table (future). For now, Basic = enrollment-gated.
      if (plan?.max_courses != null) {
        // Basic tier — must have explicit enrollment for this course
        await log("denied_no_subscription", user.id, user.email ?? null, lesson.id, lesson.course_id, body.device_fingerprint ?? null, { reason: "basic_plan_requires_enrollment" });
        return json({ error: "Your plan does not include this course. Please enroll or upgrade.", code: "course_not_in_plan" }, 403);
      }
      accessReason = `subscription_${plan?.tier ?? "unknown"}`;
    } else {
      await log("denied_no_subscription", user.id, user.email ?? null, lesson.id, lesson.course_id, body.device_fingerprint ?? null);
      return json({ error: "Active subscription or enrollment required", code: "no_access" }, 403);
    }

    // Device limit enforcement (only for subscription-based access)
    if (activeSub && maxDevices && body.device_fingerprint) {
      const { data: devices } = await admin
        .from("subscription_devices")
        .select("id, device_fingerprint, is_active")
        .eq("subscription_id", activeSub.id)
        .eq("is_active", true);

      const known = (devices ?? []).find((d: any) => d.device_fingerprint === body.device_fingerprint);
      if (!known) {
        if ((devices?.length ?? 0) >= maxDevices) {
          await log("denied_device_limit", user.id, user.email ?? null, lesson.id, lesson.course_id, body.device_fingerprint, { active_devices: devices?.length, max: maxDevices });
          return json({ error: `Device limit reached (${maxDevices}). Sign out from another device first.`, code: "device_limit" }, 403);
        }
        // Register new device
        await admin.from("subscription_devices").insert({
          subscription_id: activeSub.id,
          user_id: user.id,
          device_fingerprint: body.device_fingerprint,
          user_agent: userAgent,
          last_ip: ip,
          is_active: true,
        });
      } else {
        // Update last seen
        await admin
          .from("subscription_devices")
          .update({ last_seen_at: new Date().toISOString(), last_ip: ip })
          .eq("id", known.id);
      }
    }

    await log("granted", user.id, user.email ?? null, lesson.id, lesson.course_id, body.device_fingerprint ?? null, { reason: accessReason });

    return json({
      video_url: lesson.video_url,
      video_provider: lesson.video_provider,
      title_en: lesson.title_en,
      title_ar: lesson.title_ar,
      duration_seconds: lesson.duration_seconds,
      access_reason: accessReason,
    });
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
