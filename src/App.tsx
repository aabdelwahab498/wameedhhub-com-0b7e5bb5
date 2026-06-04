import { lazy, Suspense, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { Loader2 } from "lucide-react";

// Eager: landing only — keeps initial bundle minimal for first paint.
import Index from "./pages/Index.tsx";

// Lazy: all other public pages (only loaded when route is hit)
const Courses = lazy(() => import("./pages/Courses.tsx"));
const RequestService = lazy(() => import("./pages/RequestService.tsx"));
const Auth = lazy(() => import("./pages/Auth.tsx"));
const AuthConfirm = lazy(() => import("./pages/AuthConfirm.tsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.tsx"));
const Unauthorized = lazy(() => import("./pages/Unauthorized.tsx"));
const ThankYou = lazy(() => import("./pages/ThankYou.tsx"));
const Cancelled = lazy(() => import("./pages/Cancelled.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));
const PortfolioDetail = lazy(() => import("./pages/PortfolioDetail.tsx"));
const VerifyCertificate = lazy(() => import("./pages/VerifyCertificate.tsx"));
const Terms = lazy(() => import("./pages/Terms.tsx"));
const Refund = lazy(() => import("./pages/Refund.tsx"));
const Privacy = lazy(() => import("./pages/Privacy.tsx"));
const Contact = lazy(() => import("./pages/Contact.tsx"));
const LearnPlans = lazy(() => import("./pages/learn/Plans.tsx"));

import { TrackingProvider } from "./lib/tracking/TrackingProvider";
import { WhatsAppFloat } from "./components/WhatsAppFloat";
const WamdahAssistant = lazy(() =>
  import("./components/WamdahAssistant").then((m) => ({ default: m.WamdahAssistant })),
);
import { PaymentTestModeBanner } from "./components/PaymentTestModeBanner";
import { supabase } from "@/integrations/supabase/client";
import { RouteGuard } from "./components/RouteGuard";
import { getDefaultAppRoute } from "./lib/user-access";

// Lazy: admin (heavy bundle, only for admins)
const AdminOverview = lazy(() => import("./pages/admin/Overview.tsx"));
const AdminWorkflow = lazy(() => import("./pages/admin/Workflow.tsx"));
const AdminLeads = lazy(() => import("./pages/admin/Leads.tsx"));
const AdminLeadDetail = lazy(() => import("./pages/admin/LeadDetail.tsx"));
const AdminFunnels = lazy(() => import("./pages/admin/Funnels.tsx"));
const AdminServices = lazy(() => import("./pages/admin/Services.tsx"));
const AdminPayments = lazy(() => import("./pages/admin/Payments.tsx"));
const AdminPaymentMethods = lazy(() => import("./pages/admin/PaymentMethods.tsx"));
const AdminPayoneerAccounts = lazy(() => import("./pages/admin/PayoneerAccounts.tsx"));
const AdminUsers = lazy(() => import("./pages/admin/Users.tsx"));
const AdminAnalytics = lazy(() => import("./pages/admin/Analytics.tsx"));
const AdminNotifications = lazy(() => import("./pages/admin/Notifications.tsx"));
const AdminSettings = lazy(() => import("./pages/admin/Settings.tsx"));
const AdminPaddleWebhooks = lazy(() => import("./pages/admin/PaddleWebhooks.tsx"));
const AdminPayoneerWebhooks = lazy(() => import("./pages/admin/PayoneerWebhooks.tsx"));
const AdminSystemAlerts = lazy(() => import("./pages/admin/SystemAlerts.tsx"));
const AdminSubscriptionsReport = lazy(() => import("./pages/admin/SubscriptionsReport.tsx"));
const AdminEmails = lazy(() => import("./pages/admin/Emails.tsx"));
const AdminProjects = lazy(() => import("./pages/admin/Projects.tsx"));
const AdminProjectDetail = lazy(() => import("./pages/admin/ProjectDetail.tsx"));
const AdminCampaigns = lazy(() => import("./pages/admin/Campaigns.tsx"));
const AdminLearning = lazy(() => import("./pages/admin/Learning.tsx"));
const AdminPricing = lazy(() => import("./pages/admin/Pricing.tsx"));
const AdminBundles = lazy(() => import("./pages/admin/Bundles.tsx"));
const AdminSubscriptions = lazy(() => import("./pages/admin/Subscriptions.tsx"));
const AdminCoupons = lazy(() => import("./pages/admin/Coupons.tsx"));
const AdminInvoices = lazy(() => import("./pages/admin/Invoices.tsx"));
const AdminSupportHandoff = lazy(() => import("./pages/admin/SupportHandoff.tsx"));
const AdminPortfolio = lazy(() => import("./pages/admin/Portfolio.tsx"));
const AdminCourses = lazy(() => import("./pages/admin/Courses.tsx"));
const AdminCoursesPage = lazy(() => import("./pages/admin/CoursesPage.tsx"));
const AdminCoursePayments = lazy(() => import("./pages/admin/CoursePayments.tsx"));
const AdminLearningPlans = lazy(() => import("./pages/admin/LearningPlans.tsx"));
const AdminLearningSubscriptions = lazy(() => import("./pages/admin/LearningSubscriptions.tsx"));
const AdminInstructors = lazy(() => import("./pages/admin/Instructors.tsx"));
const AdminPayouts = lazy(() => import("./pages/admin/Payouts.tsx"));
const AdminTracking = lazy(() => import("./pages/admin/Tracking.tsx"));
const AdminProjectHandover = lazy(() => import("./pages/admin/ProjectHandover.tsx"));
const AdminProjectHandoverStatus = lazy(() => import("./pages/admin/ProjectHandoverStatus.tsx"));
const AdminChatMonitor = lazy(() => import("./pages/admin/ChatMonitor.tsx"));
const AdminDiagnostics = lazy(() => import("./pages/admin/Diagnostics.tsx"));

// Lazy: team / instructor / client / learn / checkout
const TeamDashboard = lazy(() => import("./pages/team/TeamDashboard.tsx"));
const TeamProjects = lazy(() => import("./pages/team/TeamProjects.tsx"));
const TeamProfile = lazy(() => import("./pages/team/TeamProfile.tsx"));
const TeamOnboarding = lazy(() => import("./pages/team/TeamOnboarding.tsx"));
const InstructorDashboard = lazy(() => import("./pages/instructor/InstructorDashboard.tsx"));
const InstructorChat = lazy(() => import("./pages/instructor/InstructorChat.tsx"));
const ClientDashboard = lazy(() => import("./pages/client/ClientDashboard.tsx"));
const ClientHandover = lazy(() => import("./pages/client/ClientHandover.tsx"));
const MyLearning = lazy(() => import("./pages/learn/MyLearning.tsx"));
const CoursePlayer = lazy(() => import("./pages/learn/CoursePlayer.tsx"));
const Certificate = lazy(() => import("./pages/learn/Certificate.tsx"));
const StudentChat = lazy(() => import("./pages/learn/StudentChat.tsx"));
const Checkout = lazy(() => import("./pages/Checkout.tsx"));

const A = ({ children }: { children: React.ReactNode }) => <RouteGuard kind="admin">{children}</RouteGuard>;
const T = ({ children }: { children: React.ReactNode }) => <RouteGuard kind="team">{children}</RouteGuard>;
const I = ({ children }: { children: React.ReactNode }) => <RouteGuard kind="instructor">{children}</RouteGuard>;
const Cl = ({ children }: { children: React.ReactNode }) => <RouteGuard kind="client">{children}</RouteGuard>;
const C = ({ children }: { children: React.ReactNode }) => <RouteGuard kind="any">{children}</RouteGuard>;

const PageFallback = () => (
  <div className="min-h-screen grid place-items-center bg-background">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

const DashboardRedirect = () => {
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const resolve = async (session: { user: { id: string } } | null) => {
      if (!session?.user?.id) {
        if (mounted) setTarget("/auth?redirect=%2Fdashboard");
        return;
      }
      try {
        const nextRoute = await getDefaultAppRoute(session.user.id);
        if (mounted) setTarget(nextRoute);
      } catch {
        if (mounted) setTarget("/client");
      }
    };

    supabase.auth.getSession().then(({ data }) => resolve(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => resolve(s));
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (!target) return <PageFallback />;
  return <Navigate to={target} replace />;
};

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <I18nProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <PaymentTestModeBanner />
            <TrackingProvider>
              <Suspense fallback={<PageFallback />}>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/courses" element={<Courses />} />
                  <Route path="/request" element={<RequestService />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/auth/confirm" element={<AuthConfirm />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/unauthorized" element={<Unauthorized />} />
                  <Route path="/thank-you" element={<ThankYou />} />
                  <Route path="/checkout-cancelled" element={<Cancelled />} />
                  <Route path="/portfolio/:slug" element={<PortfolioDetail />} />
                  <Route path="/dashboard" element={<DashboardRedirect />} />
                  <Route path="/admin" element={<A><AdminOverview /></A>} />
                  <Route path="/admin/workflow" element={<A><AdminWorkflow /></A>} />
                  <Route path="/admin/campaigns" element={<A><AdminCampaigns /></A>} />
                  <Route path="/admin/leads" element={<A><AdminLeads /></A>} />
                  <Route path="/admin/leads/:id" element={<A><AdminLeadDetail /></A>} />
                  <Route path="/admin/funnels" element={<A><AdminFunnels /></A>} />
                  <Route path="/admin/services" element={<A><AdminServices /></A>} />
                  <Route path="/admin/payments" element={<A><AdminPayments /></A>} />
                  <Route path="/admin/payment-methods" element={<A><AdminPaymentMethods /></A>} />
                  <Route path="/admin/payoneer-accounts" element={<A><AdminPayoneerAccounts /></A>} />
                  <Route path="/admin/users" element={<A><AdminUsers /></A>} />
                  <Route path="/admin/analytics" element={<A><AdminAnalytics /></A>} />
                  <Route path="/admin/notifications" element={<A><AdminNotifications /></A>} />
                  <Route path="/admin/settings" element={<A><AdminSettings /></A>} />
                  <Route path="/admin/paddle-webhooks" element={<A><AdminPaddleWebhooks /></A>} />
                  <Route path="/admin/payoneer-webhooks" element={<A><AdminPayoneerWebhooks /></A>} />
                  <Route path="/admin/system-alerts" element={<A><AdminSystemAlerts /></A>} />
                  <Route path="/admin/subscriptions-report" element={<A><AdminSubscriptionsReport /></A>} />
                  <Route path="/admin/emails" element={<A><AdminEmails /></A>} />
                  <Route path="/admin/tracking" element={<A><AdminTracking /></A>} />
                  <Route path="/admin/projects" element={<A><AdminProjects /></A>} />
                  <Route path="/admin/projects/:id" element={<A><AdminProjectDetail /></A>} />
                  <Route path="/admin/learning" element={<A><AdminLearning /></A>} />
                  <Route path="/admin/pricing" element={<A><AdminPricing /></A>} />
                  <Route path="/admin/bundles" element={<A><AdminBundles /></A>} />
                  <Route path="/admin/subscriptions" element={<A><AdminSubscriptions /></A>} />
                  <Route path="/admin/coupons" element={<A><AdminCoupons /></A>} />
                  <Route path="/admin/invoices" element={<A><AdminInvoices /></A>} />
                  <Route path="/admin/support-handoff" element={<A><AdminSupportHandoff /></A>} />
                  <Route path="/admin/portfolio" element={<A><AdminPortfolio /></A>} />
                  <Route path="/admin/courses" element={<A><AdminCourses /></A>} />
                  <Route path="/admin/courses-page" element={<A><AdminCoursesPage /></A>} />
                  <Route path="/admin/course-payments" element={<A><AdminCoursePayments /></A>} />
                  <Route path="/admin/learning-plans" element={<A><AdminLearningPlans /></A>} />
                  <Route path="/admin/learning-subscriptions" element={<A><AdminLearningSubscriptions /></A>} />
                  <Route path="/admin/instructors" element={<A><AdminInstructors /></A>} />
                  <Route path="/admin/payouts" element={<A><AdminPayouts /></A>} />
                  <Route path="/instructor" element={<I><InstructorDashboard /></I>} />
                  <Route path="/checkout/:planCode" element={<Checkout />} />
                  <Route path="/team" element={<T><TeamDashboard /></T>} />
                  <Route path="/team/projects" element={<T><TeamProjects /></T>} />
                  <Route path="/team/profile" element={<T><TeamProfile /></T>} />
                  <Route path="/team/onboarding" element={<T><TeamOnboarding /></T>} />
                  <Route path="/client" element={<Cl><ClientDashboard /></Cl>} />
                  <Route path="/client/handover/:projectId" element={<Cl><ClientHandover /></Cl>} />
                  <Route path="/admin/projects/:id/handover" element={<A><AdminProjectHandover /></A>} />
                  <Route path="/admin/projects/:id/handover/status" element={<A><AdminProjectHandoverStatus /></A>} />
                  <Route path="/learn" element={<C><MyLearning /></C>} />
                  <Route path="/learn/plans" element={<LearnPlans />} />
                  <Route path="/learn/courses/:courseId" element={<C><CoursePlayer /></C>} />
                  <Route path="/learn/certificate/:certId" element={<C><Certificate /></C>} />
                  <Route path="/verify/:code" element={<VerifyCertificate />} />
                  <Route path="/learn/chat" element={<C><StudentChat /></C>} />
                  <Route path="/instructor/chat" element={<I><InstructorChat /></I>} />
                  <Route path="/admin/chat-monitor" element={<A><AdminChatMonitor /></A>} />
                  <Route path="/admin/diagnostics" element={<A><AdminDiagnostics /></A>} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/refund" element={<Refund />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/contact" element={<Contact />} />
                  {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
              <WhatsAppFloat />
              <Suspense fallback={null}>
                <WamdahAssistant />
              </Suspense>
            </TrackingProvider>
          </BrowserRouter>
        </TooltipProvider>
      </I18nProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
