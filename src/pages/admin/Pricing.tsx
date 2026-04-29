import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useI18n } from "@/lib/i18n";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  usePricingData, findPrice, planFeatures,
  type PricingPlan, type PricingMarket, type PricingFeature,
} from "@/hooks/use-pricing-data";
import { toast } from "sonner";
import { Plus, Trash2, Edit2, Star, DollarSign, Globe, Package, Sparkles } from "lucide-react";

export default function AdminPricing() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const { loading, markets, plans, prices, features, refresh } = usePricingData(true);

  return (
    <AdminLayout
      title={ar ? "إدارة الأسعار" : "Pricing Management"}
      description={ar ? "تحكم كامل في الباقات والأسعار والميزات والأسواق" : "Full control over plans, prices, features and markets"}
    >
      {loading ? (
        <div className="text-center py-12 text-muted-foreground">{ar ? "جاري التحميل..." : "Loading..."}</div>
      ) : (
        <Tabs defaultValue="plans" className="space-y-6">
          <TabsList className="grid grid-cols-2 sm:grid-cols-3 w-full sm:w-auto">
            <TabsTrigger value="plans" className="gap-2">
              <Package className="h-4 w-4" />{ar ? "الباقات" : "Plans"}
            </TabsTrigger>
            <TabsTrigger value="prices" className="gap-2">
              <DollarSign className="h-4 w-4" />{ar ? "الأسعار" : "Prices"}
            </TabsTrigger>
            <TabsTrigger value="markets" className="gap-2">
              <Globe className="h-4 w-4" />{ar ? "الأسواق" : "Markets"}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="plans" className="space-y-4">
            <PlansTab plans={plans} features={features} ar={ar} refresh={refresh} />
          </TabsContent>

          <TabsContent value="prices" className="space-y-4">
            <PricesTab plans={plans} markets={markets} prices={prices} ar={ar} refresh={refresh} />
          </TabsContent>

          <TabsContent value="markets" className="space-y-4">
            <MarketsTab markets={markets} ar={ar} refresh={refresh} />
          </TabsContent>
        </Tabs>
      )}
    </AdminLayout>
  );
}

