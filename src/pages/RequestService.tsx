import { Header } from "@/components/Header";
import { Footer } from "@/components/landing/Footer";
import { ServiceRequestWizard } from "@/components/landing/ServiceRequestWizard";

const RequestService = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <ServiceRequestWizard />
      </main>
      <Footer />
    </div>
  );
};

export default RequestService;
