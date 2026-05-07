import { useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { AppRole } from "@/lib/user-access";
import { Loader2 } from "lucide-react";

type GuardKind = "admin" | "team" | "instructor" | "client" | "student" | "any";

interface Props {
  kind: GuardKind;
  children: ReactNode;
}

/**
 * Server-trusted route guard.
 * - admin: requires user_roles.role = 'admin'
 * - team: requires team_members row OR admin
 * - instructor: requires team_members.is_instructor = true OR admin
 * - client: requires authenticated user (any role)
 * - student: requires authenticated user (any role) — student access is per-course (RLS handles data)
 * - any: any authenticated user
 *
 * Data-level access is still enforced by RLS — this guard only hides the UI.
 */
export function RouteGuard({ kind, children }: Props) {
  const location = useLocation();
  const [state, setState] = useState<{
    loading: boolean;
    allowed: boolean;
    authed: boolean;
  }>({ loading: true, allowed: false, authed: false });

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      const uid = sess.session?.user.id ?? null;
      if (!uid) {
        if (mounted) setState({ loading: false, allowed: false, authed: false });
        return;
      }

      const { data: roleRows } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", uid);
      const roles = ((roleRows ?? []).map((r) => r.role)) as AppRole[];
      const isAdmin = roles.includes("admin");

      let allowed = false;
      if (kind === "any" || kind === "client" || kind === "student") {
        allowed = true;
      } else if (kind === "admin") {
        allowed = isAdmin;
      } else if (kind === "team") {
        if (isAdmin) {
          allowed = true;
        } else {
          const { data: tm } = await supabase
            .from("team_members")
            .select("id")
            .eq("user_id", uid)
            .maybeSingle();
          allowed = !!tm;
        }
      } else if (kind === "instructor") {
        if (isAdmin) {
          allowed = true;
        } else {
          const { data: inst } = await supabase
            .from("instructors")
            .select("id")
            .eq("user_id", uid)
            .maybeSingle();
          allowed = !!inst;
        }
      }

      if (mounted) setState({ loading: false, allowed, authed: true });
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
        to={`/auth?redirect=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  if (!state.allowed) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
