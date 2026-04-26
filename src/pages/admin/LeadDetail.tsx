import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Mail, Phone, Calendar, Trash2 } from "lucide-react";
import { toast } from "sonner";

type LeadStatus = "new" | "contacted" | "converted" | "lost";

interface Lead {
  id: string; name: string; email: string; phone: string | null;
  message: string | null; status: LeadStatus; notes: string | null;
  source: string | null; created_at: string;
}

export default function AdminLeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState<Lead | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase.from("leads").select("*").eq("id", id).maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) { toast.error("Lead not found"); navigate("/admin/leads"); return; }
        setLead(data as Lead);
        setNotes(data.notes ?? "");
      });
  }, [id, navigate]);

  const update = async (patch: Partial<Lead>) => {
    if (!lead) return;
    setSaving(true);
    const { error } = await supabase.from("leads").update(patch).eq("id", lead.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    setLead({ ...lead, ...patch });
    toast.success("Saved");
  };

  const remove = async () => {
    if (!lead || !confirm("Delete this lead?")) return;
    const { error } = await supabase.from("leads").delete().eq("id", lead.id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    navigate("/admin/leads");
  };

  if (!lead) return <AdminLayout title="Lead"><p className="text-muted-foreground">Loading…</p></AdminLayout>;

  return (
    <AdminLayout title={lead.name} description={lead.email}>
      <Link to="/admin/leads" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="h-4 w-4" /> Back to leads
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
            <h3 className="font-bold mb-4">Message</h3>
            <p className="text-sm whitespace-pre-wrap text-muted-foreground">
              {lead.message || "No message left."}
            </p>
          </div>
          <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
            <Label htmlFor="notes" className="font-bold">Internal notes</Label>
            <Textarea
              id="notes" rows={6} className="mt-3"
              value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="Add follow-up notes…"
            />
            <Button className="mt-3" onClick={() => update({ notes })} disabled={saving}>
              {saving ? "Saving…" : "Save notes"}
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
            <h3 className="font-bold mb-4">Status</h3>
            <Select value={lead.status} onValueChange={(v) => update({ status: v as LeadStatus })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="contacted">Contacted</SelectItem>
                <SelectItem value="converted">Converted</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-2xl bg-card border border-border p-6 shadow-card space-y-3 text-sm">
            <h3 className="font-bold mb-2">Contact</h3>
            <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /> {lead.email}</div>
            {lead.phone && <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /> {lead.phone}</div>}
            <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /> {new Date(lead.created_at).toLocaleString()}</div>
            {lead.source && <Badge variant="secondary">{lead.source}</Badge>}
          </div>

          <Button variant="destructive" onClick={remove} className="w-full">
            <Trash2 className="h-4 w-4" /> Delete lead
          </Button>
        </div>
      </div>
    </AdminLayout>
  );
}
