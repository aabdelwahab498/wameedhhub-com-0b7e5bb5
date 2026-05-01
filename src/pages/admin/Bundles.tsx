import { useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useBundlesData, getLink, getBundlePrice, type Bundle, type BundleService, type InclusionType } from "@/hooks/use-bundles-data";
import { usePricingData } from "@/hooks/use-pricing-data";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Plus, Save, Trash2, Lock, Check, Plus as PlusIcon, Calculator } from "lucide-react";
import { deriveRegionPrice } from "@/lib/region-pricing";

const AdminBundles = () => {
  const { loading, bundles, services, links, prices, refresh } = useBundlesData(true);
  const { markets } = usePricingData(true);
  const [activeBundleId, setActiveBundleId] = useState<string>("");

  const activeBundle = useMemo(
    () => bundles.find((b) => b.id === activeBundleId) ?? bundles[0],
    [bundles, activeBundleId],
  );

  // ============ Bundle CRUD ============
  const saveBundle = async (b: Bundle) => {
    const { error } = await supabase
      .from("bundles")
      .update({
        code: b.code,
        name_en: b.name_en,
        name_ar: b.name_ar,
        tagline_en: b.tagline_en,
        tagline_ar: b.tagline_ar,
        description_en: b.description_en,
        description_ar: b.description_ar,
        badge_en: b.badge_en,
        badge_ar: b.badge_ar,
        tier_rank: b.tier_rank,
        is_recommended: b.is_recommended,
        active: b.active,
        position: b.position,
      })
      .eq("id", b.id);
    if (error) toast({ title: "Save failed", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Bundle saved" });
      await refresh();
    }
  };

  const createBundle = async () => {
    const { error } = await supabase.from("bundles").insert({
      code: `bundle_${Date.now()}`,
      name_en: "New Bundle",
      name_ar: "باقة جديدة",
      tier_rank: bundles.length + 1,
      position: bundles.length + 1,
    });
    if (error) toast({ title: "Create failed", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Bundle created" });
      await refresh();
    }
  };

  const deleteBundle = async (id: string) => {
    if (!confirm("Delete this bundle? All its prices and links will be removed.")) return;
    const { error } = await supabase.from("bundles").delete().eq("id", id);
    if (error) toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Bundle deleted" });
      await refresh();
    }
  };

  // ============ Service CRUD ============
  const saveService = async (s: BundleService) => {
    const { error } = await supabase
      .from("bundle_services")
      .update({
        code: s.code,
        name_en: s.name_en,
        name_ar: s.name_ar,
        description_en: s.description_en,
        description_ar: s.description_ar,
        icon: s.icon,
        base_price_cents: s.base_price_cents,
        active: s.active,
        position: s.position,
      })
      .eq("id", s.id);
    if (error) toast({ title: "Save failed", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Service saved" });
      await refresh();
    }
  };

  const createService = async () => {
    const { error } = await supabase.from("bundle_services").insert({
      code: `svc_${Date.now()}`,
      name_en: "New Service",
      name_ar: "خدمة جديدة",
      icon: "Globe",
      position: services.length + 1,
    });
    if (error) toast({ title: "Create failed", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Service created" });
      await refresh();
    }
  };

  const deleteService = async (id: string) => {
    if (!confirm("Delete this service?")) return;
    const { error } = await supabase.from("bundle_services").delete().eq("id", id);
    if (error) toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Service deleted" });
      await refresh();
    }
  };

  // ============ Link CRUD ============
  const upsertLink = async (
    bundleId: string,
    serviceId: string,
    inclusion: InclusionType,
    discount = 0,
  ) => {
    const existing = getLink(links, bundleId, serviceId);
    if (existing) {
      const { error } = await supabase
        .from("bundle_service_links")
        .update({ inclusion_type: inclusion, discount_percent: discount })
        .eq("id", existing.id);
      if (error) toast({ title: "Update failed", description: error.message, variant: "destructive" });
    } else {
      const { error } = await supabase.from("bundle_service_links").insert({
        bundle_id: bundleId,
        service_id: serviceId,
        inclusion_type: inclusion,
        discount_percent: discount,
        position: services.findIndex((s) => s.id === serviceId) + 1,
      });
      if (error) toast({ title: "Insert failed", description: error.message, variant: "destructive" });
    }
    await refresh();
  };

  // ============ Price CRUD ============
  const upsertPrice = async (
    bundleId: string,
    marketId: string,
    minC: number,
    maxC: number,
    monthlyC: number,
  ) => {
    const existing = getBundlePrice(prices, bundleId, marketId);
    if (existing) {
      const { error } = await supabase
        .from("bundle_market_prices")
        .update({
          min_price_cents: minC,
          max_price_cents: maxC,
          monthly_price_cents: monthlyC,
        })
        .eq("id", existing.id);
      if (error) toast({ title: "Update failed", description: error.message, variant: "destructive" });
    } else {
      const { error } = await supabase.from("bundle_market_prices").insert({
        bundle_id: bundleId,
        market_id: marketId,
        min_price_cents: minC,
        max_price_cents: maxC,
        monthly_price_cents: monthlyC,
      });
      if (error) toast({ title: "Insert failed", description: error.message, variant: "destructive" });
    }
    await refresh();
  };

  return (
    <AdminLayout
      title="Bundles"
      description="Manage smart bundle packages, services, and pricing per market."
    >
      {loading ? (
        <div className="text-muted-foreground">Loading...</div>
      ) : (
        <Tabs defaultValue="bundles" className="space-y-4">
          <TabsList>
            <TabsTrigger value="bundles">Bundles</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="matrix">Matrix & Prices</TabsTrigger>
          </TabsList>

          {/* ============ BUNDLES ============ */}
          <TabsContent value="bundles" className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={createBundle}>
                <Plus className="h-4 w-4 me-1" /> New bundle
              </Button>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {bundles.map((b) => (
                <BundleEditor key={b.id} bundle={b} onSave={saveBundle} onDelete={() => deleteBundle(b.id)} />
              ))}
            </div>
          </TabsContent>

          {/* ============ SERVICES ============ */}
          <TabsContent value="services" className="space-y-3">
            <div className="flex justify-end">
              <Button size="sm" onClick={createService}>
                <Plus className="h-4 w-4 me-1" /> New service
              </Button>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {services.map((s) => (
                <ServiceEditor key={s.id} service={s} onSave={saveService} onDelete={() => deleteService(s.id)} />
              ))}
            </div>
          </TabsContent>

          {/* ============ MATRIX + PRICES ============ */}
          <TabsContent value="matrix" className="space-y-4">
            <div className="flex items-center gap-2">
              <Label className="shrink-0">Bundle:</Label>
              <Select value={activeBundle?.id ?? ""} onValueChange={setActiveBundleId}>
                <SelectTrigger className="w-72">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {bundles.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name_en}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {activeBundle && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Service availability for {activeBundle.name_en}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {services.map((svc) => {
                      const link = getLink(links, activeBundle.id, svc.id);
                      const inclusion: InclusionType = link?.inclusion_type ?? "locked";
                      return (
                        <div
                          key={svc.id}
                          className="flex flex-wrap items-center gap-3 border border-border rounded-lg p-3"
                        >
                          <div className="flex-1 min-w-[200px]">
                            <div className="font-semibold">{svc.name_en}</div>
                            <div className="text-xs text-muted-foreground">{svc.name_ar}</div>
                          </div>
                          <Select
                            value={inclusion}
                            onValueChange={(v: InclusionType) =>
                              upsertLink(activeBundle.id, svc.id, v, link?.discount_percent ?? 0)
                            }
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="included">
                                <span className="flex items-center gap-1.5">
                                  <Check className="h-3.5 w-3.5 text-primary" /> Included
                                </span>
                              </SelectItem>
                              <SelectItem value="optional">
                                <span className="flex items-center gap-1.5">
                                  <PlusIcon className="h-3.5 w-3.5 text-amber-600" /> Optional
                                </span>
                              </SelectItem>
                              <SelectItem value="locked">
                                <span className="flex items-center gap-1.5">
                                  <Lock className="h-3.5 w-3.5 text-destructive" /> Locked
                                </span>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          {inclusion === "optional" && (
                            <div className="flex items-center gap-1">
                              <Label className="text-xs">Discount %</Label>
                              <Input
                                type="number"
                                className="w-20 h-9"
                                defaultValue={link?.discount_percent ?? 0}
                                onBlur={(e) =>
                                  upsertLink(
                                    activeBundle.id,
                                    svc.id,
                                    inclusion,
                                    Number(e.target.value) || 0,
                                  )
                                }
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2 flex-wrap">
                      <span>Market prices for {activeBundle.name_en}</span>
                      <Badge variant="outline" className="text-[10px] gap-1 font-normal">
                        🌍 EG ×0.5 · GCC ×1.5 · Global ×2
                      </Badge>
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                      Enter the Egypt price below — Gulf and Global prices are calculated
                      automatically using the regional multiplier system.
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {markets.map((m) => {
                      const isEgypt = m.code === "eg";
                      const stored = getBundlePrice(prices, activeBundle.id, m.id);
                      const derived = !isEgypt
                        ? deriveRegionPrice(
                            getBundlePrice(
                              prices,
                              activeBundle.id,
                              markets.find((x) => x.code === "eg")?.id ?? "",
                            ) ?? null,
                            { id: m.id, code: m.code, currency: m.currency },
                          )
                        : null;
                      const display = isEgypt ? stored : derived;
                      return (
                        <PriceRow
                          key={m.id}
                          marketName={`${m.name_en} (${m.currency})`}
                          isEditable={isEgypt}
                          isDerived={!isEgypt}
                          minC={display?.min_price_cents ?? 0}
                          maxC={display?.max_price_cents ?? 0}
                          monthlyC={display?.monthly_price_cents ?? 0}
                          onSave={(min, max, mo) => upsertPrice(activeBundle.id, m.id, min, max, mo)}
                        />
                      );
                    })}
                  </CardContent>
                </Card>
              </>
            )}
          </TabsContent>
        </Tabs>
      )}
    </AdminLayout>
  );
};

// ============ Sub-components ============

const BundleEditor = ({
  bundle,
  onSave,
  onDelete,
}: {
  bundle: Bundle;
  onSave: (b: Bundle) => void;
  onDelete: () => void;
}) => {
  const [b, setB] = useState(bundle);
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          {b.name_en}
          {b.is_recommended && <Badge className="bg-amber-500 text-white">🔥</Badge>}
          {!b.active && <Badge variant="outline">Inactive</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Code" value={b.code} onChange={(v) => setB({ ...b, code: v })} />
          <Field label="Tier rank" type="number" value={String(b.tier_rank)} onChange={(v) => setB({ ...b, tier_rank: Number(v) || 1 })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Name (EN)" value={b.name_en} onChange={(v) => setB({ ...b, name_en: v })} />
          <Field label="Name (AR)" value={b.name_ar} onChange={(v) => setB({ ...b, name_ar: v })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Tagline (EN)" value={b.tagline_en ?? ""} onChange={(v) => setB({ ...b, tagline_en: v })} />
          <Field label="Tagline (AR)" value={b.tagline_ar ?? ""} onChange={(v) => setB({ ...b, tagline_ar: v })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Badge (EN)" value={b.badge_en ?? ""} onChange={(v) => setB({ ...b, badge_en: v })} />
          <Field label="Badge (AR)" value={b.badge_ar ?? ""} onChange={(v) => setB({ ...b, badge_ar: v })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <TextArea label="Description (EN)" value={b.description_en ?? ""} onChange={(v) => setB({ ...b, description_en: v })} />
          <TextArea label="Description (AR)" value={b.description_ar ?? ""} onChange={(v) => setB({ ...b, description_ar: v })} />
        </div>
        <div className="flex items-center gap-4 pt-1">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={b.is_recommended} onCheckedChange={(v) => setB({ ...b, is_recommended: v })} />
            Recommended
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={b.active} onCheckedChange={(v) => setB({ ...b, active: v })} />
            Active
          </label>
          <div className="flex items-center gap-1 ms-auto">
            <Label className="text-xs">Pos</Label>
            <Input
              type="number"
              className="w-16 h-9"
              value={b.position}
              onChange={(e) => setB({ ...b, position: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button size="sm" variant="outline" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button size="sm" onClick={() => onSave(b)}>
            <Save className="h-4 w-4 me-1" /> Save
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const ServiceEditor = ({
  service,
  onSave,
  onDelete,
}: {
  service: BundleService;
  onSave: (s: BundleService) => void;
  onDelete: () => void;
}) => {
  const [s, setS] = useState(service);
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{s.name_en}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Code" value={s.code} onChange={(v) => setS({ ...s, code: v })} />
          <Field label="Icon (lucide)" value={s.icon ?? ""} onChange={(v) => setS({ ...s, icon: v })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Name (EN)" value={s.name_en} onChange={(v) => setS({ ...s, name_en: v })} />
          <Field label="Name (AR)" value={s.name_ar} onChange={(v) => setS({ ...s, name_ar: v })} />
        </div>
        <Field
          label="Base price (cents)"
          type="number"
          value={String(s.base_price_cents)}
          onChange={(v) => setS({ ...s, base_price_cents: Number(v) || 0 })}
        />
        <div className="flex items-center gap-4 pt-1">
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={s.active} onCheckedChange={(v) => setS({ ...s, active: v })} />
            Active
          </label>
          <div className="flex items-center gap-1 ms-auto">
            <Label className="text-xs">Pos</Label>
            <Input
              type="number"
              className="w-16 h-9"
              value={s.position}
              onChange={(e) => setS({ ...s, position: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button size="sm" variant="outline" onClick={onDelete}>
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button size="sm" onClick={() => onSave(s)}>
            <Save className="h-4 w-4 me-1" /> Save
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const PriceRow = ({
  marketName,
  minC,
  maxC,
  monthlyC,
  onSave,
  isEditable = true,
  isDerived = false,
}: {
  marketName: string;
  minC: number;
  maxC: number;
  monthlyC: number;
  onSave: (min: number, max: number, mo: number) => void;
  isEditable?: boolean;
  isDerived?: boolean;
}) => {
  const [min, setMin] = useState(minC);
  const [max, setMax] = useState(maxC);
  const [mo, setMo] = useState(monthlyC);

  // Derived rows are read-only — they always reflect the current Egypt baseline.
  const displayMin = isDerived ? minC : min;
  const displayMax = isDerived ? maxC : max;
  const displayMo = isDerived ? monthlyC : mo;

  return (
    <div
      className={`flex flex-wrap items-end gap-3 border rounded-lg p-3 ${
        isDerived ? "border-dashed border-border/60 bg-muted/30" : "border-border"
      }`}
    >
      <div className="min-w-[160px]">
        <div className="font-semibold flex items-center gap-1.5">
          {marketName}
          {isDerived && (
            <Badge variant="outline" className="text-[9px] gap-1 font-normal">
              <Calculator className="h-2.5 w-2.5" /> auto
            </Badge>
          )}
        </div>
        {isDerived && (
          <div className="text-[10px] text-muted-foreground mt-0.5">
            Calculated from Egypt × multiplier
          </div>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 flex-1 min-w-[300px]">
        <NumField
          label="Min (cents)"
          value={displayMin}
          onChange={setMin}
          disabled={!isEditable}
        />
        <NumField
          label="Max (cents)"
          value={displayMax}
          onChange={setMax}
          disabled={!isEditable}
        />
        <NumField
          label="Monthly (cents)"
          value={displayMo}
          onChange={setMo}
          disabled={!isEditable}
        />
      </div>
      {isEditable && (
        <Button size="sm" onClick={() => onSave(min, max, mo)}>
          <Save className="h-4 w-4 me-1" /> Save
        </Button>
      )}
    </div>
  );
};

const Field = ({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) => (
  <div>
    <Label className="text-xs">{label}</Label>
    <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="h-9" />
  </div>
);

const NumField = ({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) => (
  <div>
    <Label className="text-xs">{label}</Label>
    <Input
      type="number"
      value={value}
      onChange={(e) => onChange(Number(e.target.value) || 0)}
      disabled={disabled}
      className="h-9"
    />
  </div>
);

const TextArea = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) => (
  <div>
    <Label className="text-xs">{label}</Label>
    <Textarea value={value} onChange={(e) => onChange(e.target.value)} rows={2} />
  </div>
);

export default AdminBundles;
