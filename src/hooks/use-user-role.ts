import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { AppRole } from "@/lib/user-access";

interface UserRoleState {
  loading: boolean;
  userId: string | null;
  roles: AppRole[];
  isAdmin: boolean;
  isTeamMember: boolean;
}

/**
 * Lightweight hook that resolves the current user's roles.
 * Used to gate UI features (e.g. hide admin-only controls from team members).
 */
export function useUserRole(): UserRoleState {
  const [state, setState] = useState<UserRoleState>({
    loading: true,
    userId: null,
    roles: [],
    isAdmin: false,
    isTeamMember: false,
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data: sess } = await supabase.auth.getSession();
      const uid = sess.session?.user.id ?? null;
      if (!uid) {
        if (mounted) setState({ loading: false, userId: null, roles: [], isAdmin: false, isTeamMember: false });
        return;
      }
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", uid);
      const roles = ((data ?? []).map((r) => r.role)) as AppRole[];

      // Also count team membership as "team_member" capability
      let isTeam = roles.includes("team_member");
      if (!isTeam) {
        const { count } = await supabase
          .from("team_members")
          .select("*", { count: "exact", head: true })
          .eq("user_id", uid);
        isTeam = (count ?? 0) > 0;
      }

      if (!mounted) return;
      setState({
        loading: false,
        userId: uid,
        roles,
        isAdmin: roles.includes("admin"),
        isTeamMember: isTeam,
      });
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return state;
}
