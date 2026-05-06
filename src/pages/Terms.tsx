const Terms = () => {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">Terms & Conditions</h1>
      <p className="mb-4 text-sm text-muted-foreground">Last updated: May 2026</p>

      <section className="prose prose-sm max-w-none space-y-4 text-foreground">
        <h2 className="text-xl font-semibold">1. About Us</h2>
        <p>
          These Terms govern your use of services provided by <strong>Wammedh Agency</strong> ("we", "us",
          "our"). By using our website or purchasing any of our services, you agree to be bound by these Terms.
        </p>

        <h2 className="text-xl font-semibold">2. Acceptance</h2>
        <p>
          By continuing to use the service, you confirm that you accept these Terms and that you have the
          authority to enter into this agreement (either personally or on behalf of an organization).
        </p>

        <h2 className="text-xl font-semibold">3. Our Services</h2>
        <p>
          Wammedh Agency provides digital services including online courses, learning subscriptions,
          consulting, and marketing-related digital products. Specific deliverables are described on each
          product page.
        </p>

        <h2 className="text-xl font-semibold">4. Acceptable Use</h2>
        <p>You agree not to misuse the service. You must not:</p>
        <ul className="list-disc pl-6">
          <li>Use the service for any unlawful, fraudulent, or harmful purpose;</li>
          <li>Send spam, malware, or any harmful code;</li>
          <li>Infringe on the intellectual property rights of others;</li>
          <li>Probe, scan, scrape, or otherwise interfere with the security or integrity of the service.</li>
        </ul>

        <h2 className="text-xl font-semibold">5. Intellectual Property</h2>
        <p>
          All content, software, course materials, branding, and documentation provided by Wammedh Agency
          remain our exclusive property. You receive a limited, non-exclusive, non-transferable license to use
          the service strictly within the plan you purchased. You may not reverse-engineer, resell, or
          redistribute our materials.
        </p>

        <h2 className="text-xl font-semibold">6. Account & Credentials</h2>
        <p>
          You are responsible for maintaining the confidentiality of your account credentials and for all
          activity that occurs under your account. You must provide accurate information and keep it updated.
        </p>

        <h2 className="text-xl font-semibold">7. Payment & Subscription Terms</h2>
        <p>
          Our order process is conducted by our online reseller <strong>Paddle.com</strong>. Paddle.com is the
          Merchant of Record for all our orders. Paddle provides all customer service inquiries and handles
          returns. Payment, billing, taxes, cancellations, and refunds are governed by Paddle's{" "}
          <a
            href="https://www.paddle.com/legal/checkout-buyer-terms"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Buyer Terms
          </a>
          .
        </p>

        <h2 className="text-xl font-semibold">8. Service Availability</h2>
        <p>
          We do our best to keep the service available, but we do not guarantee uninterrupted or error-free
          performance. To the fullest extent permitted by law, we disclaim all implied warranties.
        </p>

        <h2 className="text-xl font-semibold">9. Suspension & Termination</h2>
        <p>
          We may suspend or terminate your access for material breach of these Terms, non-payment,
          security/fraud risks, or repeated policy violations. Upon termination, your right to use the service
          ends immediately.
        </p>

        <h2 className="text-xl font-semibold">10. Limitation of Liability</h2>
        <p>
          To the maximum extent permitted by law, our aggregate liability shall not exceed the fees you paid
          to us in the 12 months preceding the claim. We are not liable for indirect, consequential, or
          special damages, including loss of profits, data, or goodwill.
        </p>

        <h2 className="text-xl font-semibold">11. AI-Generated Content</h2>
        <p>
          Some of our services may include AI-generated outputs. You are responsible for your prompts, for how
          you use the outputs, for verifying accuracy, and for ensuring you have the rights to any content you
          input. AI outputs may be inaccurate and are not a substitute for professional advice.
        </p>

        <h2 className="text-xl font-semibold">12. Governing Law</h2>
        <p>
          These Terms are governed by the laws of the jurisdiction where Wammedh Agency is established. Any
          disputes shall be resolved in the competent courts of that jurisdiction.
        </p>

        <h2 className="text-xl font-semibold">13. Contact</h2>
        <p>
          For any questions about these Terms, please contact us through the contact details listed on our
          website.
        </p>
      </section>
    </main>
  );
};

export default Terms;
