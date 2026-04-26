import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Shield, User as UserIcon } from "lucide-react";
import { toast } from "sonner";

type AppRole = "admin" | "client";

interface RoleRow { id: string; user_id: string; role: AppRole; created_at: string; }

export default function AdminUsers() {
  const [rows, setRows] = useState<RoleRow[]>([]);
  const [me, setMe] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data: sess } = await supabase.auth.getSession();
    setMe(sess.session?.user.id ?? null);
    const { data, error } = await supabase.from("user_roles").select("*").order("created_at", { ascending: false });
    if (error) return toast.error(error.message);
    setRows((data ?? []) as RoleRow[]);
  };

  // Note: we cannot query auth.users from the client; show user IDs only.
  // Aggregate roles by user_id for display.
  const userMap = new Map<string, AppRole[]>();
  for (const r of rows) {
    const arr = userMap.get(r.user_id) ?? [];
    arr.push(r.role);
    userMap.set(r.user_id, arr);
  }

  return (
    <AdminLayout title="Users & Roles" description="Manage who can access the admin dashboard.">
      <div className="rounded-2xl bg-card border border-border p-6 shadow-card mb-6">
        <h3 className="font-bold mb-2 flex items-center gap-2"><Shield className="h-4 w-4" /> Permissions model</h3>
        <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-5">
          <li><strong>Admin</strong> — full access to leads, funnels, services, payments, settings.</li>
          <li><strong>Client</strong> — default role for new signups. No admin access.</li>
        </ul>
        <p className="text-xs text-muted-foreground mt-3">
          To promote a user to admin, ask them to sign up first, then update their role here.
        </p>
      </div>

      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User ID</TableHead>
              <TableHead>Roles</TableHead>
              <TableHead>You?</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from(userMap.entries()).length === 0 ? (
              <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                <UserIcon className="h-10 w-10 mx-auto mb-2 opacity-60" />No users.
              </TableCell></TableRow>
            ) : Array.from(userMap.entries()).map(([uid, roles]) => (
              <TableRow key={uid}>
                <TableCell className="font-mono text-xs">{uid.slice(0, 8)}…{uid.slice(-4)}</TableCell>
                <TableCell>
                  <div className="flex gap-1.5 flex-wrap">
                    {roles.map((r) => (
                      <Badge key={r} variant={r === "admin" ? "default" : "secondary"}>{r}</Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell>{uid === me && <Badge variant="outline">You</Badge>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </AdminLayout>
  );
}
