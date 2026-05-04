import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Strict PII / contact-leak patterns
const PATTERNS: { name: string; re: RegExp }[] = [
  { name: "email", re: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g },
  // International / local phone numbers (7+ consecutive digits, optionally with separators)
  { name: "phone", re: /(?:(?:\+|00)?\d[\d\s\-().]{6,}\d)/g },
  // Arabic-Indic digit phone numbers
  { name: "phone_ar", re: /[\u0660-\u0669\u06F0-\u06F9][\u0660-\u0669\u06F0-\u06F9\s\-().]{6,}/g },
  { name: "whatsapp", re: /\b(whats?app|واتس\s*اب|واتساب|wa\.me)\b/gi },
  { name: "telegram", re: /\b(telegram|تليجرام|تلغرام|t\.me)\b/gi },
  { name: "url", re: /\b((https?:\/\/|www\.)[^\s]+|[a-z0-9-]+\.(com|net|org|io|me|co|app|dev|ly)(\/[^\s]*)?)/gi },
  { name: "social", re: /\b(instagram|facebook|fb\.com|tiktok|snapchat|messenger|skype|zoom|discord|انستجرام|انستغرام|فيسبوك|تيك\s*توك|سناب)\b/gi },
  { name: "contact_intent", re: /(تواصل\s*(معي|خارج)|كلمني|اتصل\s*بي|رقمي|ايميلي|إيميلي|بريدي|outside\s+platform|contact\s+me\s+(on|at|via))/gi },
];

function detectLeak(text: string): string[] {
  const matched: string[] = [];
  for (const p of PATTERNS) {
    if (p.re.test(text)) matched.push(p.name);
    p.re.lastIndex = 0;
  }
  return matched;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: ce } = await userClient.auth.getClaims(token);
    if (ce || !claims?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const userId = claims.claims.sub as string;

    const body = await req.json().catch(() => ({}));
    const sessionId = String(body.session_id || "");
    const messageBody = String(body.body || "").trim();
    const attachmentUrl = body.attachment_url ? String(body.attachment_url) : null;
    const attachmentMime = body.attachment_mime ? String(body.attachment_mime) : null;

    if (!sessionId) {
      return new Response(JSON.stringify({ error: "session_id required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (!messageBody && !attachmentUrl) {
      return new Response(JSON.stringify({ error: "empty message" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (messageBody.length > 4000) {
      return new Response(JSON.stringify({ error: "message too long" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (attachmentMime && !["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"].includes(attachmentMime)) {
      return new Response(JSON.stringify({ error: "Only image attachments allowed" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // Load session and validate participant
    const { data: session, error: sErr } = await admin
      .from("chat_sessions")
      .select("id, student_user_id, instructor_id, status")
      .eq("id", sessionId)
      .maybeSingle();
    if (sErr || !session) {
      return new Response(JSON.stringify({ error: "session not found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (session.status !== "active") {
      return new Response(JSON.stringify({ error: "session is not active" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    let role: "student" | "instructor" | null = null;
    if (session.student_user_id === userId) role = "student";
    else {
      const { data: instr } = await admin.from("instructors").select("id").eq("user_id", userId).maybeSingle();
      if (instr?.id === session.instructor_id) role = "instructor";
    }
    if (!role) {
      return new Response(JSON.stringify({ error: "Not a participant" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // PII check (strict — block & reject)
    const matched = messageBody ? detectLeak(messageBody) : [];
    if (matched.length > 0) {
      // Audit + insert blocked record (but do NOT show it to the other side)
      await admin.from("chat_audit_log").insert({
        session_id: sessionId,
        sender_user_id: userId,
        sender_role: role,
        original_body: messageBody,
        reason: "Contact info / PII detected",
        matched_patterns: matched,
      });
      await admin.from("chat_messages").insert({
        session_id: sessionId,
        sender_user_id: userId,
        sender_role: role,
        body: "[blocked: contains contact information]",
        status: "blocked",
      });
      // Notify admins
      await admin.from("notifications").insert({
        type: "system",
        title: "🚨 Chat message blocked",
        body: `Possible contact-leak by ${role} • patterns: ${matched.join(", ")}`,
        link: "/admin/chat-monitor",
      });
      return new Response(
        JSON.stringify({
          error: "blocked",
          message: "تم حظر الرسالة لأنها تحتوي على معلومات تواصل خارج المنصة. الرجاء إعادة الصياغة.",
          matched,
        }),
        { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { data: msg, error: insErr } = await admin
      .from("chat_messages")
      .insert({
        session_id: sessionId,
        sender_user_id: userId,
        sender_role: role,
        body: messageBody || "[image]",
        status: "sent",
        attachment_url: attachmentUrl,
        attachment_mime: attachmentMime,
      })
      .select("*")
      .single();
    if (insErr) throw insErr;

    return new Response(JSON.stringify({ ok: true, message: msg }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e?.message || e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
