import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Mail, Phone, Calendar, Trash2, Package, CreditCard, ListChecks, Sparkles, MessageCircle, Rocket, ExternalLink } from "lucide-react";
import { toast } from "sonner";

// Extract a USD/EGP/$ amount from a price string like "$1,200" or "60,000 ج.م"
function extractAmount(price?: string): { cents: number; currency: string } {
  if (!price) return { cents: 0, currency: "USD" };
  const isEgp = /ج\.?م|EGP/i.test(price);
  const num = parseInt(price.replace(/[^\d]/g, ""), 10) || 0;
  return { cents: num * 100, currency: isEgp ? "EGP" : "USD" };
}

type LeadStatus = "new" | "contacted" | "converted" | "lost";

interface Lead {
  id: string; name: string; email: string; phone: string | null;
  message: string | null; status: LeadStatus; notes: string | null;
  source: string | null; created_at: string;
}

interface ServiceLine {
  name: string;
  tier: string;
  price: string;
}

interface ParsedRequest {
  market?: string;
  services: ServiceLine[];           // multi-service (new format)
  service?: string;                  // single service (legacy)
  packageName?: string;              // single package (legacy)
  estimatedPrice?: string;
  deposit?: string;
  whatsapp?: string;
  details: { label: string; value: string }[];
  raw: string;
}

// Parses both legacy (single-service) and new (multi-service) wizard messages.
function parseServiceRequest(message: string | null): ParsedRequest | null {
  if (!message) return null;
  const lines = message.split("\n");
  const get = (prefix: string) =>
    lines.find((l) => l.startsWith(prefix))?.slice(prefix.length).trim();

  // Legacy single-service fields
  const service = get("Service:");
  const packageName = get("Package:");

  // New multi-service: lines like "- ServiceName → Tier (price)"
  const services: ServiceLine[] = [];
  for (const l of lines) {
    const m = l.match(/^-\s*(.+?)\s*[→\->]+\s*(.+?)\s*\(([^)]+)\)\s*$/);
    if (m) services.push({ name: m[1].trim(), tier: m[2].trim(), price: m[3].trim() });
  }

  const market = get("Market:");
  const estimatedPrice = get("Estimated price:") || get("Estimated total:");
  const deposit = get("Deposit:");
  const whatsapp = get("WhatsApp:");

  const detailsIdx = lines.findIndex((l) => l.trim() === "Details:");
  const details: { label: string; value: string }[] = [];
  if (detailsIdx !== -1) {
    for (const l of lines.slice(detailsIdx + 1)) {
      const m = l.match(/^-\s*([^:]+):\s*(.*)$/);
      if (m) details.push({ label: m[1].trim(), value: m[2].trim() || "—" });
    }
  }

  // Only treat as service request if we recognized any structured field.
  if (!service && !packageName && services.length === 0 && details.length === 0) return null;
  return { market, services, service, packageName, estimatedPrice, deposit, whatsapp, details, raw: message };
}

