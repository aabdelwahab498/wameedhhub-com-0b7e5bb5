import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Plus, ExternalLink, Pencil, Trash2, Megaphone, Facebook, Instagram, Youtube,
  Linkedin, Music2, Chrome, Ghost, Twitter,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

type Platform = "facebook" | "instagram" | "meta" | "tiktok" | "google" | "youtube" | "snapchat" | "twitter" | "linkedin" | "other";
type Status = "draft" | "active" | "paused" | "ended";

interface Campaign {
  id: string;
  name: string;
  platform_url: string;
  platform: Platform;
  status: Status;
  utm_campaign: string | null;
  start_date: string | null;
  end_date: string | null;
  budget_cents: number;
  spend_cents: number;
  currency: string;
  impressions: number;
  clicks: number;
  conversions: number;
  creative_url: string | null;
  notes: string | null;
  manager_id: string | null;
  created_at: string;
}

interface ManagerOption {
  user_id: string;
  email: string;
  full_name: string | null;
}

function detectPlatform(url: string): Platform {
  const u = url.toLowerCase();
  if (u.includes("facebook.com") || u.includes("fb.com")) return "facebook";
  if (u.includes("instagram.com")) return "instagram";
  if (u.includes("business.facebook.com") || u.includes("ads.facebook")) return "meta";
  if (u.includes("tiktok.com")) return "tiktok";
  if (u.includes("ads.google") || u.includes("adwords")) return "google";
  if (u.includes("youtube.com") || u.includes("youtu.be")) return "youtube";
  if (u.includes("snapchat.com")) return "snapchat";
  if (u.includes("twitter.com") || u.includes("x.com")) return "twitter";
  if (u.includes("linkedin.com")) return "linkedin";
  return "other";
}

const platformIcon = (p: Platform) => {
  switch (p) {
    case "facebook": case "meta": return Facebook;
    case "instagram": return Instagram;
    case "youtube": return Youtube;
    case "tiktok": return Music2;
    case "google": return Chrome;
    case "linkedin": return Linkedin;
    case "snapchat": return Ghost;
    case "twitter": return Twitter;
    default: return Megaphone;
  }
};

const platformColor = (p: Platform): string => {
  switch (p) {
    case "facebook": case "meta": return "text-blue-500 bg-blue-500/10";
    case "instagram": return "text-pink-500 bg-pink-500/10";
    case "tiktok": return "text-foreground bg-foreground/10";
    case "google": return "text-amber-500 bg-amber-500/10";
    case "youtube": return "text-red-500 bg-red-500/10";
    case "linkedin": return "text-sky-600 bg-sky-600/10";
    case "snapchat": return "text-yellow-500 bg-yellow-500/10";
    case "twitter": return "text-foreground bg-foreground/10";
    default: return "text-muted-foreground bg-muted";
  }
};

