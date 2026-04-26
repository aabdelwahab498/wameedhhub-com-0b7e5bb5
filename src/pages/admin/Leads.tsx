import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

type LeadStatus = "new" | "contacted" | "converted" | "lost";

interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: LeadStatus;
  source: string | null;
  created_at: string;
}

const statusVariant: Record<LeadStatus, string> = {
  new: "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30",
  contacted: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  converted: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  lost: "bg-muted text-muted-foreground border-border",
};

export default function AdminLeads() {
  const { t, lang, dir } = useI18n();
  const locale = lang === "ar" ? "ar-EG" : undefined;
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<LeadStatus | "all">("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data, error } = await supabase
      .from("leads")
      .select("id,name,email,phone,status,source,created_at")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setLeads((data ?? []) as Lead[]);
    setLoading(false);
  };

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (filter !== "all" && l.status !== filter) return false;
      if (search) {
        const s = search.toLowerCase();
        return l.name.toLowerCase().includes(s) ||
               l.email.toLowerCase().includes(s) ||
               (l.phone ?? "").toLowerCase().includes(s);
      }
      return true;
    });
  }, [leads, search, filter]);

  const updateStatus = async (id: string, status: LeadStatus) => {
    const { error } = await supabase.from("leads").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
    toast.success(t("admin.leads.statusUpdated"));
  };

  return (
    <AdminLayout title={t("admin.leads.title")} description={t("admin.leads.totalDesc").replace("{n}", String(leads.length))}>
      <div className="rounded-2xl bg-card border border-border shadow-card overflow-hidden">
        <div className="p-4 border-b border-border flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search className={`h-4 w-4 absolute ${dir === "rtl" ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 text-muted-foreground`} />
            <Input
              placeholder={t("admin.leads.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={dir === "rtl" ? "pr-9" : "pl-9"}
            />
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as LeadStatus | "all")}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("admin.leads.allStatuses")}</SelectItem>
              <SelectItem value="new">{t("lead.status.new")}</SelectItem>
              <SelectItem value="contacted">{t("lead.status.contacted")}</SelectItem>
              <SelectItem value="converted">{t("lead.status.converted")}</SelectItem>
              <SelectItem value="lost">{t("lead.status.lost")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin.leads.col.name")}</TableHead>
                <TableHead>{t("admin.leads.col.email")}</TableHead>
                <TableHead>{t("admin.leads.col.phone")}</TableHead>
                <TableHead>{t("admin.leads.col.source")}</TableHead>
                <TableHead>{t("admin.leads.col.status")}</TableHead>
                <TableHead>{t("admin.leads.col.created")}</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">{t("admin.loading")}</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">{t("admin.leads.empty")}</TableCell></TableRow>
              ) : filtered.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-medium">{l.name}</TableCell>
                  <TableCell className="text-sm">{l.email}</TableCell>
                  <TableCell className="text-sm">{l.phone || "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{l.source || "—"}</TableCell>
                  <TableCell>
                    <Select value={l.status} onValueChange={(v) => updateStatus(l.id, v as LeadStatus)}>
                      <SelectTrigger className={`w-32 h-8 text-xs border ${statusVariant[l.status]}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="new">{t("lead.status.new")}</SelectItem>
                        <SelectItem value="contacted">{t("lead.status.contacted")}</SelectItem>
                        <SelectItem value="converted">{t("lead.status.converted")}</SelectItem>
                        <SelectItem value="lost">{t("lead.status.lost")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleDateString(locale)}</TableCell>
                  <TableCell>
                    <Link to={`/admin/leads/${l.id}`}>
                      <Button variant="ghost" size="sm">{t("admin.view")}</Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </AdminLayout>
  );
}
