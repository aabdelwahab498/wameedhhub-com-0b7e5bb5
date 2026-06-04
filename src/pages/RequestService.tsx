import { useSearchParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { ServiceRequestWizard } from "@/components/landing/ServiceRequestWizard";
import { PlanFeaturesSummary, type SummaryServiceType, type SummaryTier } from "@/components/landing/PlanFeaturesSummary";
import { useDocumentMeta } from "@/lib/useDocumentMeta";

const PLAN_TO_TIER: Record<string, SummaryTier> = {
  starter: "starter",
  growth: "growth",
  enterprise: "enterprise",
  webapp_starter: "starter",
  webapp_growth: "growth",
  webapp_enterprise: "enterprise",
  mobile_starter: "starter",
  mobile_growth: "growth",
  mobile_enterprise: "enterprise",
  dashboard_starter: "starter",
  dashboard_growth: "growth",
  dashboard_enterprise: "enterprise",
};

const PLAN_TO_SERVICE: Record<string, SummaryServiceType> = {
  starter: "website",
  growth: "website",
  enterprise: "website",
  webapp_starter: "web_app",
  webapp_growth: "web_app",
  webapp_enterprise: "web_app",
  mobile_starter: "mobile_app",
  mobile_growth: "mobile_app",
  mobile_enterprise: "mobile_app",
  dashboard_starter: "dashboard_erp",
  dashboard_growth: "dashboard_erp",
  dashboard_enterprise: "dashboard_erp",
};

const RequestService = () => {
  const [searchParams] = useSearchParams();
  const planParam = (searchParams.get("plan") || "").toLowerCase();
  const marketParam = searchParams.get("market") || undefined;
  const serviceType = PLAN_TO_SERVICE[planParam];
  const tier = PLAN_TO_TIER[planParam];

  useDocumentMeta({
    title: "اطلب خدمة — وميض | Request a Service",
    description:
      "ابدأ مشروعك مع وميض: هويات بصرية، مواقع، تطبيقات ويب وموبايل، ولوحات تحكم. اطلب خدمتك في دقائق عبر معالج بسيط.",
    path: "/request",
  });

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        {serviceType && tier && (
          <section className="pt-8">
            <div className="container max-w-3xl">
              <PlanFeaturesSummary
                serviceType={serviceType}
                tier={tier}
                marketCode={marketParam ?? undefined}
                variant="card"
              />
            </div>
          </section>
        )}
        <ServiceRequestWizard />
      </main>
      <Footer />
    </div>
  );
};

export default RequestService;
