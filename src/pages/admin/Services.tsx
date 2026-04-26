import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, Package } from "lucide-react";
import { toast } from "sonner";

interface Category { id: string; name: string; slug: string; color: string | null; }
interface Service {
  id: string; name: string; description: string | null; price_cents: number;
  currency: string; category_id: string | null; active: boolean;
}
interface FunnelLink { funnel_id: string; service_id: string; }
interface Funnel { id: string; name: string; }

export default function AdminServices() {
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [funnels, setFunnels] = useState<Funnel[]>([]);
  const [links, setLinks] = useState<FunnelLink[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState({
    name: "", description: "", price_cents: 0, currency: "usd", category_id: "", active: true, funnels: [] as string[],
  });

  useEffect(() => { load(); }, []);

  const load = async () => {
    const [{ data: s }, { data: c }, { data: f }, { data: l }] = await Promise.all([
      supabase.from("services").select("*").order("created_at", { ascending: false }),
      supabase.from("service_categories").select("*"),
      supabase.from("funnels").select("id,name"),
      supabase.from("funnel_services").select("*"),
    ]);
    setServices((s ?? []) as Service[]);
    setCategories((c ?? []) as Category[]);
    setFunnels((f ?? []) as Funnel[]);
    setLinks((l ?? []) as FunnelLink[]);
  };

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", description: "", price_cents: 0, currency: "usd", category_id: "", active: true, funnels: [] });
    setOpen(true);
  };
  const openEdit = (s: Service) => {
    setEditing(s);
    setForm({
      name: s.name, description: s.description ?? "", price_cents: s.price_cents,
      currency: s.currency, category_id: s.category_id ?? "", active: s.active,
      funnels: links.filter((l) => l.service_id === s.id).map((l) => l.funnel_id),
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim()) return toast.error("Name required");
    const payload = {
      name: form.name, description: form.description || null, price_cents: form.price_cents,
      currency: form.currency, category_id: form.category_id || null, active: form.active,
    };
    let id = editing?.id;
    if (editing) {
      const { error } = await supabase.from("services").update(payload).eq("id", editing.id);
      if (error) return toast.error(error.message);
    } else {
      const { data, error } = await supabase.from("services").insert(payload).select().single();
      if (error) return toast.error(error.message);
      id = data.id;
    }
    if (id) {
      await supabase.from("funnel_services").delete().eq("service_id", id);
      if (form.funnels.length) {
        await supabase.from("funnel_services").insert(form.funnels.map((fid) => ({ funnel_id: fid, service_id: id })));
      }
    }
    toast.success("Saved");
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete service?")) return;
    const { error } = await supabase.from("services").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    load();
  };

  const toggleFunnel = (id: string) => {
    setForm((f) => f.funnels.includes(id)
      ? { ...f, funnels: f.funnels.filter((x) => x !== id) }
      : { ...f, funnels: [...f.funnels, id] });
  };

  const catName = (id: string | null) => categories.find((c) => c.id === id)?.name || "—";

  return (
    <AdminLayout
      title="Services"
      description={`${services.length} services across ${categories.length} categories`}
      actions={<Button onClick={openNew}><Plus className="h-4 w-4" /> New service</Button>}
    >
      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Funnels</TableHead>
                <TableHead>Active</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {services.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  <Package className="h-10 w-10 mx-auto mb-2 opacity-60" />No services yet.
                </TableCell></TableRow>
              ) : services.map((s) => {
                const linkedFunnels = links.filter((l) => l.service_id === s.id).length;
                return (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="font-medium">{s.name}</div>
                      {s.description && <div className="text-xs text-muted-foreground line-clamp-1 max-w-xs">{s.description}</div>}
                    </TableCell>
                    <TableCell><Badge variant="secondary">{catName(s.category_id)}</Badge></TableCell>
                    <TableCell className="font-mono text-sm">${(s.price_cents / 100).toFixed(2)} {s.currency.toUpperCase()}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{linkedFunnels}</TableCell>
                    <TableCell>
                      <Badge variant={s.active ? "default" : "outline"}>{s.active ? "Active" : "Inactive"}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(s)}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => remove(s.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit service" : "New service"}</DialogTitle>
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
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Price (USD)</Label>
                <Input type="number" min="0" step="0.01"
                  value={form.price_cents / 100}
                  onChange={(e) => setForm({ ...form, price_cents: Math.round(parseFloat(e.target.value || "0") * 100) })}
                />
              </div>
              <div>
                <Label>Category</Label>
                <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Choose…" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {funnels.length > 0 && (
              <div>
                <Label>Attach to funnels</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {funnels.map((f) => (
                    <button key={f.id} type="button" onClick={() => toggleFunnel(f.id)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                        form.funnels.includes(f.id)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted border-border hover:bg-muted/70"
                      }`}>
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
              <Label>Active (visible to customers)</Label>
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
