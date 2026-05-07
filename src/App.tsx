import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import Index from "./pages/Index.tsx";
import Courses from "./pages/Courses.tsx";
import RequestService from "./pages/RequestService.tsx";
import Auth from "./pages/Auth.tsx";
import ThankYou from "./pages/ThankYou.tsx";
import Cancelled from "./pages/Cancelled.tsx";
import NotFound from "./pages/NotFound.tsx";
import PortfolioDetail from "./pages/PortfolioDetail.tsx";
import AdminOverview from "./pages/admin/Overview.tsx";
import AdminWorkflow from "./pages/admin/Workflow.tsx";
import AdminLeads from "./pages/admin/Leads.tsx";
import AdminLeadDetail from "./pages/admin/LeadDetail.tsx";
import AdminFunnels from "./pages/admin/Funnels.tsx";
import AdminServices from "./pages/admin/Services.tsx";
import AdminPayments from "./pages/admin/Payments.tsx";
import AdminPaymentMethods from "./pages/admin/PaymentMethods.tsx";
import AdminUsers from "./pages/admin/Users.tsx";
import AdminAnalytics from "./pages/admin/Analytics.tsx";
import AdminNotifications from "./pages/admin/Notifications.tsx";
import AdminSettings from "./pages/admin/Settings.tsx";
import AdminProjects from "./pages/admin/Projects.tsx";
import AdminProjectDetail from "./pages/admin/ProjectDetail.tsx";
import AdminCampaigns from "./pages/admin/Campaigns.tsx";
import AdminLearning from "./pages/admin/Learning.tsx";
import AdminPricing from "./pages/admin/Pricing.tsx";
import AdminBundles from "./pages/admin/Bundles.tsx";
import AdminSubscriptions from "./pages/admin/Subscriptions.tsx";
import AdminCoupons from "./pages/admin/Coupons.tsx";
import AdminInvoices from "./pages/admin/Invoices.tsx";
import AdminSupportHandoff from "./pages/admin/SupportHandoff.tsx";
import AdminPortfolio from "./pages/admin/Portfolio.tsx";
import AdminCourses from "./pages/admin/Courses.tsx";
import AdminCoursesPage from "./pages/admin/CoursesPage.tsx";
import AdminCoursePayments from "./pages/admin/CoursePayments.tsx";
import AdminLearningPlans from "./pages/admin/LearningPlans.tsx";
import AdminLearningSubscriptions from "./pages/admin/LearningSubscriptions.tsx";
import AdminInstructors from "./pages/admin/Instructors.tsx";
import AdminPayouts from "./pages/admin/Payouts.tsx";
import InstructorDashboard from "./pages/instructor/InstructorDashboard.tsx";
import AdminTracking from "./pages/admin/Tracking.tsx";
import { TrackingProvider } from "./lib/tracking/TrackingProvider";
import Checkout from "./pages/Checkout.tsx";
import TeamDashboard from "./pages/team/TeamDashboard.tsx";
import TeamProjects from "./pages/team/TeamProjects.tsx";
import TeamProfile from "./pages/team/TeamProfile.tsx";
import ClientDashboard from "./pages/client/ClientDashboard.tsx";
import ClientHandover from "./pages/client/ClientHandover.tsx";
import AdminProjectHandover from "./pages/admin/ProjectHandover.tsx";
import AdminProjectHandoverStatus from "./pages/admin/ProjectHandoverStatus.tsx";
import { Navigate } from "react-router-dom";
import { WhatsAppFloat } from "./components/WhatsAppFloat";
import { WamdahAssistant } from "./components/WamdahAssistant";
import LearnPlans from "./pages/learn/Plans.tsx";
import MyLearning from "./pages/learn/MyLearning.tsx";
import CoursePlayer from "./pages/learn/CoursePlayer.tsx";
import Certificate from "./pages/learn/Certificate.tsx";
import VerifyCertificate from "./pages/VerifyCertificate.tsx";
import StudentChat from "./pages/learn/StudentChat.tsx";
import InstructorChat from "./pages/instructor/InstructorChat.tsx";
import AdminChatMonitor from "./pages/admin/ChatMonitor.tsx";
import { PaymentTestModeBanner } from "./components/PaymentTestModeBanner";
import Terms from "./pages/Terms.tsx";
import Refund from "./pages/Refund.tsx";
import Privacy from "./pages/Privacy.tsx";
import Contact from "./pages/Contact.tsx";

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
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/courses" element={<Courses />} />
                <Route path="/request" element={<RequestService />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/thank-you" element={<ThankYou />} />
                <Route path="/checkout-cancelled" element={<Cancelled />} />
                <Route path="/portfolio/:slug" element={<PortfolioDetail />} />
                <Route path="/dashboard" element={<Navigate to="/admin" replace />} />
                <Route path="/admin" element={<AdminOverview />} />
                <Route path="/admin/workflow" element={<AdminWorkflow />} />
                <Route path="/admin/campaigns" element={<AdminCampaigns />} />
                <Route path="/admin/leads" element={<AdminLeads />} />
                <Route path="/admin/leads/:id" element={<AdminLeadDetail />} />
                <Route path="/admin/funnels" element={<AdminFunnels />} />
                <Route path="/admin/services" element={<AdminServices />} />
                <Route path="/admin/payments" element={<AdminPayments />} />
                <Route path="/admin/payment-methods" element={<AdminPaymentMethods />} />
                <Route path="/admin/users" element={<AdminUsers />} />
                <Route path="/admin/analytics" element={<AdminAnalytics />} />
                <Route path="/admin/notifications" element={<AdminNotifications />} />
                <Route path="/admin/settings" element={<AdminSettings />} />
                <Route path="/admin/tracking" element={<AdminTracking />} />
                <Route path="/admin/projects" element={<AdminProjects />} />
                <Route path="/admin/projects/:id" element={<AdminProjectDetail />} />
                <Route path="/admin/learning" element={<AdminLearning />} />
                <Route path="/admin/pricing" element={<AdminPricing />} />
                <Route path="/admin/bundles" element={<AdminBundles />} />
                <Route path="/admin/subscriptions" element={<AdminSubscriptions />} />
                <Route path="/admin/coupons" element={<AdminCoupons />} />
                <Route path="/admin/invoices" element={<AdminInvoices />} />
                <Route path="/admin/support-handoff" element={<AdminSupportHandoff />} />
                <Route path="/admin/portfolio" element={<AdminPortfolio />} />
                <Route path="/admin/courses" element={<AdminCourses />} />
                <Route path="/admin/courses-page" element={<AdminCoursesPage />} />
                <Route path="/admin/course-payments" element={<AdminCoursePayments />} />
                <Route path="/admin/learning-plans" element={<AdminLearningPlans />} />
                <Route path="/admin/learning-subscriptions" element={<AdminLearningSubscriptions />} />
                <Route path="/admin/instructors" element={<AdminInstructors />} />
                <Route path="/admin/payouts" element={<AdminPayouts />} />
                <Route path="/instructor" element={<InstructorDashboard />} />
                <Route path="/checkout/:planCode" element={<Checkout />} />
                <Route path="/team" element={<TeamDashboard />} />
                <Route path="/team/projects" element={<TeamProjects />} />
                <Route path="/team/profile" element={<TeamProfile />} />
                <Route path="/client" element={<ClientDashboard />} />
                <Route path="/client/handover/:projectId" element={<ClientHandover />} />
                <Route path="/admin/projects/:id/handover" element={<AdminProjectHandover />} />
                <Route path="/admin/projects/:id/handover/status" element={<AdminProjectHandoverStatus />} />
                <Route path="/learn" element={<MyLearning />} />
                <Route path="/learn/plans" element={<LearnPlans />} />
                <Route path="/learn/courses/:courseId" element={<CoursePlayer />} />
                <Route path="/learn/certificate/:certId" element={<Certificate />} />
                <Route path="/verify/:code" element={<VerifyCertificate />} />
                <Route path="/learn/chat" element={<StudentChat />} />
                <Route path="/instructor/chat" element={<InstructorChat />} />
                <Route path="/admin/chat-monitor" element={<AdminChatMonitor />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/refund" element={<Refund />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/contact" element={<Contact />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
              <WhatsAppFloat />
              <WamdahAssistant />
            </TrackingProvider>
          </BrowserRouter>
        </TooltipProvider>
      </I18nProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
