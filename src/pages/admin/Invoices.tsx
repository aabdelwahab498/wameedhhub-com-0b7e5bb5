import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileText, Loader2, Download, Search } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

interface Invoice {
  id: string;
  invoice_number: string;
  client_email: string;
  client_name: string | null;
  currency: string;
  total_cents: number;
  setup_cents: number;
  monthly_cents: number;
  discount_cents: number;
  plan_name: string | null;
  market_name: string | null;
  coupon_code: string | null;
  billing: string | null;
  status: "draft" | "issued" | "paid" | "void";
  issued_at: string;
  pdf_url: string | null;
}

export default function AdminInvoices() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [loading, setLoading] = useState(true);
  const [list, setList] = useState<Invoice[]>([]);
  const [q, setQ] = useState("");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("invoices")
      .select("*")
      .order("issued_at", { ascending: false });
    if (error) toast.error(error.message);
    setList((data ?? []) as Invoice[]);
    setLoading(false);
  };

  const [downloading, setDownloading] = useState<string | null>(null);

  const downloadPdf = async (inv: Invoice) => {
    setDownloading(inv.id);
    try {
      const { data, error } = await supabase.functions.invoke("generate-invoice", {
        body: { invoice_id: inv.id },
      });
      if (error) throw error;
      const url = (data as any)?.download_url;
      if (!url) throw new Error("No download URL");
      window.open(url, "_blank");
      if (!inv.pdf_url) load();
    } catch (e: any) {
      toast.error(e.message ?? "Failed to download");
    } finally {
      setDownloading(null);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = list.filter((i) => {
    if (!q) return true;
    const s = q.toLowerCase();
    return (
      i.invoice_number.toLowerCase().includes(s) ||
      i.client_email.toLowerCase().includes(s) ||
      (i.client_name?.toLowerCase().includes(s) ?? false)
    );
  });

  const fmt = (cents: number, currency: string) =>
    `${(cents / 100).toLocaleString()} ${currency}`;

  const statusBadge = (s: Invoice["status"]) => {
    const cls = {
      paid: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30",
      issued: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
      draft: "bg-muted text-muted-foreground",
      void: "bg-destructive/15 text-destructive border-destructive/30",
    }[s];
    return <Badge className={cls}>{s}</Badge>;
  };

  const totals = filtered.reduce(
    (acc, i) => {
      acc.count++;
      acc.total += i.total_cents;
      if (i.status === "paid") acc.paid += i.total_cents;
      return acc;
    },
    { count: 0, total: 0, paid: 0 },
  );

  return (
    <AdminLayout
      title={ar ? "الفواتير" : "Invoices"}
      description={ar ? "كل الفواتير المُولّدة من الاشتراكات" : "All invoices generated from subscriptions"}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{ar ? "إجمالي الفواتير" : "Total invoices"}</div>
            <div className="text-2xl font-extrabold">{totals.count}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{ar ? "إجمالي القيمة" : "Total value"}</div>
            <div className="text-2xl font-extrabold">{(totals.total / 100).toLocaleString()}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">{ar ? "مدفوع" : "Paid"}</div>
            <div className="text-2xl font-extrabold text-green-600">
              {(totals.paid / 100).toLocaleString()}
            </div>
          </Card>
        </div>

        <div className="relative max-w-md">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={ar ? "ابحث برقم فاتورة أو إيميل" : "Search by invoice # or email"}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="grid place-items-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <Card className="p-10 text-center text-muted-foreground">
            <FileText className="h-10 w-10 mx-auto mb-2 opacity-50" />
            {ar ? "لا توجد فواتير" : "No invoices"}
          </Card>
        ) : (
          <div className="grid gap-2">
            {filtered.map((i) => (
              <Card key={i.id} className="p-4 flex items-center gap-4 flex-wrap">
                <div className="flex-1 min-w-[200px]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold">{i.invoice_number}</span>
                    {statusBadge(i.status)}
                    {i.coupon_code && (
                      <Badge variant="outline" className="font-mono text-xs">
                        {i.coupon_code}
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm font-semibold mt-1">
                    {i.client_name || i.client_email}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {i.client_email} • {i.plan_name} • {i.billing}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(i.issued_at).toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-lg">{fmt(i.total_cents, i.currency)}</div>
                  {i.discount_cents > 0 && (
                    <div className="text-xs text-green-600">
                      -{fmt(i.discount_cents, i.currency)}
                    </div>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadPdf(i)}
                  disabled={downloading === i.id}
                >
                  {downloading === i.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  PDF
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
