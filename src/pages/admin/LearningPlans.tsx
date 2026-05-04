import { useEffect, useState, useCallback } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";
import { Plus, Save, Pencil, Crown, Star, Award, Sparkles } from "lucide-react";

type Tier = "basic" | "pro" | "vip";
type Plan = {
  id: string;
  code: string;
  tier: Tier;
  name_en: string; name_ar: string;
  tagline_en: string | null; tagline_ar: string | null;
  description_en: string | null; description_ar: string | null;
  badge_en: string | null; badge_ar: string | null;
  max_courses: number | null;
  certificates_enabled: boolean;
  progress_tracking_enabled: boolean;
  direct_support_enabled: boolean;
  early_access_enabled: boolean;
  exclusive_content_enabled: boolean;
  monthly_session_enabled: boolean;
  max_devices: number;
  features_en: string[];
  features_ar: string[];
  is_recommended: boolean;
  active: boolean;
  position: number;
};
type PlanPrice = {
  id: string;
  plan_id: string;
  market_code: string;
  currency: string;
  monthly_price_cents: number;
  yearly_price_cents: number;
  yearly_discount_percent: number;
};

const TIER_META: Record<Tier, { icon: typeof Crown; color: string }> = {
  basic: { icon: Star, color: "text-foreground/60" },
  pro: { icon: Crown, color: "text-primary" },
  vip: { icon: Award, color: "text-amber-500" },
};

const MARKETS = [
  { code: "eg", currency: "EGP", label_ar: "مصر 🇪🇬", label_en: "Egypt 🇪🇬" },
  { code: "intl", currency: "USD", label_ar: "دولي 🌍", label_en: "International 🌍" },
];

