import { LayoutDashboard, Users, GitBranch, Package, CreditCard, Shield, BarChart3, Bell, Settings, Sparkles, Workflow, Briefcase, Megaphone, Home, LogOut, GraduationCap, DollarSign, ShoppingCart, Tag, FileText, Boxes, Headphones, BookOpen, Receipt, Activity, Wallet, Image as ImageIcon, MessageSquareWarning, Mail, Webhook } from "lucide-react";
// Activity icon reused for Diagnostics nav entry
import wameedhFlame from "@/assets/wameedh-flame.png";
import { NavLink } from "@/components/NavLink";
import { Link, useNavigate } from "react-router-dom";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

interface AdminSidebarProps {
  isAdmin?: boolean;
}

export function AdminSidebar({ isAdmin = true }: AdminSidebarProps) {
  const { state } = useSidebar();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const collapsed = state === "collapsed";
  const side = lang === "ar" ? "right" : "left";

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success(lang === "ar" ? "تم تسجيل الخروج" : "Signed out");
    navigate("/");
  };

  // Items every team member + admin can see
  const memberItems = [
    { key: "overview", url: "/admin", icon: LayoutDashboard, end: true },
    { key: "workflow", url: "/admin/workflow", icon: Workflow },
    { key: "projects", url: "/admin/projects", icon: Briefcase },
    { key: "learning", url: "/admin/learning", icon: GraduationCap },
  ];

  // Admin-only items
  const adminMainExtra = [
    { key: "campaigns", url: "/admin/campaigns", icon: Megaphone },
    { key: "leads", url: "/admin/leads", icon: Users },
    { key: "support_handoff", url: "/admin/support-handoff", icon: Headphones },
    { key: "funnels", url: "/admin/funnels", icon: GitBranch },
    { key: "services", url: "/admin/services", icon: Package },
    { key: "courses", url: "/admin/courses", icon: BookOpen },
    { key: "courses_page", url: "/admin/courses-page", icon: Sparkles },
    { key: "learning_plans", url: "/admin/learning-plans", icon: Tag },
    { key: "learning_subscriptions", url: "/admin/learning-subscriptions", icon: ShoppingCart },
    { key: "course_payments", url: "/admin/course-payments", icon: Receipt },
    { key: "instructors", url: "/admin/instructors", icon: Users },
    { key: "payouts", url: "/admin/payouts", icon: Wallet },
    { key: "chat_monitor", url: "/admin/chat-monitor", icon: MessageSquareWarning },
    { key: "pricing", url: "/admin/pricing", icon: DollarSign },
    { key: "bundles", url: "/admin/bundles", icon: Boxes },
    { key: "subscriptions", url: "/admin/subscriptions", icon: ShoppingCart },
    { key: "coupons", url: "/admin/coupons", icon: Tag },
    { key: "invoices", url: "/admin/invoices", icon: FileText },
    { key: "payments", url: "/admin/payments", icon: CreditCard },
    { key: "payment_methods", url: "/admin/payment-methods", icon: Wallet },
    { key: "payoneer_accounts", url: "/admin/payoneer-accounts", icon: CreditCard },
    { key: "portfolio", url: "/admin/portfolio", icon: ImageIcon },
  ];

  const mainItems = isAdmin
    ? [memberItems[0], adminMainExtra[0], memberItems[1], memberItems[2], ...adminMainExtra.slice(1), memberItems[3]]
    : memberItems;

  const insightsItems = isAdmin
    ? [
        { key: "analytics", url: "/admin/analytics", icon: BarChart3 },
        { key: "tracking", url: "/admin/tracking", icon: Activity },
        { key: "notifications", url: "/admin/notifications", icon: Bell },
        { key: "system_alerts", url: "/admin/system-alerts", icon: MessageSquareWarning },
        { key: "subscriptions_report", url: "/admin/subscriptions-report", icon: BarChart3 },
        { key: "paddle_webhooks", url: "/admin/paddle-webhooks", icon: Webhook },
        { key: "payoneer_webhooks", url: "/admin/payoneer-webhooks", icon: Webhook },
        { key: "diagnostics", url: "/admin/diagnostics", icon: Activity },
      ]
    : [];

  const adminItems = isAdmin
    ? [
        { key: "users", url: "/admin/users", icon: Shield },
        { key: "emails", url: "/admin/emails", icon: Mail },
        { key: "settings", url: "/admin/settings", icon: Settings },
      ]
    : [
        { key: "profile", url: "/team/profile", icon: Shield },
      ];

  const linkClass =
    "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";
  const activeClass = "bg-sidebar-accent text-sidebar-accent-foreground font-semibold";

  const renderGroup = (label: string, items: typeof mainItems) => (
    <SidebarGroup>
      {!collapsed && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.key}>
              <SidebarMenuButton asChild>
                <NavLink to={item.url} end={(item as { end?: boolean }).end} className={linkClass} activeClassName={activeClass}>
                  <item.icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{t(`admin.nav.${item.key}`)}</span>}
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );

  return (
    <Sidebar collapsible="icon" side={side}>
      <SidebarContent>
        <div className="flex items-center gap-2 px-4 py-5 border-b border-sidebar-border">
          <img
            src={wameedhFlame}
            alt="WAMEEDH logo"
            width={40}
            height={40}
            className="h-10 w-10 object-contain shrink-0"
          />
          {!collapsed && <span className="font-extrabold tracking-[0.2em] text-sm">{t("brand.name")}</span>}
        </div>
        {renderGroup(t("admin.sidebar.main"), mainItems)}
        {insightsItems.length > 0 && renderGroup(t("admin.sidebar.insights"), insightsItems)}
        {renderGroup(isAdmin ? t("admin.sidebar.admin") : (lang === "ar" ? "حسابي" : "My account"), adminItems)}
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-2 gap-1">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip={lang === "ar" ? "الصفحة الرئيسية" : "Back to site"}>
              <Link to="/" className={linkClass}>
                <Home className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{lang === "ar" ? "الصفحة الرئيسية" : "Back to site"}</span>}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              tooltip={lang === "ar" ? "تسجيل الخروج" : "Sign out"}
              className={`${linkClass} text-destructive hover:text-destructive`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{lang === "ar" ? "تسجيل الخروج" : "Sign out"}</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