// Quick-pick platform shortcuts for the form
const platformShortcuts: { key: Platform; label: string; url: string }[] = [
  
  { key: "instagram", label: "Instagram", url: "https://www.instagram.com/" },
  { key: "meta", label: "Meta Ads", url: "https://business.facebook.com/adsmanager/" },
  { key: "tiktok", label: "TikTok", url: "https://ads.tiktok.com/" },
  { key: "google", label: "Google Ads", url: "https://ads.google.com/" },
  { key: "youtube", label: "YouTube", url: "https://www.youtube.com/" },
  { key: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/campaignmanager/" },
  { key: "snapchat", label: "Snapchat", url: "https://ads.snapchat.com/" },
  { key: "twitter", label: "X / Twitter", url: "https://ads.x.com/" },
];

const statusColor = (s: Status) => {
  switch (s) {
    case "active": return "bg-green-500/10 text-green-600 border-green-500/20";
    case "paused": return "bg-amber-500/10 text-amber-600 border-amber-500/20";
    case "ended": return "bg-muted text-muted-foreground border-border";
    default: return "bg-blue-500/10 text-blue-600 border-blue-500/20";
  }
};

const campaignSchema = z.object({
  name: z.string().trim().min(1, "Required").max(200),
  platform_url: z.string().trim().url("Invalid URL").max(2000),
  status: z.enum(["draft", "active", "paused", "ended"]),
  utm_campaign: z.string().trim().max(100).optional().or(z.literal("")),
  start_date: z.string().optional().or(z.literal("")),
  end_date: z.string().optional().or(z.literal("")),
  budget: z.coerce.number().min(0).max(10_000_000).default(0),
  spend: z.coerce.number().min(0).max(10_000_000).default(0),
  impressions: z.coerce.number().int().min(0).default(0),
  clicks: z.coerce.number().int().min(0).default(0),
  conversions: z.coerce.number().int().min(0).default(0),
  creative_url: z.string().trim().url().max(2000).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  manager_id: z.string().uuid().optional().or(z.literal("")),
});

const blankForm = {
  name: "", platform_url: "", status: "draft" as Status,
  utm_campaign: "", start_date: "", end_date: "",
  budget: "0", spend: "0", impressions: "0", clicks: "0", conversions: "0",
  creative_url: "", notes: "", manager_id: "",
};

export default function AdminCampaigns() {
  const { t, lang } = useI18n();
  const isAr = lang === "ar";
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);
  const [managers, setManagers] = useState<ManagerOption[]>([]);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("ad_campaigns")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setCampaigns((data ?? []) as Campaign[]);
    setLoading(false);
  };

  const loadManagers = async () => {
    const { data, error } = await supabase.rpc("admin_list_team_members");
    if (error) {
      // Non-admin viewers will hit this; ignore silently
      return;
    }
    setManagers(
      (data ?? []).map((m: any) => ({
        user_id: m.user_id,
        email: m.email,
        full_name: m.full_name,
      }))
    );
  };

  useEffect(() => { load(); loadManagers(); }, []);

  const managerLabel = (id: string | null) => {
    if (!id) return null;
    const m = managers.find((x) => x.user_id === id);
    if (!m) return null;
    return m.full_name?.trim() || m.email;
  };

  const openNew = (prefillUrl?: string) => {
    setEditing(null);
    setForm({ ...blankForm, platform_url: prefillUrl ?? "" });
    setOpen(true);
  };

  const openEdit = (c: Campaign) => {
    setEditing(c);
    setForm({
      name: c.name,
      platform_url: c.platform_url,
      status: c.status,
      utm_campaign: c.utm_campaign ?? "",
      start_date: c.start_date ?? "",
      end_date: c.end_date ?? "",
      budget: String(c.budget_cents / 100),
      spend: String(c.spend_cents / 100),
      impressions: String(c.impressions),
      clicks: String(c.clicks),
      conversions: String(c.conversions),
      creative_url: c.creative_url ?? "",
      notes: c.notes ?? "",
      manager_id: c.manager_id ?? "",
    });
    setOpen(true);
  };

  const save = async () => {
    const parsed = campaignSchema.safeParse(form);
    if (!parsed.success) {
      const first = Object.values(parsed.error.flatten().fieldErrors)[0]?.[0];
      toast.error(first ?? "Invalid input");
      return;
    }
    setSaving(true);
    const v = parsed.data;
    const payload = {
      name: v.name,
      platform_url: v.platform_url,
      platform: detectPlatform(v.platform_url),
      status: v.status,
      utm_campaign: v.utm_campaign || null,
      start_date: v.start_date || null,
      end_date: v.end_date || null,
      budget_cents: Math.round((v.budget ?? 0) * 100),
      spend_cents: Math.round((v.spend ?? 0) * 100),
      impressions: v.impressions ?? 0,
      clicks: v.clicks ?? 0,
      conversions: v.conversions ?? 0,
      creative_url: v.creative_url || null,
      notes: v.notes || null,
      manager_id: v.manager_id || null,
    };

    const { error } = editing
      ? await supabase.from("ad_campaigns").update(payload).eq("id", editing.id)
      : await supabase.from("ad_campaigns").insert(payload);

    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(editing ? t("admin.campaigns.updated") : t("admin.campaigns.created"));
    setOpen(false);
    load();
  };

  const remove = async (c: Campaign) => {
    if (!confirm(t("admin.campaigns.confirmDelete"))) return;
    const { error } = await supabase.from("ad_campaigns").delete().eq("id", c.id);
    if (error) toast.error(error.message);
    else {
      toast.success(t("admin.campaigns.deleted"));
      setCampaigns((prev) => prev.filter((x) => x.id !== c.id));
    }
  };

  // Aggregate KPIs
  const totals = campaigns.reduce(
    (acc, c) => {
      acc.budget += c.budget_cents;
      acc.spend += c.spend_cents;
      acc.clicks += c.clicks;
      acc.conversions += c.conversions;
      acc.impressions += c.impressions;
      if (c.status === "active") acc.active += 1;
      return acc;
    },
    { budget: 0, spend: 0, clicks: 0, conversions: 0, impressions: 0, active: 0 }
  );

  return (
    <AdminLayout
      title={t("admin.campaigns.title")}
      description={t("admin.campaigns.subtitle")}
      actions={
        <div className="flex flex-wrap items-center gap-1.5">
          {platformShortcuts.map((p) => {
            const Icon = platformIcon(p.key);
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => openNew(p.url)}
                title={`${t("admin.campaigns.add")} — ${p.label}`}
                aria-label={`${t("admin.campaigns.add")} ${p.label}`}
                className={`grid h-9 w-9 place-items-center rounded-lg border border-border bg-card hover:scale-105 transition-transform ${platformColor(p.key)}`}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      }
    >
      <div className="space-y-6">
        {/* KPI summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard label={t("admin.campaigns.kpi.active")} value={totals.active} />
          <KpiCard label={t("admin.campaigns.kpi.spend")} value={`$${(totals.spend / 100).toFixed(0)}`} hint={`/ $${(totals.budget / 100).toFixed(0)}`} />
          <KpiCard label={t("admin.campaigns.kpi.clicks")} value={totals.clicks.toLocaleString()} />
          <KpiCard label={t("admin.campaigns.kpi.conversions")} value={totals.conversions.toLocaleString()} />
        </div>

        {/* Header + Add */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{t("admin.campaigns.list")}</h2>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => openNew()}>
                <Plus className="h-4 w-4 me-2" />
                {t("admin.campaigns.add")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editing ? t("admin.campaigns.edit") : t("admin.campaigns.add")}
                </DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-2">
                <Field label={t("admin.campaigns.field.name")} required>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    maxLength={200}
                    placeholder="Summer Promo - Meta"
                  />
                </Field>
                <Field label={t("admin.campaigns.field.url")} required hint={t("admin.campaigns.urlHint")}>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {platformShortcuts.map((p) => {
                      const Icon = platformIcon(p.key);
                      const active = detectPlatform(form.platform_url) === p.key && !!form.platform_url;
                      return (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => setForm({ ...form, platform_url: p.url })}
                          title={p.label}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                            active
                              ? `${platformColor(p.key)} border-transparent font-semibold`
                              : "border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <Input
                    type="url"
                    value={form.platform_url}
                    onChange={(e) => setForm({ ...form, platform_url: e.target.value })}
                    placeholder="https://www.facebook.com/ads/..."
                    dir="ltr"
                  />
                  {form.platform_url && (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {t("admin.campaigns.detected")}:{" "}
                      <span className="font-semibold capitalize">{detectPlatform(form.platform_url)}</span>
                    </p>
                  )}
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("admin.campaigns.field.status")}>
                    <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as Status })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">{t("admin.campaigns.status.draft")}</SelectItem>
                        <SelectItem value="active">{t("admin.campaigns.status.active")}</SelectItem>
                        <SelectItem value="paused">{t("admin.campaigns.status.paused")}</SelectItem>
                        <SelectItem value="ended">{t("admin.campaigns.status.ended")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label={t("admin.campaigns.field.utm")} hint="utm_campaign">
                    <Input
                      value={form.utm_campaign}
                      onChange={(e) => setForm({ ...form, utm_campaign: e.target.value })}
                      maxLength={100}
                      placeholder="summer_2026"
                      dir="ltr"
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("admin.campaigns.field.startDate")}>
                    <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                  </Field>
                  <Field label={t("admin.campaigns.field.endDate")}>
                    <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={t("admin.campaigns.field.budget")}>
                    <Input type="number" min={0} step="0.01" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
                  </Field>
                  <Field label={t("admin.campaigns.field.spend")}>
                    <Input type="number" min={0} step="0.01" value={form.spend} onChange={(e) => setForm({ ...form, spend: e.target.value })} />
                  </Field>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Field label={t("admin.campaigns.field.impressions")}>
                    <Input type="number" min={0} value={form.impressions} onChange={(e) => setForm({ ...form, impressions: e.target.value })} />
                  </Field>
                  <Field label={t("admin.campaigns.field.clicks")}>
                    <Input type="number" min={0} value={form.clicks} onChange={(e) => setForm({ ...form, clicks: e.target.value })} />
                  </Field>
                  <Field label={t("admin.campaigns.field.conversions")}>
                    <Input type="number" min={0} value={form.conversions} onChange={(e) => setForm({ ...form, conversions: e.target.value })} />
                  </Field>
                </div>
                <Field label={isAr ? "مسؤول الحملة" : "Campaign Manager"} hint={isAr ? "العضو المسؤول عن إدارة هذه الحملة واستقبال العملاء منها" : "Team member responsible for this campaign and incoming leads"}>
                  <Select
                    value={form.manager_id || "none"}
                    onValueChange={(v) => setForm({ ...form, manager_id: v === "none" ? "" : v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={isAr ? "اختر مسؤولاً" : "Select a manager"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{isAr ? "بدون مسؤول" : "Unassigned"}</SelectItem>
                      {managers.map((m) => (
                        <SelectItem key={m.user_id} value={m.user_id}>
                          {m.full_name?.trim() || m.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label={t("admin.campaigns.field.creative")} hint={t("admin.campaigns.creativeHint")}>
                  <Input
                    type="url"
                    value={form.creative_url}
                    onChange={(e) => setForm({ ...form, creative_url: e.target.value })}
                    placeholder="https://..."
                    dir="ltr"
                  />
                </Field>
                <Field label={t("admin.campaigns.field.notes")}>
                  <Textarea
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    maxLength={2000}
                    rows={3}
                  />
                </Field>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
                <Button onClick={save} disabled={saving}>
                  {saving ? t("admin.loading") : t("common.save")}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Campaigns list */}
        {loading ? (
          <p className="text-sm text-muted-foreground py-8 text-center">{t("admin.loading")}</p>
        ) : campaigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-12 text-center">
            <Megaphone className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground mb-4">{t("admin.campaigns.empty")}</p>
            <Button onClick={() => openNew()}>
              <Plus className="h-4 w-4 me-2" />
              {t("admin.campaigns.add")}
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((c) => {
              const Icon = platformIcon(c.platform);
              const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(2) : "—";
              const cpl = c.conversions > 0 ? (c.spend_cents / 100 / c.conversions).toFixed(2) : "—";
              return (
                <div key={c.id} className="rounded-2xl border border-border bg-card p-4 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <div className={`grid h-9 w-9 place-items-center rounded-lg shrink-0 ${platformColor(c.platform)}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm truncate">{c.name}</h3>
                        <p className="text-[11px] text-muted-foreground capitalize">{c.platform}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className={`shrink-0 ${statusColor(c.status)}`}>
                      {t(`admin.campaigns.status.${c.status}`)}
                    </Badge>
                  </div>

                  <a
                    href={c.platform_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-primary hover:underline truncate flex items-center gap-1"
                    dir="ltr"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    <span className="truncate">{c.platform_url}</span>
                  </a>

                  {c.manager_id && managerLabel(c.manager_id) && (
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                        {(managerLabel(c.manager_id) || "?").charAt(0).toUpperCase()}
                      </span>
                      <span className="truncate">
                        {isAr ? "المسؤول: " : "Manager: "}
                        <span className="font-semibold text-foreground">{managerLabel(c.manager_id)}</span>
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2 border-t border-border">
                    <Stat label={t("admin.campaigns.kpi.spend")} value={`$${(c.spend_cents / 100).toFixed(0)}`} />
                    <Stat label="CTR" value={ctr === "—" ? "—" : `${ctr}%`} />
                    <Stat label="CPL" value={cpl === "—" ? "—" : `$${cpl}`} />
                  </div>

                  {(c.start_date || c.end_date) && (
                    <p className="text-[11px] text-muted-foreground">
                      {c.start_date ?? "—"} → {c.end_date ?? "—"}
                    </p>
                  )}

                  <div className="flex items-center gap-2 pt-2 border-t border-border">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => openEdit(c)}>
                      <Pencil className="h-3 w-3 me-1" /> {t("common.edit")}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => remove(c)}>
                      <Trash2 className="h-3 w-3 text-destructive" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

function KpiCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-2xl bg-card border border-border p-5 shadow-card">
      <p className="text-xs text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className="text-2xl lg:text-3xl font-bold mt-2">{value}</p>
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-bold text-sm">{value}</p>
      <p className="text-[10px] text-muted-foreground uppercase">{label}</p>
    </div>
  );
}

function Field({
  label, children, hint, required,
}: { label: string; children: React.ReactNode; hint?: string; required?: boolean }) {
  return (
    <div>
      <Label className="text-xs">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      <div className="mt-1.5">{children}</div>
      {hint && <p className="text-[11px] text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}