const LearningPlans = () => {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [plans, setPlans] = useState<Plan[]>([]);
  const [prices, setPrices] = useState<PlanPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Plan> | null>(null);
  const [editingPrices, setEditingPrices] = useState<Plan | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [p, pp] = await Promise.all([
      supabase.from("subscription_plans").select("*").order("position"),
      supabase.from("plan_market_prices").select("*"),
    ]);
    if (p.data) setPlans(p.data as unknown as Plan[]);
    if (pp.data) setPrices(pp.data as PlanPrice[]);
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const savePlan = async () => {
    if (!editing?.code || !editing?.tier || !editing?.name_en || !editing?.name_ar) {
      return toast.error(isAr ? "املأ الحقول المطلوبة" : "Fill required fields");
    }
    const payload = {
      code: editing.code,
      tier: editing.tier,
      name_en: editing.name_en,
      name_ar: editing.name_ar,
      tagline_en: editing.tagline_en ?? null,
      tagline_ar: editing.tagline_ar ?? null,
      description_en: editing.description_en ?? null,
      description_ar: editing.description_ar ?? null,
      badge_en: editing.badge_en ?? null,
      badge_ar: editing.badge_ar ?? null,
      max_courses: editing.max_courses ?? null,
      certificates_enabled: editing.certificates_enabled ?? false,
      progress_tracking_enabled: editing.progress_tracking_enabled ?? false,
      direct_support_enabled: editing.direct_support_enabled ?? false,
      early_access_enabled: editing.early_access_enabled ?? false,
      exclusive_content_enabled: editing.exclusive_content_enabled ?? false,
      monthly_session_enabled: editing.monthly_session_enabled ?? false,
      max_devices: editing.max_devices ?? 1,
      features_en: editing.features_en ?? [],
      features_ar: editing.features_ar ?? [],
      is_recommended: editing.is_recommended ?? false,
      active: editing.active ?? true,
      position: editing.position ?? plans.length,
    };
    const { error } = editing.id
      ? await supabase.from("subscription_plans").update(payload).eq("id", editing.id)
      : await supabase.from("subscription_plans").insert([payload]);
    if (error) return toast.error(error.message);
    toast.success(isAr ? "تم الحفظ" : "Saved");
    setEditing(null);
    refresh();
  };

  return (
    <AdminLayout
      title={isAr ? "خطط الاشتراك" : "Subscription Plans"}
      description={isAr ? "أدِر خطط Basic / Pro / VIP، الأسعار، والمميزات." : "Manage Basic / Pro / VIP plans, prices, and features."}
    >
      {loading ? (
        <div className="text-center text-muted-foreground py-12">{isAr ? "جاري التحميل..." : "Loading..."}</div>
      ) : (
        <>
          <div className="flex justify-between items-center mb-6">
            <p className="text-sm text-muted-foreground">
              {isAr ? "تغييرات الأسعار تنطبق على الاشتراكات الجديدة فقط — الموجودة تحتفظ بسعرها الأصلي حتى التجديد." : "Price changes apply to new subscriptions only. Existing keep their locked price."}
            </p>
            <Button onClick={() => setEditing({ tier: "basic", active: true, max_devices: 1, position: plans.length })}>
              <Plus className="h-4 w-4 me-1" /> {isAr ? "إضافة خطة" : "Add plan"}
            </Button>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {plans.map((plan) => {
              const Icon = TIER_META[plan.tier]?.icon ?? Star;
              const color = TIER_META[plan.tier]?.color ?? "";
              const planPrices = prices.filter((p) => p.plan_id === plan.id);
              return (
                <Card key={plan.id} className={`relative ${plan.is_recommended ? "border-primary border-2 shadow-elevate" : ""}`}>
                  {plan.is_recommended && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-bold px-3 py-1 rounded-full">
                      <Sparkles className="h-3 w-3 inline me-1" />
                      {isAr ? "الأفضل قيمة" : "Best value"}
                    </div>
                  )}
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Icon className={`h-5 w-5 ${color}`} />
                        <h3 className="font-bold text-lg">{isAr ? plan.name_ar : plan.name_en}</h3>
                      </div>
                      <Badge variant={plan.active ? "default" : "outline"}>{plan.tier}</Badge>
                    </div>
                    {(plan.tagline_ar || plan.tagline_en) && (
                      <p className="text-sm text-muted-foreground">{isAr ? plan.tagline_ar : plan.tagline_en}</p>
                    )}
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">{isAr ? "عدد الكورسات" : "Courses"}</span>
                        <span className="font-semibold">{plan.max_courses ?? (isAr ? "غير محدود" : "Unlimited")}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">{isAr ? "أجهزة" : "Devices"}</span>
                        <span className="font-semibold">{plan.max_devices}</span>
                      </div>
                      <FeatureRow label={isAr ? "شهادات" : "Certificates"} on={plan.certificates_enabled} />
                      <FeatureRow label={isAr ? "تتبع التقدم" : "Progress tracking"} on={plan.progress_tracking_enabled} />
                      <FeatureRow label={isAr ? "دعم مباشر" : "Direct support"} on={plan.direct_support_enabled} />
                      <FeatureRow label={isAr ? "وصول مبكر" : "Early access"} on={plan.early_access_enabled} />
                      <FeatureRow label={isAr ? "محتوى حصري" : "Exclusive content"} on={plan.exclusive_content_enabled} />
                      <FeatureRow label={isAr ? "جلسة شهرية" : "Monthly session"} on={plan.monthly_session_enabled} />
                    </div>
                    <div className="border-t border-border pt-3 space-y-1.5">
                      <div className="text-xs font-semibold text-muted-foreground mb-1">{isAr ? "الأسعار:" : "Prices:"}</div>
                      {planPrices.length === 0 && <div className="text-xs text-muted-foreground italic">{isAr ? "لا أسعار بعد" : "No prices set"}</div>}
                      {planPrices.map((pp) => (
                        <div key={pp.id} className="flex items-center justify-between text-xs">
                          <span>{MARKETS.find((m) => m.code === pp.market_code)?.[isAr ? "label_ar" : "label_en"] ?? pp.market_code}</span>
                          <span className="font-mono font-semibold">
                            {(pp.monthly_price_cents / 100).toLocaleString()} {pp.currency}/{isAr ? "شهر" : "mo"}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => setEditingPrices(plan)}>
                        {isAr ? "الأسعار" : "Prices"}
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => setEditing(plan)}>
                        <Pencil className="h-3 w-3 me-1" /> {isAr ? "تعديل" : "Edit"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Plan editor dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing?.id ? (isAr ? "تعديل خطة" : "Edit plan") : (isAr ? "خطة جديدة" : "New plan")}</DialogTitle>
          </DialogHeader>
          {editing && (
            <Tabs defaultValue="info">
              <TabsList>
                <TabsTrigger value="info">{isAr ? "البيانات" : "Info"}</TabsTrigger>
                <TabsTrigger value="features">{isAr ? "المميزات" : "Features"}</TabsTrigger>
                <TabsTrigger value="limits">{isAr ? "الحدود" : "Limits"}</TabsTrigger>
              </TabsList>
              <TabsContent value="info" className="space-y-3 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label={isAr ? "الكود" : "Code"} required>
                    <Input value={editing.code ?? ""} onChange={(e) => setEditing({ ...editing, code: e.target.value })} placeholder="basic_monthly" />
                  </Field>
                  <Field label={isAr ? "الفئة" : "Tier"} required>
                    <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={editing.tier ?? "basic"} onChange={(e) => setEditing({ ...editing, tier: e.target.value as Tier })}>
                      <option value="basic">Basic</option>
                      <option value="pro">Pro</option>
                      <option value="vip">VIP</option>
                    </select>
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={isAr ? "الاسم (AR)" : "Name (AR)"} required>
                    <Input value={editing.name_ar ?? ""} onChange={(e) => setEditing({ ...editing, name_ar: e.target.value })} />
                  </Field>
                  <Field label={isAr ? "الاسم (EN)" : "Name (EN)"} required>
                    <Input value={editing.name_en ?? ""} onChange={(e) => setEditing({ ...editing, name_en: e.target.value })} />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={isAr ? "وصف مختصر (AR)" : "Tagline (AR)"}>
                    <Input value={editing.tagline_ar ?? ""} onChange={(e) => setEditing({ ...editing, tagline_ar: e.target.value })} />
                  </Field>
                  <Field label={isAr ? "وصف مختصر (EN)" : "Tagline (EN)"}>
                    <Input value={editing.tagline_en ?? ""} onChange={(e) => setEditing({ ...editing, tagline_en: e.target.value })} />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label={isAr ? "وصف (AR)" : "Description (AR)"}>
                    <Textarea rows={2} value={editing.description_ar ?? ""} onChange={(e) => setEditing({ ...editing, description_ar: e.target.value })} />
                  </Field>
                  <Field label={isAr ? "وصف (EN)" : "Description (EN)"}>
                    <Textarea rows={2} value={editing.description_en ?? ""} onChange={(e) => setEditing({ ...editing, description_en: e.target.value })} />
                  </Field>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Field label={isAr ? "شارة (AR)" : "Badge (AR)"}>
                    <Input value={editing.badge_ar ?? ""} onChange={(e) => setEditing({ ...editing, badge_ar: e.target.value })} placeholder="الأكثر شعبية" />
                  </Field>
                  <Field label={isAr ? "شارة (EN)" : "Badge (EN)"}>
                    <Input value={editing.badge_en ?? ""} onChange={(e) => setEditing({ ...editing, badge_en: e.target.value })} placeholder="Most popular" />
                  </Field>
                  <Field label={isAr ? "الترتيب" : "Position"}>
                    <Input type="number" value={editing.position ?? 0} onChange={(e) => setEditing({ ...editing, position: Number(e.target.value) })} />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <ToggleField label={isAr ? "موصى بها (Best value)" : "Recommended (Best value)"} checked={editing.is_recommended ?? false} onChange={(v) => setEditing({ ...editing, is_recommended: v })} />
                  <ToggleField label={isAr ? "مفعّلة" : "Active"} checked={editing.active ?? true} onChange={(v) => setEditing({ ...editing, active: v })} />
                </div>
              </TabsContent>

              <TabsContent value="features" className="space-y-2 mt-4">
                <ToggleField label={isAr ? "شهادات إتمام" : "Completion certificates"} checked={editing.certificates_enabled ?? false} onChange={(v) => setEditing({ ...editing, certificates_enabled: v })} />
                <ToggleField label={isAr ? "تتبع التقدم" : "Progress tracking"} checked={editing.progress_tracking_enabled ?? false} onChange={(v) => setEditing({ ...editing, progress_tracking_enabled: v })} />
                <ToggleField label={isAr ? "دعم مباشر (واتساب/شات)" : "Direct support (WhatsApp/chat)"} checked={editing.direct_support_enabled ?? false} onChange={(v) => setEditing({ ...editing, direct_support_enabled: v })} />
                <ToggleField label={isAr ? "وصول مبكر للكورسات الجديدة" : "Early access to new courses"} checked={editing.early_access_enabled ?? false} onChange={(v) => setEditing({ ...editing, early_access_enabled: v })} />
                <ToggleField label={isAr ? "محتوى حصري" : "Exclusive content"} checked={editing.exclusive_content_enabled ?? false} onChange={(v) => setEditing({ ...editing, exclusive_content_enabled: v })} />
                <ToggleField label={isAr ? "جلسة شهرية / Q&A" : "Monthly session / Q&A"} checked={editing.monthly_session_enabled ?? false} onChange={(v) => setEditing({ ...editing, monthly_session_enabled: v })} />
              </TabsContent>

              <TabsContent value="limits" className="space-y-3 mt-4">
                <Field label={isAr ? "أقصى عدد كورسات (فارغ = غير محدود)" : "Max courses (empty = unlimited)"}>
                  <Input
                    type="number"
                    value={editing.max_courses ?? ""}
                    onChange={(e) => setEditing({ ...editing, max_courses: e.target.value ? Number(e.target.value) : null })}
                    placeholder={isAr ? "غير محدود" : "Unlimited"}
                  />
                </Field>
                <Field label={isAr ? "أقصى عدد أجهزة" : "Max devices"} required>
                  <Input
                    type="number"
                    value={editing.max_devices ?? 1}
                    onChange={(e) => setEditing({ ...editing, max_devices: Number(e.target.value) })}
                    min={1}
                  />
                </Field>
                <p className="text-xs text-muted-foreground">
                  {isAr ? "Basic: 1 جهاز · Pro: 2 أجهزة · VIP: 2-3 أجهزة (موصى به)" : "Basic: 1 device · Pro: 2 devices · VIP: 2-3 devices (recommended)"}
                </p>
              </TabsContent>
            </Tabs>
          )}
          <DialogFooter>
            <Button onClick={savePlan}><Save className="h-4 w-4 me-1" /> {isAr ? "حفظ" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Prices editor dialog */}
      <Dialog open={!!editingPrices} onOpenChange={(o) => !o && setEditingPrices(null)}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isAr ? "أسعار: " : "Prices: "}
              {editingPrices && (isAr ? editingPrices.name_ar : editingPrices.name_en)}
            </DialogTitle>
          </DialogHeader>
          {editingPrices && (
            <PricesEditor
              plan={editingPrices}
              prices={prices.filter((p) => p.plan_id === editingPrices.id)}
              isAr={isAr}
              onSaved={() => { refresh(); }}
            />
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

function PricesEditor({ plan, prices, isAr, onSaved }: { plan: Plan; prices: PlanPrice[]; isAr: boolean; onSaved: () => void }) {
  const [draft, setDraft] = useState<Record<string, { monthly: number; yearly: number; discount: number }>>(() => {
    const out: Record<string, { monthly: number; yearly: number; discount: number }> = {};
    for (const m of MARKETS) {
      const existing = prices.find((p) => p.market_code === m.code);
      out[m.code] = {
        monthly: existing ? existing.monthly_price_cents / 100 : 0,
        yearly: existing ? existing.yearly_price_cents / 100 : 0,
        discount: existing ? Number(existing.yearly_discount_percent) : 0,
      };
    }
    return out;
  });

  const save = async () => {
    const rows = MARKETS.map((m) => {
      const existing = prices.find((p) => p.market_code === m.code);
      return {
        id: existing?.id,
        plan_id: plan.id,
        market_code: m.code,
        currency: m.currency,
        monthly_price_cents: Math.round((draft[m.code]?.monthly ?? 0) * 100),
        yearly_price_cents: Math.round((draft[m.code]?.yearly ?? 0) * 100),
        yearly_discount_percent: draft[m.code]?.discount ?? 0,
      };
    });

    for (const r of rows) {
      const { id, ...payload } = r;
      const { error } = id
        ? await supabase.from("plan_market_prices").update(payload).eq("id", id)
        : await supabase.from("plan_market_prices").insert([payload]);
      if (error) return toast.error(`${r.market_code}: ${error.message}`);
    }
    toast.success(isAr ? "تم حفظ الأسعار" : "Prices saved");
    onSaved();
  };

  return (
    <div className="space-y-4">
      {MARKETS.map((m) => (
        <div key={m.code} className="rounded-lg border border-border p-4 space-y-3">
          <div className="font-semibold flex items-center justify-between">
            <span>{isAr ? m.label_ar : m.label_en}</span>
            <Badge variant="outline">{m.currency}</Badge>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Field label={isAr ? "شهري" : "Monthly"}>
              <Input type="number" value={draft[m.code]?.monthly ?? 0} onChange={(e) => setDraft({ ...draft, [m.code]: { ...draft[m.code], monthly: Number(e.target.value) } })} />
            </Field>
            <Field label={isAr ? "سنوي" : "Yearly"}>
              <Input type="number" value={draft[m.code]?.yearly ?? 0} onChange={(e) => setDraft({ ...draft, [m.code]: { ...draft[m.code], yearly: Number(e.target.value) } })} />
            </Field>
            <Field label={isAr ? "خصم سنوي %" : "Yearly disc %"}>
              <Input type="number" value={draft[m.code]?.discount ?? 0} onChange={(e) => setDraft({ ...draft, [m.code]: { ...draft[m.code], discount: Number(e.target.value) } })} />
            </Field>
          </div>
        </div>
      ))}
      <Button onClick={save} className="w-full"><Save className="h-4 w-4 me-2" /> {isAr ? "حفظ كل الأسعار" : "Save all prices"}</Button>
      <p className="text-xs text-muted-foreground">
        {isAr ? "ℹ️ المشتركون الحاليون يحتفظون بسعرهم الأصلي حتى التجديد." : "ℹ️ Existing subscribers keep their locked price until renewal."}
      </p>
    </div>
  );
}

function FeatureRow({ label, on }: { label: string; on: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={on ? "" : "text-muted-foreground line-through"}>{label}</span>
      <span className={on ? "text-primary" : "text-muted-foreground"}>{on ? "✓" : "—"}</span>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm">{label}{required && <span className="text-destructive ms-1">*</span>}</Label>
      {children}
    </div>
  );
}

function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border p-3">
      <Label className="text-sm">{label}</Label>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

export default LearningPlans;
