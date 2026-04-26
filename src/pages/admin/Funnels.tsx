import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, GitBranch, Layers } from "lucide-react";
import { toast } from "sonner";

type FunnelStatus = "draft" | "active" | "archived";
type StepType = "landing" | "offer" | "checkout" | "thank_you";

interface Funnel {
  id: string; name: string; description: string | null; status: FunnelStatus; created_at: string;
}
interface Step {
  id: string; funnel_id: string; step_type: StepType; title: string; position: number;
}

const stepLabels: Record<StepType, string> = {
  landing: "Landing", offer: "Offer", checkout: "Checkout", thank_you: "Thank You",
};

const statusColors: Record<FunnelStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  archived: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
};

export default function AdminFunnels() {
  const [funnels, setFunnels] = useState<Funnel[]>([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [editing, setEditing] = useState<Funnel | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", status: "draft" as FunnelStatus });

  useEffect(() => { load(); }, []);

  const load = async () => {
    const [{ data: f }, { data: s }] = await Promise.all([
      supabase.from("funnels").select("*").order("created_at", { ascending: false }),
      supabase.from("funnel_steps").select("*").order("position"),
    ]);
    setFunnels((f ?? []) as Funnel[]);
    setSteps((s ?? []) as Step[]);
  };

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", description: "", status: "draft" });
    setOpen(true);
  };

  const openEdit = (f: Funnel) => {
    setEditing(f);
    setForm({ name: f.name, description: f.description ?? "", status: f.status });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) return toast.error("Name required");
    if (editing) {
      const { error } = await supabase.from("funnels").update(form).eq("id", editing.id);
      if (error) return toast.error(error.message);
      toast.success("Funnel updated");
    } else {
      const { data, error } = await supabase.from("funnels").insert(form).select().single();
      if (error) return toast.error(error.message);
      // Seed default steps
      const defaults: Omit<Step, "id">[] = [
        { funnel_id: data.id, step_type: "landing", title: "Landing", position: 0 },
        { funnel_id: data.id, step_type: "offer", title: "Offer", position: 1 },
        { funnel_id: data.id, step_type: "checkout", title: "Checkout", position: 2 },
        { funnel_id: data.id, step_type: "thank_you", title: "Thank You", position: 3 },
      ];
      await supabase.from("funnel_steps").insert(defaults);
      toast.success("Funnel created with default steps");
    }
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete funnel and all its steps?")) return;
    const { error } = await supabase.from("funnels").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    load();
  };

  return (
    <AdminLayout
      title="Funnels"
      description="Build sales funnels with reusable steps."
      actions={<Button onClick={openNew}><Plus className="h-4 w-4" /> New funnel</Button>}
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {funnels.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
            <GitBranch className="h-10 w-10 mx-auto mb-3 opacity-60" />
            <p>No funnels yet. Create your first one.</p>
          </div>
        )}
        {funnels.map((f) => {
          const fSteps = steps.filter((s) => s.funnel_id === f.id);
          return (
            <div key={f.id} className="rounded-2xl bg-card border border-border p-6 shadow-card flex flex-col">
              <div className="flex items-start justify-between mb-2">
                <h3 className="font-bold text-lg">{f.name}</h3>
                <Badge className={statusColors[f.status]}>{f.status}</Badge>
              </div>
              {f.description && <p className="text-sm text-muted-foreground mb-4">{f.description}</p>}
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
                <Layers className="h-3.5 w-3.5" /> {fSteps.length} steps
              </div>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {fSteps.map((s) => (
                  <span key={s.id} className="text-xs px-2 py-1 rounded-md bg-muted">
                    {stepLabels[s.step_type]}
                  </span>
                ))}
              </div>
              <div className="flex gap-2 mt-auto">
                <Button variant="outline" size="sm" onClick={() => openEdit(f)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                <Button variant="ghost" size="sm" onClick={() => remove(f.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit funnel" : "New funnel"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as FunnelStatus })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