export default function AdminLeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang, dir } = useI18n();
  const locale = lang === "ar" ? "ar-EG" : undefined;
  const [lead, setLead] = useState<Lead | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [linkedProjectId, setLinkedProjectId] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase.from("leads").select("*").eq("id", id).maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) { toast.error(t("admin.lead.notFound")); navigate("/admin/leads"); return; }
        setLead(data as Lead);
        setNotes(data.notes ?? "");
      });
    supabase.from("projects").select("id").eq("lead_id", id).maybeSingle()
      .then(({ data }) => setLinkedProjectId(data?.id ?? null));
  }, [id, navigate, t]);

  const update = async (patch: Partial<Lead>) => {
    if (!lead) return;
    setSaving(true);
    const { error } = await supabase.from("leads").update(patch).eq("id", lead.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    setLead({ ...lead, ...patch });
    toast.success(t("admin.lead.saved"));
  };

  const convertToProject = async () => {
    if (!lead || linkedProjectId || converting) return;
    const parsed = parseServiceRequest(lead.message);
    setConverting(true);
    const total = extractAmount(parsed?.estimatedPrice);
    const dep = extractAmount(parsed?.deposit);
    const title = parsed?.services?.length
      ? parsed.services.map((s) => s.name).join(" + ")
      : parsed?.service || `Project for ${lead.name}`;
    const description = lead.message?.slice(0, 2000) ?? null;

    const { data, error } = await supabase
      .from("projects")
      .insert({
        title,
        description,
        client_name: lead.name,
        client_email: lead.email,
        lead_id: lead.id,
        status: dep.cents > 0 ? "awaiting_deposit" : "pending_assignment",
        total_amount_cents: total.cents,
        deposit_amount_cents: dep.cents,
      })
      .select("id")
      .single();
    setConverting(false);
    if (error || !data) { toast.error(error?.message || "Failed"); return; }
    await supabase.from("leads").update({ status: "converted" }).eq("id", lead.id);
    setLead({ ...lead, status: "converted" });
    setLinkedProjectId(data.id);
    toast.success(lang === "ar" ? "تم تحويل العميل إلى مشروع" : "Lead converted to project");
    navigate(`/admin/projects/${data.id}`);
  };

  const remove = async () => {
    if (!lead || !confirm(t("admin.lead.confirmDelete"))) return;
    const { error } = await supabase.from("leads").delete().eq("id", lead.id);
    if (error) return toast.error(error.message);
    toast.success(t("admin.lead.deleted"));
    navigate("/admin/leads");
  };

  if (!lead) return <AdminLayout title={t("admin.nav.leads")}><p className="text-muted-foreground">{t("admin.loading")}</p></AdminLayout>;

  return (
    <AdminLayout title={lead.name} description={lead.email}>
      <Link to="/admin/leads" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className={`h-4 w-4 ${dir === "rtl" ? "rotate-180" : ""}`} /> {t("admin.lead.back")}
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {(() => {
            const parsed = parseServiceRequest(lead.message);
            if (!parsed) {
              return (
                <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
                  <h3 className="font-bold mb-4">{t("admin.lead.message")}</h3>
                  <p className="text-sm whitespace-pre-wrap text-muted-foreground">
                    {lead.message || t("admin.lead.noMessage")}
                  </p>
                </div>
              );
            }
            return (
              <div className="rounded-2xl bg-card border border-border p-6 shadow-card space-y-5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <h3 className="font-bold">{t("admin.lead.serviceRequest")}</h3>
                  </div>
                  {parsed.market && (
                    <Badge variant="outline" className="text-xs">🌍 {parsed.market}</Badge>
                  )}
                </div>

                {/* Multi-service list (new format) */}
                {parsed.services.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                      <Package className="h-3.5 w-3.5" />
                      {lang === "ar"
                        ? `الخدمات المطلوبة (${parsed.services.length})`
                        : `Requested services (${parsed.services.length})`}
                    </div>
                    <div className="rounded-xl border border-border overflow-hidden divide-y divide-border">
                      {parsed.services.map((s, i) => (
                        <div key={i} className="grid grid-cols-12 gap-2 px-4 py-2.5 items-center bg-background">
                          <div className="col-span-6 sm:col-span-7 font-medium text-sm">{s.name}</div>
                          <div className="col-span-3 sm:col-span-3 text-xs">
                            <Badge variant="secondary" className="font-semibold">{s.tier}</Badge>
                          </div>
                          <div className="col-span-3 sm:col-span-2 text-end font-bold text-sm text-primary">
                            {s.price}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Legacy single-service fields */}
                {(parsed.service || parsed.packageName) && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {parsed.service && (
                      <div className="rounded-xl border border-border bg-background p-4">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                          <Package className="h-3.5 w-3.5" /> {t("admin.lead.field.service")}
                        </div>
                        <div className="font-semibold text-sm">{parsed.service}</div>
                      </div>
                    )}
                    {parsed.packageName && (
                      <div className="rounded-xl border border-border bg-background p-4">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                          <Sparkles className="h-3.5 w-3.5" /> {t("admin.lead.field.package")}
                        </div>
                        <div className="font-semibold text-sm">{parsed.packageName}</div>
                      </div>
                    )}
                  </div>
                )}

                {/* Totals */}
                {(parsed.estimatedPrice || parsed.deposit) && (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {parsed.estimatedPrice && (
                      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                          <CreditCard className="h-3.5 w-3.5" /> {t("admin.lead.field.estimatedPrice")}
                        </div>
                        <div className="font-bold text-base text-primary">{parsed.estimatedPrice}</div>
                      </div>
                    )}
                    {parsed.deposit && (
                      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                          <CreditCard className="h-3.5 w-3.5" /> {t("admin.lead.field.deposit")}
                        </div>
                        <div className="font-bold text-base text-primary">{parsed.deposit}</div>
                      </div>
                    )}
                  </div>
                )}

                {parsed.details.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold mb-3">
                      <ListChecks className="h-4 w-4 text-muted-foreground" />
                      {t("admin.lead.field.answers")}
                    </div>
                    <dl className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                      {parsed.details.map((d, i) => (
                        <div key={i} className="grid grid-cols-3 gap-3 px-4 py-2.5 text-sm">
                          <dt className="text-muted-foreground col-span-1">{d.label}</dt>
                          <dd className="col-span-2 font-medium break-words">{d.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            );
          })()}
          <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
            <Label htmlFor="notes" className="font-bold">{t("admin.lead.notes")}</Label>
            <Textarea
              id="notes" rows={6} className="mt-3"
              value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder={t("admin.lead.notesPlaceholder")}
            />
            <Button className="mt-3" onClick={() => update({ notes })} disabled={saving}>
              {saving ? t("admin.saving") : t("admin.lead.saveNotes")}
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl bg-card border border-border p-6 shadow-card">
            <h3 className="font-bold mb-4">{t("admin.lead.status")}</h3>
            <Select value={lead.status} onValueChange={(v) => update({ status: v as LeadStatus })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="new">{t("lead.status.new")}</SelectItem>
                <SelectItem value="contacted">{t("lead.status.contacted")}</SelectItem>
                <SelectItem value="converted">{t("lead.status.converted")}</SelectItem>
                <SelectItem value="lost">{t("lead.status.lost")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-2xl bg-card border border-border p-6 shadow-card space-y-3 text-sm">
            <h3 className="font-bold mb-2">{t("admin.lead.contact")}</h3>
            <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /> {lead.email}</div>
            {lead.phone && <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /> {lead.phone}</div>}
            {(() => {
              const parsed = parseServiceRequest(lead.message);
              if (!parsed?.whatsapp) return null;
              const wa = parsed.whatsapp.replace(/[^\d]/g, "");
              return (
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-primary hover:underline"
                >
                  <MessageCircle className="h-4 w-4" /> {parsed.whatsapp}
                </a>
              );
            })()}
            <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /> {new Date(lead.created_at).toLocaleString(locale)}</div>
            {lead.source && <Badge variant="secondary">{lead.source}</Badge>}
          </div>

          {linkedProjectId ? (
            <Button
              variant="default"
              className="w-full"
              onClick={() => navigate(`/admin/projects/${linkedProjectId}`)}
            >
              <ExternalLink className="h-4 w-4" />
              {lang === "ar" ? "افتح المشروع المرتبط" : "Open linked project"}
            </Button>
          ) : (
            <Button
              variant="default"
              className="w-full bg-gradient-to-r from-primary to-accent"
              onClick={convertToProject}
              disabled={converting}
            >
              <Rocket className="h-4 w-4" />
              {converting
                ? (lang === "ar" ? "جارٍ التحويل..." : "Converting...")
                : (lang === "ar" ? "تحويل إلى مشروع" : "Convert to project")}
            </Button>
          )}

          <Button variant="destructive" onClick={remove} className="w-full">
            <Trash2 className="h-4 w-4" /> {t("admin.lead.delete")}
          </Button>
        </div>
      </div>
    </AdminLayout>
  );
}