// ============================================
// PLANS TAB
// ============================================
function PlansTab({
  plans, features, ar, refresh,
}: {
  plans: PricingPlan[]; features: PricingFeature[]; ar: boolean; refresh: () => Promise<void>;
}) {
  const [editingPlan, setEditingPlan] = useState<PricingPlan | null>(null);
  const [creatingPlan, setCreatingPlan] = useState(false);

  const deletePlan = async (id: string) => {
    const { error } = await supabase.from("pricing_plans").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(ar ? "تم حذف الباقة" : "Plan deleted");
    refresh();
  };

  return (
    <>
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold">{ar ? "كل الباقات" : "All Plans"}</h3>
        <Button onClick={() => setCreatingPlan(true)} className="gap-2">
          <Plus className="h-4 w-4" />{ar ? "باقة جديدة" : "New Plan"}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plans.map((p) => {
          const feats = planFeatures(features, p.id);
          return (
            <Card key={p.id} className={p.is_recommended ? "border-primary/50 ring-2 ring-primary/20" : ""}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {ar ? p.name_ar : p.name_en}
                      {p.is_recommended && <Star className="h-4 w-4 fill-primary text-primary" />}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {ar ? p.tagline_ar : p.tagline_en}
                    </CardDescription>
                  </div>
                  <div className="flex flex-col gap-1 items-end">
                    {!p.active && <Badge variant="secondary">{ar ? "متوقفة" : "Inactive"}</Badge>}
                    {p.is_custom_pricing && <Badge variant="outline">{ar ? "حسب الطلب" : "Custom"}</Badge>}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-xs text-muted-foreground uppercase tracking-wider">
                  {ar ? "الميزات" : "Features"} ({feats.length})
                </div>
                <ul className="space-y-1 text-sm max-h-32 overflow-auto">
                  {feats.map((f) => (
                    <li key={f.id} className={f.included ? "" : "opacity-40 line-through"}>
                      • {ar ? f.label_ar : f.label_en}
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2 pt-2">
                  <Button size="sm" variant="outline" onClick={() => setEditingPlan(p)} className="flex-1 gap-1">
                    <Edit2 className="h-3 w-3" />{ar ? "تعديل" : "Edit"}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="ghost" className="text-destructive">
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{ar ? "حذف الباقة؟" : "Delete plan?"}</AlertDialogTitle>
                        <AlertDialogDescription>
                          {ar ? "سيتم حذف الباقة مع كل أسعارها وميزاتها." : "This will delete the plan with all its prices and features."}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{ar ? "إلغاء" : "Cancel"}</AlertDialogCancel>
                        <AlertDialogAction onClick={() => deletePlan(p.id)} className="bg-destructive">
                          {ar ? "حذف" : "Delete"}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {(editingPlan || creatingPlan) && (
        <PlanEditor
          plan={editingPlan}
          features={editingPlan ? planFeatures(features, editingPlan.id) : []}
          ar={ar}
          onClose={() => { setEditingPlan(null); setCreatingPlan(false); }}
          onSaved={() => { refresh(); setEditingPlan(null); setCreatingPlan(false); }}
        />
      )}
    </>
  );
}

// ============================================
// PLAN EDITOR (create/edit a plan + its features)
// ============================================
function PlanEditor({
  plan, features, ar, onClose, onSaved,
}: {
  plan: PricingPlan | null;
  features: PricingFeature[];
  ar: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    code: plan?.code ?? "",
    name_en: plan?.name_en ?? "",
    name_ar: plan?.name_ar ?? "",
    tagline_en: plan?.tagline_en ?? "",
    tagline_ar: plan?.tagline_ar ?? "",
    description_en: plan?.description_en ?? "",
    description_ar: plan?.description_ar ?? "",
    is_recommended: plan?.is_recommended ?? false,
    is_custom_pricing: plan?.is_custom_pricing ?? false,
    active: plan?.active ?? true,
    position: plan?.position ?? 99,
    cta_label_en: plan?.cta_label_en ?? "Subscribe",
    cta_label_ar: plan?.cta_label_ar ?? "اشترك",
  });
  const [feats, setFeats] = useState<Array<Partial<PricingFeature> & { _new?: boolean; _delete?: boolean }>>(
    features.map((f) => ({ ...f })),
  );
  const [saving, setSaving] = useState(false);

  const addFeature = () => {
    setFeats([...feats, { _new: true, label_en: "", label_ar: "", included: true, position: feats.length + 1 }]);
  };

  const save = async () => {
    if (!form.code || !form.name_en || !form.name_ar) {
      return toast.error(ar ? "املأ كل الحقول الأساسية" : "Fill all required fields");
    }
    setSaving(true);
    try {
      let planId = plan?.id;
      if (plan) {
        const { error } = await supabase.from("pricing_plans").update(form).eq("id", plan.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("pricing_plans").insert(form).select("id").single();
        if (error) throw error;
        planId = data.id;
      }

      // Save features
      for (const f of feats) {
        if (f._delete && f.id) {
          await supabase.from("pricing_features").delete().eq("id", f.id);
        } else if (f._new) {
          if (f.label_en && f.label_ar) {
            await supabase.from("pricing_features").insert({
              plan_id: planId,
              label_en: f.label_en,
              label_ar: f.label_ar,
              included: f.included ?? true,
              position: f.position ?? 99,
            });
          }
        } else if (f.id) {
          await supabase.from("pricing_features").update({
            label_en: f.label_en,
            label_ar: f.label_ar,
            included: f.included,
            position: f.position,
          }).eq("id", f.id);
        }
      }

      toast.success(ar ? "تم الحفظ" : "Saved");
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{plan ? (ar ? "تعديل الباقة" : "Edit Plan") : (ar ? "باقة جديدة" : "New Plan")}</DialogTitle>
          <DialogDescription>
            {ar ? "تحكم كامل في كل تفاصيل الباقة" : "Full control over plan details"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>{ar ? "الكود (مثل: starter)" : "Code (e.g. starter)"}</Label>
              <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} disabled={!!plan} />
            </div>
            <div>
              <Label>{ar ? "الترتيب" : "Position"}</Label>
              <Input type="number" value={form.position} onChange={(e) => setForm({ ...form, position: +e.target.value })} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Name (EN)</Label>
              <Input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
            </div>
            <div>
              <Label>الاسم (AR)</Label>
              <Input value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} dir="rtl" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tagline (EN)</Label>
              <Input value={form.tagline_en ?? ""} onChange={(e) => setForm({ ...form, tagline_en: e.target.value })} />
            </div>
            <div>
              <Label>الوصف القصير (AR)</Label>
              <Input value={form.tagline_ar ?? ""} onChange={(e) => setForm({ ...form, tagline_ar: e.target.value })} dir="rtl" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>CTA (EN)</Label>
              <Input value={form.cta_label_en ?? ""} onChange={(e) => setForm({ ...form, cta_label_en: e.target.value })} />
            </div>
            <div>
              <Label>زر الإجراء (AR)</Label>
              <Input value={form.cta_label_ar ?? ""} onChange={(e) => setForm({ ...form, cta_label_ar: e.target.value })} dir="rtl" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 p-4 rounded-lg bg-muted/30 border">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
              {ar ? "مفعّلة" : "Active"}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.is_recommended} onCheckedChange={(v) => setForm({ ...form, is_recommended: v })} />
              {ar ? "موصى بها" : "Recommended"}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.is_custom_pricing} onCheckedChange={(v) => setForm({ ...form, is_custom_pricing: v })} />
              {ar ? "حسب الطلب" : "Custom price"}
            </label>
          </div>

          {/* Features */}
          <div className="border-t pt-4">
            <div className="flex justify-between items-center mb-3">
              <h4 className="font-bold flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                {ar ? "الميزات" : "Features"}
              </h4>
              <Button size="sm" variant="outline" onClick={addFeature} className="gap-1">
                <Plus className="h-3 w-3" />{ar ? "إضافة" : "Add"}
              </Button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {feats.map((f, i) => f._delete ? null : (
                <div key={f.id ?? `new-${i}`} className="flex gap-2 items-center p-2 rounded border bg-card">
                  <Switch
                    checked={f.included ?? true}
                    onCheckedChange={(v) => setFeats(feats.map((x, j) => j === i ? { ...x, included: v } : x))}
                  />
                  <Input
                    placeholder="EN label"
                    value={f.label_en ?? ""}
                    onChange={(e) => setFeats(feats.map((x, j) => j === i ? { ...x, label_en: e.target.value } : x))}
                    className="flex-1"
                  />
                  <Input
                    placeholder="التسمية بالعربي"
                    value={f.label_ar ?? ""}
                    onChange={(e) => setFeats(feats.map((x, j) => j === i ? { ...x, label_ar: e.target.value } : x))}
                    className="flex-1"
                    dir="rtl"
                  />
                  <Button
                    size="sm" variant="ghost"
                    onClick={() => setFeats(feats.map((x, j) => j === i ? { ...x, _delete: true } : x))}
                    className="text-destructive"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              ))}
              {feats.filter(f => !f._delete).length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  {ar ? "لا توجد ميزات بعد" : "No features yet"}
                </p>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{ar ? "إلغاء" : "Cancel"}</Button>
          <Button onClick={save} disabled={saving}>
            {saving ? (ar ? "جاري الحفظ..." : "Saving...") : (ar ? "حفظ" : "Save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================
// PRICES TAB — matrix of plan × market
// ============================================
function PricesTab({
  plans, markets, prices, ar, refresh,
}: {
  plans: PricingPlan[]; markets: PricingMarket[];
  prices: ReturnType<typeof usePricingData>["prices"];
  ar: boolean; refresh: () => Promise<void>;
}) {
  const [edits, setEdits] = useState<Record<string, { setup: string; monthly: string; discount: string }>>({});
  const [saving, setSaving] = useState(false);

  const key = (planId: string, marketId: string) => `${planId}__${marketId}`;

  const getValue = (planId: string, marketId: string, field: "setup" | "monthly" | "discount") => {
    const k = key(planId, marketId);
    if (edits[k]?.[field] !== undefined) return edits[k][field];
    const p = findPrice(prices, planId, marketId);
    if (!p) return "0";
    if (field === "setup") return String(p.setup_amount_cents / 100);
    if (field === "monthly") return String(p.monthly_amount_cents / 100);
    return String(p.yearly_discount_percent);
  };

  const setValue = (planId: string, marketId: string, field: "setup" | "monthly" | "discount", value: string) => {
    const k = key(planId, marketId);
    setEdits({
      ...edits,
      [k]: {
        setup: edits[k]?.setup ?? getValue(planId, marketId, "setup"),
        monthly: edits[k]?.monthly ?? getValue(planId, marketId, "monthly"),
        discount: edits[k]?.discount ?? getValue(planId, marketId, "discount"),
        [field]: value,
      },
    });
  };

  const saveAll = async () => {
    setSaving(true);
    try {
      for (const k of Object.keys(edits)) {
        const [planId, marketId] = k.split("__");
        const e = edits[k];
        const setupCents = Math.round(parseFloat(e.setup || "0") * 100);
        const monthlyCents = Math.round(parseFloat(e.monthly || "0") * 100);
        const discount = parseFloat(e.discount || "20");
        const existing = findPrice(prices, planId, marketId);
        if (existing) {
          await supabase.from("pricing_market_prices").update({
            setup_amount_cents: setupCents,
            monthly_amount_cents: monthlyCents,
            yearly_discount_percent: discount,
          }).eq("id", existing.id);
        } else {
          await supabase.from("pricing_market_prices").insert({
            plan_id: planId, market_id: marketId,
            setup_amount_cents: setupCents,
            monthly_amount_cents: monthlyCents,
            yearly_discount_percent: discount,
          });
        }
      }
      toast.success(ar ? "تم حفظ الأسعار" : "Prices saved");
      setEdits({});
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  const dirty = Object.keys(edits).length > 0;

  return (
    <>
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-bold">{ar ? "مصفوفة الأسعار" : "Pricing Matrix"}</h3>
          <p className="text-sm text-muted-foreground">
            {ar ? "السعر بالعملة الأساسية للسوق (مش سنتات)" : "Prices in market's main currency (not cents)"}
          </p>
        </div>
        {dirty && (
          <Button onClick={saveAll} disabled={saving}>
            {saving ? (ar ? "جاري الحفظ..." : "Saving...") : (ar ? "حفظ التغييرات" : "Save Changes")}
          </Button>
        )}
      </div>

      <div className="space-y-6">
        {plans.map((p) => (
          <Card key={p.id}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                {ar ? p.name_ar : p.name_en}
                {p.is_recommended && <Star className="h-4 w-4 fill-primary text-primary" />}
                {p.is_custom_pricing && <Badge variant="outline">{ar ? "حسب الطلب" : "Custom"}</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-start p-2 font-medium text-muted-foreground">{ar ? "السوق" : "Market"}</th>
                      <th className="text-start p-2 font-medium text-muted-foreground">{ar ? "إعداد" : "Setup"}</th>
                      <th className="text-start p-2 font-medium text-muted-foreground">{ar ? "شهري" : "Monthly"}</th>
                      <th className="text-start p-2 font-medium text-muted-foreground">{ar ? "خصم سنوي %" : "Yearly %"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {markets.map((m) => (
                      <tr key={m.id} className="border-b last:border-0">
                        <td className="p-2 font-medium">
                          {ar ? m.name_ar : m.name_en}
                          <span className="text-xs text-muted-foreground ms-2">({m.currency})</span>
                        </td>
                        <td className="p-2">
                          <Input
                            type="number"
                            value={getValue(p.id, m.id, "setup")}
                            onChange={(e) => setValue(p.id, m.id, "setup", e.target.value)}
                            className="w-32"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            type="number"
                            value={getValue(p.id, m.id, "monthly")}
                            onChange={(e) => setValue(p.id, m.id, "monthly", e.target.value)}
                            className="w-32"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            type="number"
                            value={getValue(p.id, m.id, "discount")}
                            onChange={(e) => setValue(p.id, m.id, "discount", e.target.value)}
                            className="w-24"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}

// ============================================
// MARKETS TAB
// ============================================
function MarketsTab({
  markets, ar, refresh,
}: {
  markets: PricingMarket[]; ar: boolean; refresh: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<PricingMarket | null>(null);
  const [creating, setCreating] = useState(false);

  const toggle = async (m: PricingMarket) => {
    await supabase.from("pricing_markets").update({ enabled: !m.enabled }).eq("id", m.id);
    refresh();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("pricing_markets").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(ar ? "تم الحذف" : "Deleted");
    refresh();
  };

  return (
    <>
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold">{ar ? "الأسواق المتاحة" : "Available Markets"}</h3>
        <Button onClick={() => setCreating(true)} className="gap-2">
          <Plus className="h-4 w-4" />{ar ? "سوق جديد" : "New Market"}
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {markets.map((m) => (
          <Card key={m.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-bold">{ar ? m.name_ar : m.name_en}</div>
                  <div className="text-xs text-muted-foreground">
                    {m.code} • {m.currency} ({m.currency_symbol})
                  </div>
                </div>
                <Switch checked={m.enabled} onCheckedChange={() => toggle(m)} />
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditing(m)} className="flex-1 gap-1">
                  <Edit2 className="h-3 w-3" />{ar ? "تعديل" : "Edit"}
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="ghost" className="text-destructive">
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{ar ? "حذف السوق؟" : "Delete market?"}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {ar ? "سيتم حذف كل أسعار الباقات الخاصة بهذا السوق." : "This will delete all plan prices for this market."}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{ar ? "إلغاء" : "Cancel"}</AlertDialogCancel>
                      <AlertDialogAction onClick={() => remove(m.id)} className="bg-destructive">
                        {ar ? "حذف" : "Delete"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(editing || creating) && (
        <MarketEditor
          market={editing}
          ar={ar}
          onClose={() => { setEditing(null); setCreating(false); }}
          onSaved={() => { refresh(); setEditing(null); setCreating(false); }}
        />
      )}
    </>
  );
}

function MarketEditor({
  market, ar, onClose, onSaved,
}: {
  market: PricingMarket | null; ar: boolean; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState({
    code: market?.code ?? "",
    name_en: market?.name_en ?? "",
    name_ar: market?.name_ar ?? "",
    currency: market?.currency ?? "USD",
    currency_symbol: market?.currency_symbol ?? "$",
    enabled: market?.enabled ?? true,
    position: market?.position ?? 99,
  });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      if (market) {
        await supabase.from("pricing_markets").update(form).eq("id", market.id);
      } else {
        await supabase.from("pricing_markets").insert(form);
      }
      toast.success(ar ? "تم الحفظ" : "Saved");
      onSaved();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{market ? (ar ? "تعديل السوق" : "Edit Market") : (ar ? "سوق جديد" : "New Market")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>{ar ? "الكود (مثل: eu)" : "Code (e.g. eu)"}</Label>
            <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} disabled={!!market} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Name (EN)</Label>
              <Input value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
            </div>
            <div>
              <Label>الاسم (AR)</Label>
              <Input value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} dir="rtl" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label>{ar ? "العملة" : "Currency"}</Label>
              <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
            </div>
            <div>
              <Label>{ar ? "الرمز" : "Symbol"}</Label>
              <Input value={form.currency_symbol} onChange={(e) => setForm({ ...form, currency_symbol: e.target.value })} />
            </div>
            <div>
              <Label>{ar ? "الترتيب" : "Position"}</Label>
              <Input type="number" value={form.position} onChange={(e) => setForm({ ...form, position: +e.target.value })} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={form.enabled} onCheckedChange={(v) => setForm({ ...form, enabled: v })} />
            {ar ? "مفعّل" : "Enabled"}
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{ar ? "إلغاء" : "Cancel"}</Button>
          <Button onClick={save} disabled={saving}>{saving ? "..." : (ar ? "حفظ" : "Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
