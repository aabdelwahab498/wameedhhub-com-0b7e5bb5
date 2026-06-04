import { lazy, Suspense } from "react";
import { Header } from "@/components/Header";
import { Hero } from "@/components/landing/Hero";
import { CountdownBanner } from "@/components/landing/CountdownBanner";
import { Services } from "@/components/landing/Services";

// Below-the-fold: lazy-load to keep the initial bundle small.
const BundlesSection = lazy(() =>
  import("@/components/landing/BundlesSection").then((m) => ({ default: m.BundlesSection })),
);
const ServiceRequestWizard = lazy(() =>
  import("@/components/landing/ServiceRequestWizard").then((m) => ({ default: m.ServiceRequestWizard })),
);
const Courses = lazy(() =>
  import("@/components/landing/Courses").then((m) => ({ default: m.Courses })),
);
const AboutSection = lazy(() =>
  import("@/components/landing/AboutSection").then((m) => ({ default: m.AboutSection })),
);
const Portfolio = lazy(() =>
  import("@/components/landing/Portfolio").then((m) => ({ default: m.Portfolio })),
);
const Philosophy = lazy(() =>
  import("@/components/landing/Philosophy").then((m) => ({ default: m.Philosophy })),
);
const Workshops = lazy(() =>
  import("@/components/landing/Workshops").then((m) => ({ default: m.Workshops })),
);
const Testimonials = lazy(() =>
  import("@/components/landing/Testimonials").then((m) => ({ default: m.Testimonials })),
);
const CareerBanner = lazy(() =>
  import("@/components/landing/CareerBanner").then((m) => ({ default: m.CareerBanner })),
);
const FollowJourney = lazy(() =>
  import("@/components/landing/FollowJourney").then((m) => ({ default: m.FollowJourney })),
);
const FinalCTA = lazy(() =>
  import("@/components/landing/FinalCTA").then((m) => ({ default: m.FinalCTA })),
);
const Footer = lazy(() =>
  import("@/components/landing/Footer").then((m) => ({ default: m.Footer })),
);
const UrgencyPopup = lazy(() =>
  import("@/components/landing/UrgencyPopup").then((m) => ({ default: m.UrgencyPopup })),
);
const RegionPopup = lazy(() =>
  import("@/components/landing/RegionPopup").then((m) => ({ default: m.RegionPopup })),
);

const SectionSkeleton = () => <div className="min-h-[200px]" aria-hidden="true" />;

const Index = () => {
  return (
    <div className="relative min-h-screen bg-background overflow-hidden">
      <div className="relative z-10">
        <Header />
        <main className="[&>section]:py-10 sm:[&>section]:py-14 lg:[&>section]:py-20">
          <Hero />
          <CountdownBanner />
          <Services />
          <Suspense fallback={<SectionSkeleton />}>
            <BundlesSection />
            <ServiceRequestWizard />
            <Courses />
            <AboutSection />
            <Portfolio />
            <Philosophy />
            <Workshops />
            <Testimonials />
            <CareerBanner />
            <FollowJourney />
            <FinalCTA />
          </Suspense>
        </main>
        <Suspense fallback={null}>
          <Footer />
          <UrgencyPopup />
          <RegionPopup />
        </Suspense>
      </div>
    </div>
  );
};

export default Index;
