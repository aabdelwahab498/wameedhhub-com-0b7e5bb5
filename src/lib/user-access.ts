import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "client" | "team_member";

export async function getUserRoles(userId: string): Promise<AppRole[]> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);

  if (error) {
    throw error;
  }

  return (data ?? []).map((item) => item.role as AppRole);
}

export async function getDefaultAppRoute(userId: string): Promise<"/admin" | "/team" | "/client"> {
  const roles = await getUserRoles(userId);

  if (roles.includes("admin")) return "/admin";
  if (roles.includes("team_member")) return "/team";
  return "/client";
}