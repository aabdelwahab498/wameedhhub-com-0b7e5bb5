// Manage team members (admin-only):
// - action "invite":  send activation email
// - action "create":  create user manually with a password
// - action "delete":  fully delete the user (auth + profile + wallets + roles)
// - action "update_email":  change a user's auth email

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type Role = "admin" | "team_member" | "client";

function renderInviteEmail(params: {
  siteName: string;
  siteUrl: string;
  confirmationUrl: string;
}) {
  const { siteName, siteUrl, confirmationUrl } = params;

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
  <body style="margin:0;background:#ffffff;font-family:Arial,sans-serif;color:#000000;">
    <div style="padding:20px 25px;max-width:560px;margin:0 auto;">
      <h1 style="font-size:22px;font-weight:700;margin:0 0 20px;">You've been invited</h1>
      <p style="font-size:14px;color:#55575d;line-height:1.5;margin:0 0 25px;">
        You've been invited to join
        <a href="${siteUrl}" style="color:inherit;text-decoration:underline;"><strong>${siteName}</strong></a>.
        Click the button below to accept the invitation and create your account.
      </p>
      <p style="margin:0 0 25px;">
        <a href="${confirmationUrl}" style="display:inline-block;background:#000000;color:#ffffff;font-size:14px;border-radius:8px;padding:12px 20px;text-decoration:none;">
          Accept Invitation
        </a>
      </p>
      <p style="font-size:12px;color:#999999;margin:30px 0 0;">
        If you weren't expecting this invitation, you can safely ignore this email.
      </p>
    </div>
  </body>
</html>`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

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
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: corsHeaders,
      });
    }
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: rolesData } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userRes.user.id);
    const isAdmin = (rolesData ?? []).some((r) => r.role === "admin");
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Admins only" }), {
        status: 403,
        headers: corsHeaders,
      });
    }

    const performerEmail = userRes.user.email ?? null;
    const logAudit = async (
      action: string,
      target_user_id: string | null,
      target_email: string | null,
      details: Record<string, unknown> = {},
    ) => {
      try {
        await admin.from("team_member_audit_log").insert({
          target_user_id,
          target_email,
          action,
          performed_by: userRes.user!.id,
          performed_by_email: performerEmail,
          details,
        });
      } catch (_) {
        /* never block on audit */
      }
    };

    const body = await req.json().catch(() => ({}));
    const action: string = body.action ?? "invite";

    // ---- DELETE -------------------------------------------------------------
    if (action === "delete") {
      const target = String(body.user_id ?? "").trim();
      if (!target) {
        return new Response(JSON.stringify({ error: "user_id required" }), {
          status: 400,
          headers: corsHeaders,
        });
      }
      if (target === userRes.user.id) {
        return new Response(
          JSON.stringify({ error: "You cannot delete yourself" }),
          { status: 400, headers: corsHeaders },
        );
      }
      // Snapshot before delete (for audit)
      let snapshot: Record<string, unknown> = {};
      try {
        const { data: prof } = await admin
          .from("team_member_profiles")
          .select("*")
          .eq("user_id", target)
          .maybeSingle();
        const { data: walletsData } = await admin
          .from("team_member_wallets")
          .select("id, wallet_type, last_four, is_primary")
          .eq("user_id", target);
        const { data: rolesSnap } = await admin
          .from("user_roles")
          .select("role")
          .eq("user_id", target);
        const { data: targetUser } = await admin.auth.admin.getUserById(target);
        snapshot = {
          email: targetUser?.user?.email ?? null,
          profile: prof ?? null,
          wallets: walletsData ?? [],
          roles: (rolesSnap ?? []).map((r) => r.role),
        };
      } catch (_) {
        /* ignore */
      }

      await admin.from("team_member_wallets").delete().eq("user_id", target);
      await admin.from("team_member_profiles").delete().eq("user_id", target);
      await admin.from("user_roles").delete().eq("user_id", target);
      const { error: delErr } = await admin.auth.admin.deleteUser(target);
      if (delErr) {
        return new Response(JSON.stringify({ error: delErr.message }), {
          status: 400,
          headers: corsHeaders,
        });
      }
      await logAudit(
        "delete_member",
        target,
        (snapshot.email as string) ?? null,
        { snapshot },
      );
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ---- UPDATE EMAIL -------------------------------------------------------
    if (action === "update_email") {
      const target = String(body.user_id ?? "").trim();
      const newEmail = String(body.email ?? "")
        .trim()
        .toLowerCase();
      if (!target || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        return new Response(JSON.stringify({ error: "Invalid input" }), {
          status: 400,
          headers: corsHeaders,
        });
      }
      const { data: prevUser } = await admin.auth.admin.getUserById(target);
      const oldEmail = prevUser?.user?.email ?? null;
      const { error: upErr } = await admin.auth.admin.updateUserById(target, {
        email: newEmail,
        email_confirm: true,
      });
      if (upErr) {
        return new Response(JSON.stringify({ error: upErr.message }), {
          status: 400,
          headers: corsHeaders,
        });
      }
      await admin
        .from("team_member_profiles")
        .update({ gmail: newEmail })
        .eq("user_id", target);
      await logAudit("update_email", target, newEmail, {
        old_email: oldEmail,
        new_email: newEmail,
      });
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ---- INVITE / CREATE ----------------------------------------------------
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    const fullName = body.full_name ? String(body.full_name).trim() : null;
    const phone = body.phone ? String(body.phone).trim() : null;
    const whatsapp = body.whatsapp ? String(body.whatsapp).trim() : null;
    const password: string | null = body.password
      ? String(body.password)
      : null;
    const roles: Role[] =
      Array.isArray(body.roles) && body.roles.length
        ? (body.roles as Role[]).filter(
            (r) => r === "admin" || r === "team_member",
          )
        : ["team_member"];

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: "Invalid email" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // Check if user already exists
    const { data: existingList } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    const existing = existingList?.users.find(
      (u) => u.email?.toLowerCase() === email,
    );

    let userId: string;
    let createdNew = false;
    const origin = req.headers.get("origin") ?? "https://wameedhhub.com";
    const redirectTo = `${origin}/team/profile?welcome=1`;

    const sendManualInvite = async (targetEmail: string) => {
      const { data: linkData, error: linkErr } =
        await admin.auth.admin.generateLink({
          type: "invite",
          email: targetEmail,
          options: {
            redirectTo,
            data: { full_name: fullName, invited_as: "team_member" },
          },
        });

      if (linkErr || !linkData?.properties?.action_link || !linkData?.user) {
        return {
          error: linkErr?.message ?? "Failed to generate invite link",
          userId: null as string | null,
        };
      }

      const html = renderInviteEmail({
        siteName: "wameedhhub-com",
        siteUrl: origin,
        confirmationUrl: linkData.properties.action_link,
      });

      const text = [
        `You've been invited to join wameedhhub-com.`,
        `Accept the invitation and create your account: ${linkData.properties.action_link}`,
      ].join("\n\n");

      const messageId = crypto.randomUUID();

      await admin.from("email_send_log").insert({
        message_id: messageId,
        template_name: "invite",
        recipient_email: targetEmail,
        status: "pending",
      });

      const { error: enqueueError } = await admin.rpc("enqueue_email", {
        queue_name: "auth_emails",
        payload: {
          run_id: crypto.randomUUID(),
          message_id: messageId,
          to: targetEmail,
          from: "wameedhhub-com <noreply@wameedhhub.com>",
          sender_domain: "notify.wameedhhub.com",
          subject: "You've been invited",
          html,
          text,
          purpose: "transactional",
          label: "invite",
          queued_at: new Date().toISOString(),
        },
      });

      if (enqueueError) {
        await admin.from("email_send_log").insert({
          message_id: messageId,
          template_name: "invite",
          recipient_email: targetEmail,
          status: "failed",
          error_message: "Failed to enqueue invite email",
        });
        return {
          error: "Failed to enqueue invite email",
          userId: null as string | null,
        };
      }

      return { error: null, userId: linkData.user.id };
    };

    if (existing) {
      userId = existing.id;
      if (password && password.length >= 6) {
        await admin.auth.admin.updateUserById(userId, {
          password,
          email_confirm: true,
        });
      }
      // If invite action and user not yet confirmed, resend invite email
      if (action === "invite" && !existing.email_confirmed_at) {
        const resendResult = await sendManualInvite(email);
        if (resendResult.error) {
          return new Response(JSON.stringify({ error: resendResult.error }), {
            status: 400,
            headers: corsHeaders,
          });
        }
      }
    } else if (action === "create") {
      if (!password || password.length < 6) {
        return new Response(
          JSON.stringify({ error: "Password must be at least 6 characters" }),
          {
            status: 400,
            headers: corsHeaders,
          },
        );
      }
      const { data: created, error: createErr } =
        await admin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: fullName, created_by_admin: true },
        });
      if (createErr || !created?.user) {
        return new Response(
          JSON.stringify({ error: createErr?.message ?? "Failed to create" }),
          {
            status: 400,
            headers: corsHeaders,
          },
        );
      }
      userId = created.user.id;
      createdNew = true;
    } else {
      const origin = req.headers.get("origin") ?? "https://wameedhhub.com";
      const redirectTo = `${origin}/team/profile?welcome=1`;

      const sendManualInvite = async (targetEmail: string) => {
        const { data: linkData, error: linkErr } =
          await admin.auth.admin.generateLink({
            type: "invite",
            email: targetEmail,
            options: {
              redirectTo,
              data: { full_name: fullName, invited_as: "team_member" },
            },
          });

        if (linkErr || !linkData?.properties?.action_link || !linkData?.user) {
          return {
            error: linkErr?.message ?? "Failed to generate invite link",
            userId: null as string | null,
          };
        }

        const html = renderInviteEmail({
          siteName: "wameedhhub-com",
          siteUrl: origin,
          confirmationUrl: linkData.properties.action_link,
        });

        const text = [
          `You've been invited to join wameedhhub-com.`,
          `Accept the invitation and create your account: ${linkData.properties.action_link}`,
        ].join("\n\n");

        const messageId = crypto.randomUUID();

        await admin.from("email_send_log").insert({
          message_id: messageId,
          template_name: "invite",
          recipient_email: targetEmail,
          status: "pending",
        });

        const { error: enqueueError } = await admin.rpc("enqueue_email", {
          queue_name: "auth_emails",
          payload: {
            run_id: crypto.randomUUID(),
            message_id: messageId,
            to: targetEmail,
            from: "wameedhhub-com <noreply@wameedhhub.com>",
            sender_domain: "notify.wameedhhub.com",
            subject: "You've been invited",
            html,
            text,
            purpose: "transactional",
            label: "invite",
            queued_at: new Date().toISOString(),
          },
        });

        if (enqueueError) {
          await admin.from("email_send_log").insert({
            message_id: messageId,
            template_name: "invite",
            recipient_email: targetEmail,
            status: "failed",
            error_message: "Failed to enqueue invite email",
          });
          return {
            error: "Failed to enqueue invite email",
            userId: null as string | null,
          };
        }

        return { error: null, userId: linkData.user.id };
      };

      if (existing && !existing.email_confirmed_at) {
        userId = existing.id;
        const resendResult = await sendManualInvite(email);
        if (resendResult.error) {
          return new Response(JSON.stringify({ error: resendResult.error }), {
            status: 400,
            headers: corsHeaders,
          });
        }
        createdNew = false;
      } else {
        const { data: invited, error: inviteErr } =
          await admin.auth.admin.inviteUserByEmail(email, {
            redirectTo,
            data: { full_name: fullName, invited_as: "team_member" },
          });
        if (inviteErr || !invited?.user) {
          return new Response(
            JSON.stringify({ error: inviteErr?.message ?? "Failed to invite" }),
            {
              status: 400,
              headers: corsHeaders,
            },
          );
        }
        userId = invited.user.id;
        createdNew = true;
      }
    }

    // Assign requested roles (idempotent)
    for (const role of roles) {
      await admin
        .from("user_roles")
        .upsert({ user_id: userId, role }, { onConflict: "user_id,role" });
    }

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
      { onConflict: "user_id" },
    );

    // Audit log entry
    const auditAction = createdNew
      ? action === "create"
        ? "create_member"
        : "invite_member"
      : password
        ? "reset_password"
        : "update_member";
    await logAudit(auditAction, userId, email, {
      full_name: fullName,
      phone,
      whatsapp,
      roles,
      created_new: createdNew,
      password_set: !!password,
    });

    return new Response(
      JSON.stringify({ ok: true, user_id: userId, created_new: createdNew }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: String((e as Error).message ?? e) }),
      {
        status: 500,
        headers: corsHeaders,
      },
    );
  }
});
