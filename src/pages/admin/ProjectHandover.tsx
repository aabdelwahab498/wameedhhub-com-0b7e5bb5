import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Link2, FileText, ListTodo, Plus, Trash2, Activity, Save, ExternalLink, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface Handover {
  id: string;
  project_id: string;
  welcome_title: string;
  welcome_message: string | null;
  version: string | null;
  delivered_by_name: string | null;
  is_published: boolean;
  delivered_at: string;
}

export default function ProjectHandover() {
  const { id: projectId } = useParams<{ id: string }>();
  const { lang } = useI18n();
  const ar = lang === "ar";

  const [project, setProject] = useState<{ id: string; title: string; project_kind: string; client_email: string } | null>(null);
  const [handover, setHandover] = useState<Handover | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [links, setLinks] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [creds, setCreds] = useState<any[]>([]);
  const [steps, setSteps] = useState<any[]>([]);
  const [audit, setAudit] = useState<any[]>([]);

  const [credDialog, setCredDialog] = useState<{ open: boolean; editing: any | null }>({ open: false, editing: null });

  const load = async () => {
    if (!projectId) return;
    const { data: proj } = await supabase
      .from("projects")
      .select("id, title, project_kind, client_email")
      .eq("id", projectId)
      .maybeSingle();
    if (!proj) { setLoading(false); return; }
    setProject(proj);

    let { data: hov } = await supabase.from("project_handovers").select("*").eq("project_id", projectId).maybeSingle();
    if (!hov) {
      const { data: created } = await supabase
        .from("project_handovers")
        .insert({ project_id: projectId, welcome_message: ar ? "مشروعك جاهز! اتبع الخطوات بالأسفل للبدء." : "Your project is ready! Follow the steps below to get started." })
        .select("*").maybeSingle();
      hov = created;
    }
    setHandover(hov as Handover);

    if (hov) {
      const [l, f, c, s, a] = await Promise.all([
        supabase.from("handover_links").select("*").eq("handover_id", hov.id).order("position"),
        supabase.from("handover_files").select("*").eq("handover_id", hov.id).order("position"),
        supabase.from("handover_credentials").select("id,label,username,url,notes,position,updated_at").eq("handover_id", hov.id).order("position"),
        supabase.from("handover_steps").select("*").eq("handover_id", hov.id).order("position"),
        supabase.from("handover_audit_log").select("*").eq("handover_id", hov.id).order("created_at", { ascending: false }).limit(50),
      ]);
      setLinks(l.data ?? []); setFiles(f.data ?? []); setCreds(c.data ?? []); setSteps(s.data ?? []); setAudit(a.data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => { void load(); /* eslint-disable-next-line */ }, [projectId]);

  const saveMeta = async () => {
    if (!handover || !project) return;
    setSaving(true);
    const { error: e1 } = await supabase.from("project_handovers").update({
      welcome_title: handover.welcome_title,
      welcome_message: handover.welcome_message,
      version: handover.version,
      delivered_by_name: handover.delivered_by_name,
      is_published: handover.is_published,
    }).eq("id", handover.id);
    const { error: e2 } = await supabase.from("projects").update({ project_kind: project.project_kind as any }).eq("id", project.id);
    setSaving(false);
    if (e1 || e2) { toast.error((e1 ?? e2)!.message); return; }
    toast.success(ar ? "تم الحفظ" : "Saved");
  };

  // Generic add/remove for links, files, steps
  const addLink = async () => {
    if (!handover) return;
    const { data } = await supabase.from("handover_links").insert({ handover_id: handover.id, kind: "live_url", label: "New link", url: "https://", position: links.length }).select().single();
    if (data) setLinks([...links, data]);
  };
  const updateLink = async (id: string, patch: any) => { await supabase.from("handover_links").update(patch).eq("id", id); };
  const deleteLink = async (id: string) => { await supabase.from("handover_links").delete().eq("id", id); setLinks(links.filter((x) => x.id !== id)); };

  const addFile = async () => {
    if (!handover) return;
    const { data } = await supabase.from("handover_files").insert({ handover_id: handover.id, label: "New file", file_url: "https://", position: files.length }).select().single();
    if (data) setFiles([...files, data]);
  };
  const updateFile = async (id: string, patch: any) => { await supabase.from("handover_files").update(patch).eq("id", id); };
  const deleteFile = async (id: string) => { await supabase.from("handover_files").delete().eq("id", id); setFiles(files.filter((x) => x.id !== id)); };

  const addStep = async () => {
    if (!handover) return;
    const { data } = await supabase.from("handover_steps").insert({ handover_id: handover.id, title: "New step", position: steps.length }).select().single();
    if (data) setSteps([...steps, data]);
  };
  const updateStep = async (id: string, patch: any) => { await supabase.from("handover_steps").update(patch).eq("id", id); };
  const deleteStep = async (id: string) => { await supabase.from("handover_steps").delete().eq("id", id); setSteps(steps.filter((x) => x.id !== id)); };

  const deleteCred = async (id: string) => {
    await supabase.from("handover_credentials").delete().eq("id", id);
    setCreds(creds.filter((x) => x.id !== id));
  };

  if (loading) return <AdminLayout title="Handover"><div className="text-center py-12 text-muted-foreground">Loading...</div></AdminLayout>;
  if (!project || !handover) return <AdminLayout title="Handover"><div className="text-center py-12 text-muted-foreground">Project not found</div></AdminLayout>;

  return (
    <AdminLayout
      title={`Handover · ${project.title}`}
      description={ar ? "إدارة حزمة تسليم العميل" : "Manage the client delivery package"}
      actions={
        <div className="flex gap-2">
          <Link to={`/admin/projects/${project.id}`}><Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4" />{ar ? "للمشروع" : "Project"}</Button></Link>
          <Link to={`/client/handover/${project.id}`} target="_blank"><Button size="sm" variant="outline"><ExternalLink className="h-4 w-4" />{ar ? "معاينة" : "Preview"}</Button></Link>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Meta */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h3 className="font-bold mb-4 flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />{ar ? "إعدادات التسليم" : "Handover settings"}</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label>{ar ? "نوع المشروع" : "Project kind"}</Label>
              <Select value={project.project_kind} onValueChange={(v) => setProject({ ...project, project_kind: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="website">Website</SelectItem>
                  <SelectItem value="web_app">Web App</SelectItem>
                  <SelectItem value="mobile_app">Mobile App</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{ar ? "الإصدار" : "Version"}</Label>
              <Input value={handover.version ?? ""} onChange={(e) => setHandover({ ...handover, version: e.target.value })} placeholder="v1.0" />
            </div>
            <div className="sm:col-span-2">
              <Label>{ar ? "عنوان الترحيب" : "Welcome title"}</Label>
              <Input value={handover.welcome_title} onChange={(e) => setHandover({ ...handover, welcome_title: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Label>{ar ? "رسالة الترحيب" : "Welcome message"}</Label>
              <Textarea rows={3} value={handover.welcome_message ?? ""} onChange={(e) => setHandover({ ...handover, welcome_message: e.target.value })} />
            </div>
            <div>
              <Label>{ar ? "تم التسليم بواسطة" : "Delivered by"}</Label>
              <Input value={handover.delivered_by_name ?? ""} onChange={(e) => setHandover({ ...handover, delivered_by_name: e.target.value })} />
            </div>
            <div className="flex items-end gap-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={handover.is_published} onChange={(e) => setHandover({ ...handover, is_published: e.target.checked })} />
                {ar ? "منشور للعميل" : "Published to client"}
              </label>
              <Button onClick={saveMeta} disabled={saving} className="ml-auto"><Save className="h-4 w-4" />{ar ? "حفظ" : "Save"}</Button>
            </div>
          </div>
        </div>

        <Tabs defaultValue="links">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="links"><Link2 className="h-4 w-4" />Links ({links.length})</TabsTrigger>
            <TabsTrigger value="files"><FileText className="h-4 w-4" />Files ({files.length})</TabsTrigger>
            <TabsTrigger value="creds"><KeyRound className="h-4 w-4" />Credentials ({creds.length})</TabsTrigger>
            <TabsTrigger value="steps"><ListTodo className="h-4 w-4" />Steps ({steps.length})</TabsTrigger>
            <TabsTrigger value="audit"><Activity className="h-4 w-4" />Audit ({audit.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="links" className="space-y-2 mt-4">
            <Button size="sm" onClick={addLink}><Plus className="h-4 w-4" />Add link</Button>
            {links.map((l) => (
              <div key={l.id} className="rounded-xl border border-border bg-card p-3 grid sm:grid-cols-[150px_1fr_1fr_auto] gap-2 items-center">
                <Select value={l.kind} onValueChange={async (v) => { await updateLink(l.id, { kind: v }); setLinks(links.map((x) => x.id === l.id ? { ...x, kind: v } : x)); }}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["live_url","admin_panel","app_download","staging","repo","other"].map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input defaultValue={l.label} placeholder="Label" onBlur={(e) => updateLink(l.id, { label: e.target.value })} />
                <Input defaultValue={l.url} placeholder="https://" onBlur={(e) => updateLink(l.id, { url: e.target.value })} />
                <Button size="icon" variant="ghost" onClick={() => deleteLink(l.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="files" className="space-y-2 mt-4">
            <Button size="sm" onClick={addFile}><Plus className="h-4 w-4" />Add file</Button>
            {files.map((f) => (
              <div key={f.id} className="rounded-xl border border-border bg-card p-3 grid sm:grid-cols-[1fr_2fr_140px_auto] gap-2 items-center">
                <Input defaultValue={f.label} placeholder="Label" onBlur={(e) => updateFile(f.id, { label: e.target.value })} />
                <Input defaultValue={f.file_url} placeholder="https://" onBlur={(e) => updateFile(f.id, { file_url: e.target.value })} />
                <Input defaultValue={f.mime_type ?? ""} placeholder="mime/type" onBlur={(e) => updateFile(f.id, { mime_type: e.target.value })} />
                <Button size="icon" variant="ghost" onClick={() => deleteFile(f.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="creds" className="space-y-2 mt-4">
            <Button size="sm" onClick={() => setCredDialog({ open: true, editing: null })}><Plus className="h-4 w-4" />Add credential</Button>
            <p className="text-xs text-muted-foreground">{ar ? "البيانات مشفّرة في القاعدة. لا يمكن قراءة الكلمة السرية إلا عبر زر الإظهار، وكل عملية مسجّلة." : "Secrets are encrypted at rest. Reveals are logged."}</p>
            {creds.map((c) => (
              <div key={c.id} className="rounded-xl border border-border bg-card p-3 flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="font-semibold">{c.label}</div>
                  <div className="text-xs text-muted-foreground">{c.username ?? "—"} {c.url ? `• ${c.url}` : ""}</div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setCredDialog({ open: true, editing: c })}>Edit</Button>
                  <Button size="icon" variant="ghost" onClick={() => deleteCred(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="steps" className="space-y-2 mt-4">
            <p className="text-xs text-muted-foreground">{ar ? "إن لم تُضف خطوات، سيرى العميل خطوات افتراضية حسب نوع المشروع." : "If empty, the client sees default steps based on the project kind."}</p>
            <Button size="sm" onClick={addStep}><Plus className="h-4 w-4" />Add step</Button>
            {steps.map((s) => (
              <div key={s.id} className="rounded-xl border border-border bg-card p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <Input defaultValue={s.title} placeholder="Title" onBlur={(e) => updateStep(s.id, { title: e.target.value })} />
                  <Button size="icon" variant="ghost" onClick={() => deleteStep(s.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </div>
                <Textarea rows={2} defaultValue={s.description ?? ""} placeholder="Description" onBlur={(e) => updateStep(s.id, { description: e.target.value })} />
                <div className="grid sm:grid-cols-2 gap-2">
                  <Input defaultValue={s.link_url ?? ""} placeholder="Optional link URL" onBlur={(e) => updateStep(s.id, { link_url: e.target.value })} />
                  <Input defaultValue={s.video_url ?? ""} placeholder="Optional video URL" onBlur={(e) => updateStep(s.id, { video_url: e.target.value })} />
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="audit" className="mt-4 space-y-1">
            {audit.length === 0 ? <p className="text-sm text-muted-foreground py-6 text-center">No activity yet.</p> : audit.map((a) => (
              <div key={a.id} className="text-xs flex items-center gap-2 p-2 rounded-lg border border-border bg-card">
                <Badge variant="outline" className="capitalize">{a.action.replace(/_/g," ")}</Badge>
                <span className="font-mono text-muted-foreground">{a.performed_email ?? a.performed_by ?? "—"}</span>
                {a.target_label && <span>· {a.target_label}</span>}
                <span className="ml-auto text-muted-foreground">{new Date(a.created_at).toLocaleString()}</span>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </div>

      <CredentialDialog
        open={credDialog.open}
        editing={credDialog.editing}
        handoverId={handover.id}
        onClose={() => setCredDialog({ open: false, editing: null })}
        onSaved={async () => { setCredDialog({ open: false, editing: null }); await load(); }}
      />
    </AdminLayout>
  );
}

function CredentialDialog({ open, editing, handoverId, onClose, onSaved }: { open: boolean; editing: any | null; handoverId: string; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ label: "", username: "", url: "", notes: "", secret: "" });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) setForm({ label: editing?.label ?? "", username: editing?.username ?? "", url: editing?.url ?? "", notes: editing?.notes ?? "", secret: "" });
  }, [open, editing]);

  const save = async () => {
    if (!form.label.trim() || !form.secret.trim()) {
      toast.error("Label and secret are required");
      return;
    }
    setSaving(true);
    const { error } = await supabase.rpc("admin_upsert_handover_credential", {
      _id: editing?.id ?? null,
      _handover_id: handoverId,
      _label: form.label.trim(),
      _username: form.username || null,
      _url: form.url || null,
      _notes: form.notes || null,
      _secret: form.secret,
      _position: editing?.position ?? 0,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Saved (encrypted)");
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{editing ? "Edit credential" : "Add credential"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>Label *</Label><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} /></div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><Label>Username</Label><Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
            <div><Label>URL</Label><Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://" /></div>
          </div>
          <div>
            <Label>Secret / password *</Label>
            <Input type="password" value={form.secret} onChange={(e) => setForm({ ...form, secret: e.target.value })} placeholder={editing ? "Re-enter to update" : ""} />
            <p className="text-[11px] text-muted-foreground mt-1">Encrypted with pgcrypto + Vault key. Cannot be read back from the database directly.</p>
          </div>
          <div><Label>Notes</Label><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
