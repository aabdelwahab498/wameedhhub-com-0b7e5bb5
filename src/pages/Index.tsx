import { Header } from "@/components/Header";
import { Hero } from "@/components/landing/Hero";
import { CountdownBanner } from "@/components/landing/CountdownBanner";
import { Services } from "@/components/landing/Services";
import { Pricing } from "@/components/landing/Pricing";
import { Testimonials } from "@/components/landing/Testimonials";
import { LeadForm } from "@/components/landing/LeadForm";
import { Footer } from "@/components/landing/Footer";
import { UrgencyPopup } from "@/components/landing/UrgencyPopup";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <Hero />
        <CountdownBanner />
        <Services />
        <Pricing />
        <Testimonials />
        <LeadForm />
      </main>
      <Footer />
      <UrgencyPopup />
    </div>
  );
};

export default Index;
