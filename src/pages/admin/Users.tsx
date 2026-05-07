import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Shield, UserPlus, Users as UsersIcon, Mail, Phone, MessageCircle, Trash2, Wallet, ShieldCheck, Pencil, KeyRound, History } from "lucide-react";
import { toast } from "sonner";
import { TeamMemberWallets } from "@/components/team/TeamMemberWallets";

interface AuditRow {
  id: string;
  target_user_id: string | null;
  target_email: string | null;
  action: string;
  performed_by_email: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

const logAudit = async (
  action: string,
  target_user_id: string | null,
  target_email: string | null,
  details: Record<string, unknown> = {}
) => {
  try {
    const { data: sess } = await supabase.auth.getSession();
    await (supabase.from("team_member_audit_log") as any).insert({
      target_user_id, target_email, action,
      performed_by: sess.session?.user.id ?? null,
      performed_by_email: sess.session?.user.email ?? null,
      details,
    });
  } catch (_) { /* never block */ }
};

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

  // Add dialog (tabs: invite | manual)
  const [addOpen, setAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<"invite" | "create">("invite");
  const [submitting, setSubmitting] = useState(false);
  const [addForm, setAddForm] = useState({
    email: "", full_name: "", phone: "", whatsapp: "",
    password: "", make_admin: false, make_team: true,
  });

  // Edit profile dialog
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<MemberRow | null>(null);
  const [editForm, setEditForm] = useState({
    full_name: "", phone: "", whatsapp: "", active: true,
    email: "", new_password: "",
  });

  // Wallets dialog
  const [walletsOpen, setWalletsOpen] = useState(false);
  const [walletUserId, setWalletUserId] = useState<string | null>(null);

  // Audit log dialog
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditRows, setAuditRows] = useState<AuditRow[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const openAudit = async (target?: string | null) => {
    setAuditOpen(true);
    setAuditLoading(true);
    let q = (supabase.from("team_member_audit_log") as any)
      .select("*").order("created_at", { ascending: false }).limit(200);
    if (target) q = q.eq("target_user_id", target);
    const { data } = await q;
    setAuditRows((data ?? []) as AuditRow[]);
    setAuditLoading(false);
  };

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

  const resetAddForm = () => setAddForm({
    email: "", full_name: "", phone: "", whatsapp: "",
    password: "", make_admin: false, make_team: true,
  });

  const handleAdd = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addForm.email.trim())) {
      return toast.error(t("بريد إلكتروني غير صالح", "Invalid email"));
    }
    if (addMode === "create" && addForm.password.length < 6) {
      return toast.error(t("كلمة المرور يجب أن تكون 6 أحرف على الأقل", "Password must be at least 6 characters"));
    }
    if (!addForm.make_admin && !addForm.make_team) {
      return toast.error(t("اختر صلاحية واحدة على الأقل", "Pick at least one role"));
    }

    const roles: AppRole[] = [];
    if (addForm.make_admin) roles.push("admin");
    if (addForm.make_team) roles.push("team_member");

    setSubmitting(true);
    const { data, error } = await supabase.functions.invoke("invite-team-member", {
      body: {
        action: addMode,
        email: addForm.email.trim(),
        full_name: addForm.full_name || null,
        phone: addForm.phone || null,
        whatsapp: addForm.whatsapp || null,
        password: addMode === "create" ? addForm.password : null,
        roles,
      },
    });
    setSubmitting(false);
    if (error || (data as { error?: string })?.error) {
      return toast.error(error?.message ?? (data as { error?: string }).error ?? "Failed");
    }
    toast.success(addMode === "create"
      ? t("تم إنشاء الحساب ✓", "Account created ✓")
      : t("تم إرسال الدعوة بالإيميل ✉️", "Invitation sent ✉️"));
    setAddOpen(false);
    resetAddForm();
    load();
  };

  const openEdit = (m: MemberRow) => {
    setEditing(m);
    setEditForm({
      full_name: m.full_name ?? "",
      phone: m.phone ?? "",
      whatsapp: m.whatsapp ?? "",
      active: m.active,
      email: m.email,
      new_password: "",
    });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from("team_member_profiles").upsert(
        {
          user_id: editing.user_id,
          gmail: editForm.email || editing.email,
          full_name: editForm.full_name || null,
          phone: editForm.phone || null,
          whatsapp: editForm.whatsapp || null,
          active: editForm.active,
        },
        { onConflict: "user_id" }
      );
      if (error) throw error;

      const profileChanges: Record<string, { from: unknown; to: unknown }> = {};
      const cmp = (k: string, oldV: unknown, newV: unknown) => {
        if ((oldV ?? "") !== (newV ?? "")) profileChanges[k] = { from: oldV ?? null, to: newV ?? null };
      };
      cmp("full_name", editing.full_name, editForm.full_name);
      cmp("phone", editing.phone, editForm.phone);
      cmp("whatsapp", editing.whatsapp, editForm.whatsapp);
      cmp("active", editing.active, editForm.active);
      if (Object.keys(profileChanges).length > 0) {
        await logAudit("update_profile", editing.user_id, editing.email, { changes: profileChanges });
      }

      // Email change
      if (editForm.email && editForm.email.toLowerCase() !== editing.email.toLowerCase()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email.trim())) {
          throw new Error(t("بريد إلكتروني غير صالح", "Invalid email"));
        }
        const { error: emailErr, data } = await supabase.functions.invoke("invite-team-member", {
          body: { action: "update_email", user_id: editing.user_id, email: editForm.email.trim() },
        });
        if (emailErr || (data as { error?: string })?.error) {
          throw new Error(emailErr?.message ?? (data as { error?: string }).error ?? "Email update failed");
        }
      }

      // Password change
      if (editForm.new_password) {
        if (editForm.new_password.length < 6) throw new Error(t("كلمة المرور يجب أن تكون 6 أحرف على الأقل", "Password must be at least 6 characters"));
        const { error: pwErr, data } = await supabase.functions.invoke("invite-team-member", {
          body: {
            action: "create",
            email: editForm.email || editing.email,
            password: editForm.new_password,
            full_name: editForm.full_name || null,
            phone: editForm.phone || null,
            whatsapp: editForm.whatsapp || null,
            roles: editing.roles.filter((r) => r !== "client"),
          },
        });
        if (pwErr || (data as { error?: string })?.error) {
          throw new Error(pwErr?.message ?? (data as { error?: string }).error ?? "Password update failed");
        }
      }

      toast.success(t("تم التحديث", "Updated"));
      setEditOpen(false);
      setEditing(null);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleRole = async (userId: string, role: AppRole, grant: boolean) => {
    if (userId === me && role === "admin" && !grant) {
      return toast.error(t("لا يمكنك إزالة صلاحية الأدمن من نفسك", "You can't remove admin from yourself"));
    }
    const { error } = await supabase.rpc("admin_set_user_role", {
      _user_id: userId, _role: role, _grant: grant,
    });
    if (error) return toast.error(error.message);
    const member = rows.find((r) => r.user_id === userId);
    await logAudit(grant ? "grant_role" : "revoke_role", userId, member?.email ?? null, { role });
    toast.success(t("تم التحديث", "Updated"));
    load();
  };

  const removeFromTeam = async (m: MemberRow) => {
    if (!confirm(t(`إزالة ${m.email} من الفريق فقط (الحساب يبقى موجود)؟`, `Remove ${m.email} from team only (keep account)?`))) return;
    await supabase.rpc("admin_set_user_role", { _user_id: m.user_id, _role: "team_member", _grant: false });
    await supabase.rpc("admin_set_user_role", { _user_id: m.user_id, _role: "admin", _grant: false });
    await supabase.from("team_member_wallets").delete().eq("user_id", m.user_id);
    await supabase.from("team_member_profiles").delete().eq("user_id", m.user_id);
    await logAudit("remove_from_team", m.user_id, m.email, { previous_roles: m.roles });
    toast.success(t("تمت الإزالة من الفريق", "Removed from team"));
    load();
  };

  const deleteAccount = async (m: MemberRow) => {
    if (m.user_id === me) {
      return toast.error(t("لا يمكنك حذف حسابك", "You can't delete yourself"));
    }
    const ok = confirm(t(
      `⚠️ حذف نهائي لحساب ${m.email} مع كل بياناته. لا يمكن التراجع. متابعة؟`,
      `⚠️ Permanently delete ${m.email} and all data. This cannot be undone. Continue?`
    ));
    if (!ok) return;
    const { data, error } = await supabase.functions.invoke("invite-team-member", {
      body: { action: "delete", user_id: m.user_id },
    });
    if (error || (data as { error?: string })?.error) {
      return toast.error(error?.message ?? (data as { error?: string }).error ?? "Failed");
    }
    toast.success(t("تم الحذف نهائيًا", "Permanently deleted"));
    load();
  };

  const teamMembers = rows.filter((r) => r.roles.includes("team_member") || r.roles.includes("admin"));

  return (
    <AdminLayout
      title={t("إدارة الفريق والصلاحيات", "Team & Permissions")}
      description={t("إضافة الأعضاء، إدارة الصلاحيات، والمحافظ المالية المشفّرة", "Manage team members, roles, and encrypted payment wallets")}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => openAudit()}>
            <History className="h-4 w-4" /> {t("سجل العمليات", "Audit Log")}
          </Button>
          <Button onClick={() => { resetAddForm(); setAddMode("invite"); setAddOpen(true); }}>
            <UserPlus className="h-4 w-4" /> {t("إضافة عضو", "Add Member")}
          </Button>
        </div>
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
                  {t("لا يوجد أعضاء فريق بعد. ابدأ بإضافة عضو جديد.", "No team members yet. Start by adding one.")}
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
                    <div className="flex items-center justify-end gap-1 flex-wrap">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(m)} title={t("تعديل", "Edit")}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => openAudit(m.user_id)} title={t("سجل العمليات", "History")}>
                        <History className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => { setWalletUserId(m.user_id); setWalletsOpen(true); }}>
                        <Wallet className="h-4 w-4" /> {t("المحافظ", "Wallets")}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeFromTeam(m)}
                        className="text-amber-600 dark:text-amber-400"
                        title={t("إزالة من الفريق", "Remove from team")}
                      >
                        <UsersIcon className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteAccount(m)}
                        className="text-destructive"
                        title={t("حذف نهائي", "Delete account")}
                        disabled={m.user_id === me}
                      >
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

      {/* Add Dialog (Invite or Manual) */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("إضافة عضو جديد", "Add New Member")}</DialogTitle>
          </DialogHeader>
          <Tabs value={addMode} onValueChange={(v) => setAddMode(v as "invite" | "create")}>
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="invite">{t("دعوة بالإيميل", "Email Invite")}</TabsTrigger>
              <TabsTrigger value="create">{t("إنشاء يدوي", "Manual Create")}</TabsTrigger>
            </TabsList>
            <TabsContent value="invite" className="text-xs text-muted-foreground pt-2">
              {t("سيستلم العضو رابطًا على إيميله لتفعيل حسابه وإنشاء كلمة مرور.", "The member will receive an email link to set up their password.")}
            </TabsContent>
            <TabsContent value="create" className="text-xs text-muted-foreground pt-2">
              {t("سيتم إنشاء الحساب فورًا بكلمة مرور تحددها أنت ومُفعّل بدون إيميل.", "Account is created immediately with the password you set, no email needed.")}
            </TabsContent>
          </Tabs>

          <div className="space-y-3 mt-2">
            <div>
              <Label>{t("البريد الإلكتروني", "Email")} *</Label>
              <Input
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="member@gmail.com"
              />
            </div>
            {addMode === "create" && (
              <div>
                <Label>{t("كلمة المرور", "Password")} *</Label>
                <Input
                  type="text"
                  value={addForm.password}
                  onChange={(e) => setAddForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="******"
                />
                <p className="text-[11px] text-muted-foreground mt-1">{t("6 أحرف على الأقل", "At least 6 characters")}</p>
              </div>
            )}
            <div>
              <Label>{t("الاسم الكامل", "Full Name")}</Label>
              <Input value={addForm.full_name} onChange={(e) => setAddForm((f) => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>{t("الهاتف", "Phone")}</Label>
                <Input value={addForm.phone} onChange={(e) => setAddForm((f) => ({ ...f, phone: e.target.value }))} />
              </div>
              <div>
                <Label>{t("واتساب", "WhatsApp")}</Label>
                <Input value={addForm.whatsapp} onChange={(e) => setAddForm((f) => ({ ...f, whatsapp: e.target.value }))} />
              </div>
            </div>
            <div className="rounded-lg border border-border p-3 space-y-2">
              <Label className="text-xs">{t("الصلاحيات", "Roles")}</Label>
              <div className="flex items-center justify-between">
                <span className="text-sm">Team Member</span>
                <Switch
                  checked={addForm.make_team}
                  onCheckedChange={(v) => setAddForm((f) => ({ ...f, make_team: v }))}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold flex items-center gap-1">
                  <Shield className="h-3.5 w-3.5 text-primary" /> Admin
                </span>
                <Switch
                  checked={addForm.make_admin}
                  onCheckedChange={(v) => setAddForm((f) => ({ ...f, make_admin: v }))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>{t("إلغاء", "Cancel")}</Button>
            <Button onClick={handleAdd} disabled={submitting}>
              {submitting
                ? t("جارٍ الحفظ...", "Saving...")
                : addMode === "create"
                  ? t("إنشاء الحساب", "Create Account")
                  : t("إرسال الدعوة", "Send Invite")}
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
              <Label className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {t("البريد الإلكتروني", "Email")}</Label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div>
              <Label>{t("الاسم الكامل", "Full Name")}</Label>
              <Input value={editForm.full_name} onChange={(e) => setEditForm((f) => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>{t("الهاتف", "Phone")}</Label>
                <Input value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} />
              </div>
              <div>
                <Label>{t("واتساب", "WhatsApp")}</Label>
                <Input value={editForm.whatsapp} onChange={(e) => setEditForm((f) => ({ ...f, whatsapp: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="flex items-center gap-1"><KeyRound className="h-3.5 w-3.5" /> {t("كلمة مرور جديدة (اختياري)", "New Password (optional)")}</Label>
              <Input
                type="text"
                value={editForm.new_password}
                onChange={(e) => setEditForm((f) => ({ ...f, new_password: e.target.value }))}
                placeholder={t("اتركه فاضي عشان متغيرش", "Leave empty to keep current")}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
              <Label className="cursor-pointer">{t("نشط", "Active")}</Label>
              <Switch checked={editForm.active} onCheckedChange={(v) => setEditForm((f) => ({ ...f, active: v }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>{t("إلغاء", "Cancel")}</Button>
            <Button onClick={saveEdit} disabled={submitting}>
              {submitting ? t("جارٍ الحفظ...", "Saving...") : t("حفظ", "Save")}
            </Button>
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

      {/* Audit Log Dialog */}
      <Dialog open={auditOpen} onOpenChange={setAuditOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-4 w-4" /> {t("سجل عمليات الفريق", "Team Audit Log")}
            </DialogTitle>
            <DialogDescription>
              {t("كل إضافة، تعديل، حذف، أو تغيير صلاحيات يتم تسجيله هنا.", "Every add, edit, delete, or role change is recorded here.")}
            </DialogDescription>
          </DialogHeader>
          {auditLoading ? (
            <p className="text-sm text-muted-foreground text-center py-8">{t("جاري التحميل...", "Loading...")}</p>
          ) : auditRows.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">{t("لا توجد عمليات بعد", "No actions yet")}</p>
          ) : (
            <div className="space-y-2">
              {auditRows.map((a) => (
                <div key={a.id} className="rounded-lg border border-border p-3 bg-background/50">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-[10px]">{a.action}</Badge>
                      <span className="text-sm font-medium">{a.target_email ?? "—"}</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {t("بواسطة", "by")}: {a.performed_by_email ?? "system"}
                  </div>
                  {a.details && Object.keys(a.details).length > 0 && (
                    <pre className="text-[10px] bg-muted/40 rounded p-2 mt-2 overflow-x-auto max-h-40" dir="ltr">
                      {JSON.stringify(a.details, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
