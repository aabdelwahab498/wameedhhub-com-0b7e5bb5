import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Clock, Loader2, RefreshCw, Receipt, FileText, MessageCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Database } from "@/integrations/supabase/types";
import { SubscriptionActionsDialog } from "@/components/admin/SubscriptionActionsDialog";

type OrderStatus = Database["public"]["Enums"]["subscription_order_status"];

interface OrderRow {
  id: string;
  client_email: string;
  client_name: string | null;
  client_phone: string | null;
  billing: string;
  setup_amount_cents: number;
  monthly_amount_cents: number;
  total_amount_cents: number;
  discount_amount_cents: number | null;
  coupon_code: string | null;
  currency: string;
  status: OrderStatus;
  stripe_session_id: string | null;
  created_at: string;
  activated_at: string | null;
  current_period_end: string | null;
  next_renewal_at: string | null;
  auto_renew: boolean | null;
  plan: { name_en: string; name_ar: string; code: string } | null;
  market: { name_en: string; name_ar: string; code: string } | null;
}

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending_payment: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  awaiting_review: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  cancelled: "bg-red-500/15 text-red-700 dark:text-red-300",
  expired: "bg-muted text-muted-foreground",
};

const STATUS_ICONS: Record<OrderStatus, typeof Clock> = {
  pending_payment: Clock,
  awaiting_review: Receipt,
  active: CheckCircle2,
  cancelled: XCircle,
  expired: XCircle,
};

