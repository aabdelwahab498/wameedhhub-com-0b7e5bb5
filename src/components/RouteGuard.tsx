import { useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getDefaultAppRoute, type AppRole } from "@/lib/user-access";
import { Loader2 } from "lucide-react";

type GuardKind = "admin" | "team" | "instructor" | "client" | "student" | "any";

interface Props {
  kind: GuardKind;
  children: ReactNode;
}

/**
 * Server-trusted route guard.
 * - admin: requires user_roles.role = 'admin'
 * - team:  admin OR a member of any team
 * - instructor: admin OR has an instructors row
 * - client: NORMAL clients only — admins/team/instructors are redirected to their own dashboard
 * - student: any authenticated user (per-course access enforced by RLS on data)
 * - any: any authenticated user
 *
 * Important: this only hides UI. Data access is enforced by RLS on every table.
 */
export function RouteGuard({ kind, children }: Props) {
  const location = useLocation();
  const [state, setState] = useState<{
    loading: boolean;
    allowed: boolean;
    authed: boolean;
    redirectTo: string | null;
  }>({ loading: true, allowed: false, authed: false, redirectTo: null });

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      const uid = sess.session?.user.id ?? null;
      if (!uid) {
        if (mounted) setState({ loading: false, allowed: false, authed: false, redirectTo: null });
        return;
      }

      const { data: roleRows } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", uid);
      const roles = ((roleRows ?? []).map((r) => r.role)) as AppRole[];
      const isAdmin = roles.includes("admin");
      const isTeam = roles.includes("team_member");
      const isInstructor = roles.includes("instructor");

      let allowed = false;
      let redirectTo: string | null = null;

      if (kind === "any" || kind === "student") {
        allowed = true;
      } else if (kind === "admin") {
        allowed = isAdmin;
      } else if (kind === "team") {
        if (isAdmin || isTeam) {
          allowed = true;
        } else {
          // Fallback: legacy check via team_members table for users not yet in user_roles
          const { data: tm } = await supabase
            .from("team_members")
            .select("id")
            .eq("user_id", uid)
            .maybeSingle();
          allowed = !!tm;
        }
      } else if (kind === "instructor") {
        if (isAdmin || isInstructor) {
          allowed = true;
        } else {
          const { data: inst } = await supabase
            .from("instructors")
            .select("id")
            .eq("user_id", uid)
            .maybeSingle();
          allowed = !!inst;
        }
      } else if (kind === "client") {
        // Clients-only area. Privileged roles must use their own dashboard.
        if (isAdmin || isTeam || isInstructor) {
          allowed = false;
          try {
            redirectTo = await getDefaultAppRoute(uid);
          } catch {
            redirectTo = "/";
          }
        } else {
          allowed = true;
        }
      }

      if (mounted) setState({ loading: false, allowed, authed: true, redirectTo });
    })();
    return () => {
      mounted = false;
    };
  }, [kind]);

  if (state.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!state.authed) {
    return (
      <Navigate
        to={`/auth?returnTo=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  if (!state.allowed) {
    // Authed but not allowed → redirect to friendly Unauthorized page
    // unless guard already computed a smarter target (e.g. client→admin's home).
    return <Navigate to={state.redirectTo || "/unauthorized"} replace />;
  }

  return <>{children}</>;
}
