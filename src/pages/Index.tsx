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

      <div className="relative z-10">
        <Header />
        <main className="[&>section]:py-10 sm:[&>section]:py-14 lg:[&>section]:py-20">
          <Hero />
          <CountdownBanner />
          <Services />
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
        </main>
        <Footer />
        <UrgencyPopup />
        <RegionPopup />
      </div>
    </div>
  );
};

export default Index;
