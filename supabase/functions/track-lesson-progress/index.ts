// Updates a user's lesson progress (watched seconds, last position, percentage).
// Marks completed when watch_percentage >= 90 or explicitly flagged.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface Body {
  lesson_id: string;
  watched_seconds?: number;
  last_position_seconds?: number;
  watch_percentage?: number;
  mark_completed?: boolean;
}

const COMPLETION_THRESHOLD = 90;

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
    if (!user) return json({ error: "Unauthenticated" }, 401);

    const body = (await req.json()) as Body;
    if (!body?.lesson_id) return json({ error: "lesson_id required" }, 400);

    // Fetch lesson to get course_id
    const { data: lesson } = await admin
      .from("course_lessons")
      .select("id, course_id, is_free_preview")
      .eq("id", body.lesson_id)
      .maybeSingle();
    if (!lesson) return json({ error: "Lesson not found" }, 404);

    // Access gate: free preview OR active enrollment OR active subscription covering the course
    if (!lesson.is_free_preview) {
      const { data: enrollment } = await admin
        .from("course_enrollments")
        .select("id")
        .eq("course_id", lesson.course_id)
        .eq("student_user_id", user.id)
        .in("status", ["active", "completed"])
        .maybeSingle();

      let hasAccess = !!enrollment;
      if (!hasAccess) {
        const { data: subs } = await admin
          .from("student_subscriptions")
          .select("id, expires_at, status, subscription_plans:plan_id(max_courses)")
          .eq("student_user_id", user.id)
          .eq("status", "active");
        const activeSub = (subs ?? []).find(
          (s: any) => !s.expires_at || new Date(s.expires_at) > new Date(),
        );
        // Subscription grants access only if plan has no per-course cap (unlimited tier)
        if (activeSub && (activeSub as any).subscription_plans?.max_courses == null) {
          hasAccess = true;
        }
      }

      if (!hasAccess) {
        return json({ error: "Active enrollment or subscription required", code: "no_access" }, 403);
      }
    }

    const watched = Math.max(0, Math.floor(body.watched_seconds ?? 0));
    const position = Math.max(0, Math.floor(body.last_position_seconds ?? 0));
    const totalSec = Math.max(0, Math.floor(body.total_seconds ?? 0));
    let pct = Math.min(100, Math.max(0, Number(body.watch_percentage ?? 0)));
    if (!pct && totalSec > 0) {
      pct = Math.min(100, Math.round((watched / totalSec) * 100));
    }
    const shouldComplete = body.mark_completed === true || pct >= COMPLETION_THRESHOLD;

    // Upsert
    const { data: existing } = await admin
      .from("lesson_progress")
      .select("id, watched_seconds, last_position_seconds, watch_percentage, completed_at")
      .eq("user_id", user.id)
      .eq("lesson_id", body.lesson_id)
      .maybeSingle();

    const now = new Date().toISOString();
    const finalWatched = Math.max(watched, existing?.watched_seconds ?? 0);
    const finalPct = Math.max(pct, Number(existing?.watch_percentage ?? 0));
    const completedAt = existing?.completed_at ?? (shouldComplete ? now : null);

    const payload: Record<string, unknown> = {
      user_id: user.id,
      lesson_id: body.lesson_id,
      course_id: lesson.course_id,
      watched_seconds: finalWatched,
      last_position_seconds: position,
      watch_percentage: finalPct,
      last_watched_at: now,
    };
    if (completedAt) payload.completed_at = completedAt;

    if (existing) {
      const { error } = await admin.from("lesson_progress").update(payload).eq("id", existing.id);
      if (error) throw error;
    } else {
      const { error } = await admin.from("lesson_progress").insert(payload);
      if (error) throw error;
    }

    return json({
      ok: true,
      completed: !!completedAt,
      progress: {
        watched_seconds: finalWatched,
        last_position_seconds: position,
        watch_percentage: finalPct,
        completed_at: completedAt,
      },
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