export default function AdminSubscriptions() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("subscription_orders")
      .select(
        "id, client_email, client_name, client_phone, billing, setup_amount_cents, monthly_amount_cents, total_amount_cents, discount_amount_cents, coupon_code, currency, status, stripe_session_id, created_at, activated_at, current_period_end, next_renewal_at, auto_renew, plan:pricing_plans(name_en, name_ar, code), market:pricing_markets(name_en, name_ar, code)",
      )
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setOrders((data as unknown as OrderRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: OrderStatus) => {
    setUpdatingId(id);
    try {
      const patch: { status: OrderStatus; activated_at?: string } = { status };
      if (status === "active") patch.activated_at = new Date().toISOString();
      const { error } = await supabase.from("subscription_orders").update(patch).eq("id", id);
      if (error) throw error;
      toast.success(ar ? "تم تحديث الحالة" : "Status updated");
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    } finally {
      setUpdatingId(null);
    }
  };

  const generateInvoice = async (orderId: string) => {
    setUpdatingId(orderId);
    try {
      const { data, error } = await supabase.functions.invoke("generate-invoice", {
        body: { subscription_order_id: orderId },
      });
      if (error) throw error;
      const inv = (data as { invoice?: { invoice_number?: string } })?.invoice;
      toast.success(
        ar
          ? `تم إنشاء الفاتورة ${inv?.invoice_number ?? ""}`
          : `Invoice ${inv?.invoice_number ?? ""} created`,
      );
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = orders.filter((o) => {
    if (filter !== "all" && o.status !== filter) return false;
    if (planFilter !== "all" && o.plan?.code !== planFilter) return false;
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      const blob = `${o.client_email} ${o.client_name ?? ""} ${o.client_phone ?? ""} ${o.coupon_code ?? ""} ${o.plan?.name_en ?? ""} ${o.plan?.name_ar ?? ""}`.toLowerCase();
      if (!blob.includes(s)) return false;
    }
    return true;
  });
  const planOptions = Array.from(new Map(orders.filter(o => o.plan).map(o => [o.plan!.code, o.plan!])).values());

  const fmt = (cents: number, currency: string) =>
    currency === "USD"
      ? `$${(cents / 100).toLocaleString()}`
      : `${(cents / 100).toLocaleString()} ${currency}`;

  const counts = {
    all: orders.length,
    pending_payment: orders.filter((o) => o.status === "pending_payment").length,
    awaiting_review: orders.filter((o) => o.status === "awaiting_review").length,
    active: orders.filter((o) => o.status === "active").length,
  };

  return (
    <AdminLayout
      title={ar ? "طلبات الاشتراك" : "Subscription Orders"}
      description={ar ? "كل طلبات الباقات اللي العملاء اختاروها" : "All subscription orders submitted by clients"}
    >
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{ar ? "الإجمالي" : "Total"}</div>
            <div className="text-2xl font-extrabold">{counts.all}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{ar ? "بانتظار الدفع" : "Pending payment"}</div>
            <div className="text-2xl font-extrabold text-amber-600">{counts.pending_payment}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{ar ? "بانتظار المراجعة" : "Awaiting review"}</div>
            <div className="text-2xl font-extrabold text-blue-600">{counts.awaiting_review}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{ar ? "مفعّلة" : "Active"}</div>
            <div className="text-2xl font-extrabold text-emerald-600">{counts.active}</div>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={ar ? "بحث: عميل / إيميل / هاتف / كوبون…" : "Search: client / email / phone / coupon…"}
              className="pe-10"
            />
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as OrderStatus | "all")}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{ar ? "كل الحالات" : "All statuses"}</SelectItem>
              <SelectItem value="pending_payment">{ar ? "بانتظار الدفع" : "Pending payment"}</SelectItem>
              <SelectItem value="awaiting_review">{ar ? "بانتظار المراجعة" : "Awaiting review"}</SelectItem>
              <SelectItem value="active">{ar ? "مفعّلة" : "Active"}</SelectItem>
              <SelectItem value="cancelled">{ar ? "ملغاة" : "Cancelled"}</SelectItem>
              <SelectItem value="expired">{ar ? "منتهية" : "Expired"}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={planFilter} onValueChange={setPlanFilter}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{ar ? "كل الباقات" : "All plans"}</SelectItem>
              {planOptions.map((p) => (
                <SelectItem key={p.code} value={p.code}>{ar ? p.name_ar : p.name_en}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="h-4 w-4" />
            {ar ? "تحديث" : "Refresh"}
          </Button>
          <div className="text-xs text-muted-foreground ms-auto">{filtered.length} / {orders.length}</div>
        </div>

        <Card>
          {loading ? (
            <div className="p-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              {ar ? "لا توجد طلبات" : "No orders found"}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{ar ? "العميل" : "Client"}</TableHead>
                  <TableHead>{ar ? "الباقة" : "Plan"}</TableHead>
                  <TableHead>{ar ? "السوق" : "Market"}</TableHead>
                  <TableHead>{ar ? "الفوترة" : "Billing"}</TableHead>
                  <TableHead>{ar ? "الإجمالي" : "Total"}</TableHead>
                  <TableHead>{ar ? "الحالة" : "Status"}</TableHead>
                  <TableHead>{ar ? "التجديد" : "Renewal"}</TableHead>
                  <TableHead>{ar ? "التاريخ" : "Date"}</TableHead>
                  <TableHead>{ar ? "إجراءات" : "Actions"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((o) => {
                  const Icon = STATUS_ICONS[o.status];
                  return (
                    <TableRow key={o.id}>
                      <TableCell>
                        <div className="font-semibold text-sm">{o.client_name || "—"}</div>
                        <div className="text-xs text-muted-foreground">{o.client_email}</div>
                        {o.client_phone && (
                          <div className="text-xs text-muted-foreground">{o.client_phone}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold text-sm">
                          {o.plan ? (ar ? o.plan.name_ar : o.plan.name_en) : "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {o.market ? (ar ? o.market.name_ar : o.market.name_en) : "—"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {o.billing === "yearly" ? (ar ? "سنوي" : "Yearly") : (ar ? "شهري" : "Monthly")}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-bold">{fmt(o.total_amount_cents, o.currency)}</TableCell>
                      <TableCell>
                        <Badge className={`${STATUS_STYLES[o.status]} gap-1`}>
                          <Icon className="h-3 w-3" />
                          {ar
                            ? {
                                pending_payment: "بانتظار الدفع",
                                awaiting_review: "بانتظار المراجعة",
                                active: "مفعّل",
                                cancelled: "ملغي",
                                expired: "منتهي",
                              }[o.status]
                            : o.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {o.current_period_end ? (
                          <div>
                            <div className="font-semibold">
                              {new Date(o.current_period_end).toLocaleDateString(ar ? "ar-EG" : undefined)}
                            </div>
                            <div className="text-muted-foreground">
                              {o.auto_renew ? (ar ? "تجديد تلقائي" : "Auto-renew") : (ar ? "بدون تجديد" : "No auto-renew")}
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                        {o.coupon_code && (
                          <Badge variant="outline" className="font-mono text-[10px] mt-1">
                            {o.coupon_code}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(o.created_at).toLocaleDateString(ar ? "ar-EG" : undefined)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Select
                            value={o.status}
                            onValueChange={(v) => updateStatus(o.id, v as OrderStatus)}
                            disabled={updatingId === o.id}
                          >
                            <SelectTrigger className="w-32 h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending_payment">Pending</SelectItem>
                              <SelectItem value="awaiting_review">Reviewing</SelectItem>
                              <SelectItem value="active">Activate</SelectItem>
                              <SelectItem value="cancelled">Cancel</SelectItem>
                              <SelectItem value="expired">Expire</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => generateInvoice(o.id)}
                            disabled={updatingId === o.id}
                            title={ar ? "إنشاء فاتورة" : "Generate invoice"}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          {o.client_phone && (
                            <Button
                              size="icon"
                              variant="ghost"
                              asChild
                              title={ar ? "فتح واتساب" : "Open WhatsApp"}
                            >
                              <a
                                href={`https://wa.me/${(o.client_phone ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(
                                  ar
                                    ? `مرحباً ${o.client_name || ""}، بخصوص اشتراكك في ${o.plan?.name_ar || o.plan?.name_en || ""}.`
                                    : `Hi ${o.client_name || ""}, regarding your ${o.plan?.name_en || ""} subscription.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <MessageCircle className="h-4 w-4 text-green-600" />
                              </a>
                            </Button>
                          )}
                          <SubscriptionActionsDialog orderId={o.id} clientEmail={o.client_email} onChanged={load} />
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>
    </AdminLayout>
  );
}
