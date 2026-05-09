import { supabase } from "@/integrations/supabase/client";

// Mirrors the public.app_role enum in the database. Keep in sync with migrations.
export type AppRole = "admin" | "client" | "team_member" | "instructor";

export type AppRoute = "/admin" | "/team" | "/instructor" | "/client";

export async function getUserRoles(userId: string): Promise<AppRole[]> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);

  if (error) throw error;
  return (data ?? []).map((r) => r.role as AppRole);
}

/**
 * Resolve the home route for a user based on their highest-privilege role.
 * Priority: admin > team_member > instructor > client (default).
 */
export async function getDefaultAppRoute(userId: string): Promise<AppRoute> {
  let roles: AppRole[] = [];
  try {
    roles = await getUserRoles(userId);
  } catch {
    return "/client";
  }
  if (roles.includes("admin")) return "/admin";
  if (roles.includes("team_member")) return "/team";
  if (roles.includes("instructor")) return "/instructor";
  return "/client";
}

/**
 * Quick role check helper — pure client-side hint only. Server enforces RLS.
 */
export async function userHasRole(userId: string, role: AppRole): Promise<boolean> {
  const roles = await getUserRoles(userId);
  return roles.includes(role);
}
