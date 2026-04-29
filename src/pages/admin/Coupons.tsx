import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, Tag, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

interface Coupon {
  id: string;
  code: string;
  description: string | null;
  coupon_type: "percentage" | "fixed";
  value: number;
  applies_to: "setup" | "monthly" | "both";
  max_redemptions: number | null;
  redemption_count: number;
  per_user_limit: number | null;
  starts_at: string | null;
  expires_at: string | null;
  active: boolean;
  created_at: string;
}

const empty: Partial<Coupon> = {
  code: "",
  description: "",
  coupon_type: "percentage",
  value: 10,
  applies_to: "both",
  per_user_limit: 1,
  active: true,
};

export default function AdminCoupons() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState<Coupon[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Partial<Coupon>>(empty);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("discount_coupons")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setList((data ?? []) as Coupon[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setForm(empty);
    setOpen(true);
  };
  const openEdit = (c: Coupon) => {
    setForm(c);
    setOpen(true);
  };

  const save = async () => {
    if (!form.code || !form.value) {
      toast.error(ar ? "الكود والقيمة مطلوبة" : "Code and value are required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code!.toUpperCase().trim(),
        description: form.description ?? null,
        coupon_type: form.coupon_type ?? "percentage",
        value: Number(form.value),
        applies_to: form.applies_to ?? "both",
        max_redemptions: form.max_redemptions ?? null,
        per_user_limit: form.per_user_limit ?? null,
        starts_at: form.starts_at ?? null,
        expires_at: form.expires_at ?? null,
        active: form.active ?? true,
      };
      if (form.id) {
        const { error } = await supabase
          .from("discount_coupons")
          .update(payload)
          .eq("id", form.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("discount_coupons").insert(payload);
        if (error) throw error;
      }
      toast.success(ar ? "تم الحفظ" : "Saved");
      setOpen(false);
      load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (c: Coupon) => {
    const { error } = await supabase
      .from("discount_coupons")
      .update({ active: !c.active })
      .eq("id", c.id);
    if (error) toast.error(error.message);
    else load();
  };

  const remove = async (c: Coupon) => {
    if (!confirm(ar ? `حذف الكوبون ${c.code}؟` : `Delete coupon ${c.code}?`)) return;
    const { error } = await supabase.from("discount_coupons").delete().eq("id", c.id);
    if (error) toast.error(error.message);
    else load();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2">
              <Tag className="h-6 w-6 text-primary" />
              {ar ? "كوبونات الخصم" : "Discount Coupons"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {ar
                ? "أنشئ أكواد خصم تطبق على رسوم التأسيس أو الاشتراك الشهري"
                : "Create promo codes that apply to setup fees or monthly subscriptions"}
            </p>
          </div>
          <Button onClick={openNew}>
            <Plus className="h-4 w-4" />
            {ar ? "كوبون جديد" : "New coupon"}
          </Button>
        </div>

        {loading ? (
          <div className="grid place-items-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : list.length === 0 ? (
          <Card className="p-10 text-center text-muted-foreground">
            {ar ? "لا توجد كوبونات بعد" : "No coupons yet"}
          </Card>
        ) : (
          <div className="grid gap-3">
            {list.map((c) => (
              <Card key={c.id} className="p-4 flex items-center gap-4 flex-wrap">
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-lg">{c.code}</span>
                    {c.active ? (
                      <Badge className="bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30">
                        {ar ? "مفعّل" : "Active"}
                      </Badge>
                    ) : (
                      <Badge variant="outline">{ar ? "موقوف" : "Inactive"}</Badge>
                    )}
                    <Badge variant="outline">
                      {c.coupon_type === "percentage" ? `${c.value}%` : `${c.value}`}
                    </Badge>
                    <Badge variant="secondary">
                      {c.applies_to === "setup"
                        ? ar
                          ? "تأسيس"
                          : "Setup"
                        : c.applies_to === "monthly"
                          ? ar
                            ? "شهري"
                            : "Monthly"
                          : ar
                            ? "الاثنان"
                            : "Both"}
                    </Badge>
                  </div>
                  {c.description && (
                    <div className="text-sm text-muted-foreground mt-1">{c.description}</div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1">
                    {ar ? "الاستخدامات: " : "Uses: "}
                    {c.redemption_count}
                    {c.max_redemptions ? ` / ${c.max_redemptions}` : ""}
                    {c.expires_at &&
                      ` • ${ar ? "ينتهي: " : "Expires: "}${new Date(c.expires_at).toLocaleDateString()}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Switch checked={c.active} onCheckedChange={() => toggle(c)} />
                  <Button size="icon" variant="ghost" onClick={() => openEdit(c)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => remove(c)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>
                {form.id
                  ? ar
                    ? "تعديل كوبون"
                    : "Edit coupon"
                  : ar
                    ? "كوبون جديد"
                    : "New coupon"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>{ar ? "الكود" : "Code"}</Label>
                <Input
                  value={form.code ?? ""}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="LAUNCH20"
                  className="font-mono uppercase"
                />
              </div>
              <div>
                <Label>{ar ? "الوصف (اختياري)" : "Description (optional)"}</Label>
                <Input
                  value={form.description ?? ""}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{ar ? "النوع" : "Type"}</Label>
                  <Select
                    value={form.coupon_type ?? "percentage"}
                    onValueChange={(v) =>
                      setForm({ ...form, coupon_type: v as "percentage" | "fixed" })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">{ar ? "نسبة %" : "Percentage %"}</SelectItem>
                      <SelectItem value="fixed">{ar ? "مبلغ ثابت" : "Fixed amount"}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>{ar ? "القيمة" : "Value"}</Label>
                  <Input
                    type="number"
                    value={form.value ?? 0}
                    onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div>
                <Label>{ar ? "تطبق على" : "Applies to"}</Label>
                <Select
                  value={form.applies_to ?? "both"}
                  onValueChange={(v) =>
                    setForm({ ...form, applies_to: v as "setup" | "monthly" | "both" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="both">{ar ? "الاثنان" : "Both"}</SelectItem>
                    <SelectItem value="setup">{ar ? "تأسيس فقط" : "Setup only"}</SelectItem>
                    <SelectItem value="monthly">{ar ? "شهري فقط" : "Monthly only"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{ar ? "حد الاستخدام الكلي" : "Max redemptions"}</Label>
                  <Input
                    type="number"
                    value={form.max_redemptions ?? ""}
                    placeholder={ar ? "غير محدود" : "Unlimited"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        max_redemptions: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </div>
                <div>
                  <Label>{ar ? "حد لكل عميل" : "Per-user limit"}</Label>
                  <Input
                    type="number"
                    value={form.per_user_limit ?? ""}
                    placeholder="1"
                    onChange={(e) =>
                      setForm({
                        ...form,
                        per_user_limit: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{ar ? "يبدأ في" : "Starts at"}</Label>
                  <Input
                    type="datetime-local"
                    value={form.starts_at ? form.starts_at.slice(0, 16) : ""}
                    onChange={(e) =>
                      setForm({ ...form, starts_at: e.target.value || null })
                    }
                  />
                </div>
                <div>
                  <Label>{ar ? "ينتهي في" : "Expires at"}</Label>
                  <Input
                    type="datetime-local"
                    value={form.expires_at ? form.expires_at.slice(0, 16) : ""}
                    onChange={(e) =>
                      setForm({ ...form, expires_at: e.target.value || null })
                    }
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <Label>{ar ? "مفعّل" : "Active"}</Label>
                <Switch
                  checked={form.active ?? true}
                  onCheckedChange={(v) => setForm({ ...form, active: v })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                {ar ? "إلغاء" : "Cancel"}
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {ar ? "حفظ" : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
