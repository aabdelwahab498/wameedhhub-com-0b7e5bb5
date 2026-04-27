import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Shield, UserPlus, Users as UsersIcon, Mail, Phone, MessageCircle, Trash2, Wallet, ShieldCheck, Pencil } from "lucide-react";
import { toast } from "sonner";
import { TeamMemberWallets } from "@/components/team/TeamMemberWallets";

type AppRole = "admin" | "client" | "team_member";

interface MemberRow {
  user_id: string;
  email: string;
  roles: AppRole[];
  full_name: string | null;
  gmail: string | null;
  phone: string | null;
  whatsapp: string | null;
  active: boolean;
  wallet_count: number;
  created_at: string;
}

export default function AdminUsers() {
  const { lang } = useI18n();
  const t = (ar: string, en: string) => (lang === "ar" ? ar : en);

  const [rows, setRows] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<string | null>(null);

  // Invite dialog
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: "", full_name: "", phone: "", whatsapp: "" });

  // Edit profile dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<MemberRow | null>(null);
  const [editForm, setEditForm] = useState({ full_name: "", phone: "", whatsapp: "", active: true });

  // Wallets dialog
  const [walletsOpen, setWalletsOpen] = useState(false);
  const [walletUserId, setWalletUserId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    const { data: sess } = await supabase.auth.getSession();
    setMe(sess.session?.user.id ?? null);
    const { data, error } = await supabase.rpc("admin_list_team_members");
    if (error) { toast.error(error.message); setLoading(false); return; }
    setRows((data ?? []) as MemberRow[]);
    setLoading(false);
  };

  const handleInvite = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteForm.email.trim())) {
      return toast.error(t("بريد إلكتروني غير صالح", "Invalid email"));
    }
    setInviting(true);
    const { data, error } = await supabase.functions.invoke("invite-team-member", {
      body: {
        email: inviteForm.email.trim(),
        full_name: inviteForm.full_name || null,
        phone: inviteForm.phone || null,
        whatsapp: inviteForm.whatsapp || null,
      },
    });
    setInviting(false);
    if (error || (data as { error?: string })?.error) {
      return toast.error(error?.message ?? (data as { error?: string }).error ?? "Failed");
    }
    toast.success(t("تم إرسال الدعوة بالإيميل ✉️", "Invitation sent ✉️"));
    setInviteOpen(false);
    setInviteForm({ email: "", full_name: "", phone: "", whatsapp: "" });
    load();
  };

  const openEdit = (m: MemberRow) => {
    setEditing(m);
    setEditForm({
      full_name: m.full_name ?? "",
      phone: m.phone ?? "",
      whatsapp: m.whatsapp ?? "",
      active: m.active,
    });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editing) return;
    const { error } = await supabase.from("team_member_profiles").upsert(
      {
        user_id: editing.user_id,
        gmail: editing.gmail ?? editing.email,
        full_name: editForm.full_name || null,
        phone: editForm.phone || null,
        whatsapp: editForm.whatsapp || null,
        active: editForm.active,
      },
      { onConflict: "user_id" }
    );
    if (error) return toast.error(error.message);
    toast.success(t("تم التحديث", "Updated"));
    setEditOpen(false);
    setEditing(null);
    load();
  };

  const toggleRole = async (userId: string, role: AppRole, grant: boolean) => {
    if (userId === me && role === "admin" && !grant) {
      return toast.error(t("لا يمكنك إزالة صلاحية الأدمن من نفسك", "You can't remove admin from yourself"));
    }
    const { error } = await supabase.rpc("admin_set_user_role", {
      _user_id: userId, _role: role, _grant: grant,
    });
    if (error) return toast.error(error.message);
    toast.success(t("تم التحديث", "Updated"));
    load();
  };

  const removeMember = async (m: MemberRow) => {
    if (!confirm(t(`هل تريد حذف ${m.email} من فريق العمل؟ (لن يحذف حسابه)`, `Remove ${m.email} from the team?`))) return;
    // Remove team_member role and delete profile + wallets via cascade-like manual cleanup
    await supabase.rpc("admin_set_user_role", { _user_id: m.user_id, _role: "team_member", _grant: false });
    await supabase.from("team_member_wallets").delete().eq("user_id", m.user_id);
    await supabase.from("team_member_profiles").delete().eq("user_id", m.user_id);
    toast.success(t("تم الحذف", "Removed"));
    load();
  };

  const teamMembers = rows.filter((r) => r.roles.includes("team_member") || r.roles.includes("admin"));

  return (
    <AdminLayout
      title={t("إدارة الفريق والصلاحيات", "Team & Permissions")}
      description={t("إضافة الأعضاء، إدارة الصلاحيات، والمحافظ المالية المشفّرة", "Manage team members, roles, and encrypted payment wallets")}
      actions={
        <Button onClick={() => setInviteOpen(true)}>
          <UserPlus className="h-4 w-4" /> {t("دعوة عضو جديد", "Invite Member")}
        </Button>
      }
    >
      {/* Permissions guide */}
      <div className="rounded-2xl bg-card border border-border p-5 sm:p-6 shadow-card mb-6">
        <h3 className="font-bold mb-3 flex items-center gap-2">
          <Shield className="h-4 w-4" /> {t("شرح الصلاحيات", "Roles overview")}
        </h3>
        <ul className="text-sm text-muted-foreground space-y-1.5">
          <li>• <Badge variant="default">admin</Badge> {t("صلاحية كاملة على النظام", "Full system access")}</li>
          <li>• <Badge variant="secondary">team_member</Badge> {t("عضو فريق — تُسند له المهام والمشاريع", "Team member — receives projects and tasks")}</li>
          <li>• <Badge variant="outline">client</Badge> {t("عميل عادي — يطلب الخدمات فقط", "Regular client — requests services only")}</li>
        </ul>
        <p className="text-xs text-muted-foreground mt-3 flex items-start gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-500" />
          {t(
            "أرقام الحسابات والمحافظ المالية مخزنة بتشفير AES قوي ولا يمكن قراءتها إلا للأدمن أو صاحب الحساب نفسه.",
            "Account numbers are encrypted with strong AES and accessible only by the admin or the account owner."
          )}
        </p>
      </div>

      {/* Team members table */}
      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="font-bold flex items-center gap-2">
            <UsersIcon className="h-4 w-4" />
            {t("أعضاء الفريق", "Team Members")}
            <Badge variant="outline" className="ms-2">{teamMembers.length}</Badge>
          </h3>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("العضو", "Member")}</TableHead>
                <TableHead>{t("التواصل", "Contact")}</TableHead>
                <TableHead>{t("الصلاحيات", "Roles")}</TableHead>
                <TableHead>{t("المحافظ", "Wallets")}</TableHead>
                <TableHead>{t("الحالة", "Status")}</TableHead>
                <TableHead className="text-end">{t("إجراءات", "Actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">{t("جاري التحميل...", "Loading...")}</TableCell></TableRow>
              ) : teamMembers.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                  <UsersIcon className="h-10 w-10 mx-auto mb-2 opacity-60" />
                  {t("لا يوجد أعضاء فريق بعد. ابدأ بدعوة عضو جديد.", "No team members yet. Start by inviting one.")}
                </TableCell></TableRow>
              ) : teamMembers.map((m) => (
                <TableRow key={m.user_id}>
                  <TableCell>
                    <div className="font-semibold text-sm">{m.full_name || m.email.split("@")[0]}</div>
                    <div className="text-xs text-muted-foreground font-mono">{m.email}</div>
                    {m.user_id === me && <Badge variant="outline" className="mt-1 h-5 text-[10px]">{t("أنت", "You")}</Badge>}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-0.5 text-xs">
                      {m.gmail && <div className="flex items-center gap-1"><Mail className="h-3 w-3" /> {m.gmail}</div>}
                      {m.phone && <div className="flex items-center gap-1"><Phone className="h-3 w-3" /> {m.phone}</div>}
                      {m.whatsapp && <div className="flex items-center gap-1"><MessageCircle className="h-3 w-3 text-emerald-500" /> {m.whatsapp}</div>}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1.5">
                      <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <Switch
                          checked={m.roles.includes("admin")}
                          onCheckedChange={(v) => toggleRole(m.user_id, "admin", v)}
                          disabled={m.user_id === me}
                        />
                        Admin
                      </label>
                      <label className="flex items-center gap-2 text-xs cursor-pointer">
                        <Switch
                          checked={m.roles.includes("team_member")}
                          onCheckedChange={(v) => toggleRole(m.user_id, "team_member", v)}
                        />
                        Team
                      </label>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-mono">
                      <Wallet className="h-3 w-3 me-1" /> {m.wallet_count}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {m.active ? (
                      <Badge variant="default" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30">
                        {t("نشط", "Active")}
                      </Badge>
                    ) : (
                      <Badge variant="outline">{t("موقوف", "Inactive")}</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-end">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(m)} title={t("تعديل", "Edit")}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => { setWalletUserId(m.user_id); setWalletsOpen(true); }}>
                        <Wallet className="h-4 w-4" /> {t("المحافظ", "Wallets")}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => removeMember(m)} className="text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Invite Dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("دعوة عضو جديد", "Invite New Member")}</DialogTitle>
            <DialogDescription>
              {t("سيستلم العضو رابطًا على إيميله لتفعيل حسابه وإنشاء كلمة مرور.", "The member will receive an email link to activate their account.")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Gmail / {t("البريد الإلكتروني", "Email")} *</Label>
              <Input
                type="email"
                value={inviteForm.email}
                onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="member@gmail.com"
              />
            </div>
            <div>
              <Label>{t("الاسم الكامل", "Full Name")}</Label>
              <Input value={inviteForm.full_name} onChange={(e) => setInviteForm((f) => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div>
              <Label>{t("رقم الهاتف", "Phone")}</Label>
              <Input value={inviteForm.phone} onChange={(e) => setInviteForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div>
              <Label>{t("رقم واتساب", "WhatsApp")}</Label>
              <Input value={inviteForm.whatsapp} onChange={(e) => setInviteForm((f) => ({ ...f, whatsapp: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>{t("إلغاء", "Cancel")}</Button>
            <Button onClick={handleInvite} disabled={inviting}>
              {inviting ? t("جاري الإرسال...", "Sending...") : t("إرسال الدعوة", "Send Invite")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("تعديل بيانات العضو", "Edit Member")}</DialogTitle>
            <DialogDescription className="font-mono text-xs">{editing?.email}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("الاسم الكامل", "Full Name")}</Label>
              <Input value={editForm.full_name} onChange={(e) => setEditForm((f) => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div>
              <Label>{t("رقم الهاتف", "Phone")}</Label>
              <Input value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div>
              <Label>{t("رقم واتساب", "WhatsApp")}</Label>
              <Input value={editForm.whatsapp} onChange={(e) => setEditForm((f) => ({ ...f, whatsapp: e.target.value }))} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <Label className="cursor-pointer">{t("نشط", "Active")}</Label>
              <Switch checked={editForm.active} onCheckedChange={(v) => setEditForm((f) => ({ ...f, active: v }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>{t("إلغاء", "Cancel")}</Button>
            <Button onClick={saveEdit}>{t("حفظ", "Save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Wallets Dialog */}
      <Dialog open={walletsOpen} onOpenChange={setWalletsOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("المحافظ والحسابات المالية", "Payment Wallets")}</DialogTitle>
            <DialogDescription>
              {teamMembers.find((m) => m.user_id === walletUserId)?.email}
            </DialogDescription>
          </DialogHeader>
          {walletUserId && <TeamMemberWallets userId={walletUserId} isAdmin={true} lang={lang} />}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
