import { Header } from "@/components/Header";
import { Hero } from "@/components/landing/Hero";
import { CountdownBanner } from "@/components/landing/CountdownBanner";
import { Services } from "@/components/landing/Services";
import { CareerBanner } from "@/components/landing/CareerBanner";
import { Testimonials } from "@/components/landing/Testimonials";
import { AboutSection } from "@/components/landing/AboutSection";
import { Philosophy } from "@/components/landing/Philosophy";
import { Workshops } from "@/components/landing/Workshops";
import { Courses } from "@/components/landing/Courses";
import { BundlesSection } from "@/components/landing/BundlesSection";
import { Portfolio } from "@/components/landing/Portfolio";

import { ServiceRequestWizard } from "@/components/landing/ServiceRequestWizard";
import { FollowJourney } from "@/components/landing/FollowJourney";
import { FinalCTA } from "@/components/landing/FinalCTA";
import { Footer } from "@/components/landing/Footer";
import { UrgencyPopup } from "@/components/landing/UrgencyPopup";
import { RegionPopup } from "@/components/landing/RegionPopup";
import wameedhFlame from "@/assets/wameedh-flame.png";

const Index = () => {
  return (
    <div className="relative min-h-screen bg-background overflow-hidden">
      {/* Page-wide watermark: fixed so it spans the entire page while scrolling */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <div className="relative flex items-center justify-center w-full h-full">
          <div className="absolute h-[28rem] w-[28rem] sm:h-[40rem] sm:w-[40rem] lg:h-[56rem] lg:w-[56rem] rounded-full bg-secondary/20 blur-3xl" />
          <img
            src={wameedhFlame}
            alt=""
            className="w-44 sm:w-56 lg:w-72 max-w-none select-none opacity-20 sm:opacity-25 dark:opacity-35 scale-[2]"
            style={{ filter: "drop-shadow(0 0 32px hsl(var(--primary) / 0.28))" }}
          />
        </div>
      </div>

      <div className="relative z-10">
        <Header />
        <main className="[&>section]:py-10 sm:[&>section]:py-14 lg:[&>section]:py-20">
          <Hero />
          <CountdownBanner />
          <Services />
          <BundlesSection />
          <Courses />
          <AboutSection />
          <Portfolio />
          <Philosophy />
          <Workshops />
          <Testimonials />
          <CareerBanner />
          <ServiceRequestWizard />
          <FollowJourney />
          <FinalCTA />
        </main>
        <Footer />
        <UrgencyPopup />
        <RegionPopup />
      </div>
    </div>
  );
};

export default Index;
