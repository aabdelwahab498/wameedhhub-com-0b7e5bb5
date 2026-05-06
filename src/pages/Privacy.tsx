const Privacy = () => {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">Privacy Notice</h1>
      <p className="mb-4 text-sm text-muted-foreground">Last updated: May 2026</p>

      <section className="prose prose-sm max-w-none space-y-4 text-foreground">
        <h2 className="text-xl font-semibold">1. Who We Are</h2>
        <p>
          <strong>Wammedh Agency</strong> ("we", "us", "our") is the data controller responsible for the
          personal data processed through our website and services.
        </p>

        <h2 className="text-xl font-semibold">2. Personal Data We Collect</h2>
        <p>We collect the following categories of personal data:</p>
        <ul className="list-disc pl-6">
          <li>
            <strong>Account data:</strong> name, email address, login credentials, profile information.
          </li>
          <li>
            <strong>Communication data:</strong> messages you send to support, chat conversations,
            inquiries.
          </li>
          <li>
            <strong>Usage data:</strong> course progress, pages visited, features used, learning analytics.
          </li>
          <li>
            <strong>Device & technical data:</strong> IP address, browser type, device identifiers, cookies.
          </li>
          <li>
            <strong>Order data:</strong> records of products and subscriptions purchased (payment details
            are handled by Paddle, not us).
          </li>
        </ul>

        <h2 className="text-xl font-semibold">3. How We Use Your Data</h2>
        <p>We use your personal data to:</p>
        <ul className="list-disc pl-6">
          <li>Create and manage your account;</li>
          <li>Provide and improve our services and courses;</li>
          <li>Process your orders and provide customer support;</li>
          <li>Communicate with you about your account, updates, and (with your consent) marketing;</li>
          <li>Maintain security and prevent fraud;</li>
          <li>Comply with legal obligations.</li>
        </ul>

        <h2 className="text-xl font-semibold">4. Legal Basis for Processing</h2>
        <p>We process your data based on:</p>
        <ul className="list-disc pl-6">
          <li><strong>Contract performance</strong> — to deliver the services you purchased;</li>
          <li><strong>Legitimate interests</strong> — to improve our services and prevent fraud;</li>
          <li><strong>Consent</strong> — for marketing communications and non-essential cookies;</li>
          <li><strong>Legal obligation</strong> — to comply with applicable laws.</li>
        </ul>

        <h2 className="text-xl font-semibold">5. Sharing Your Data</h2>
        <p>We share your personal data with the following categories of recipients:</p>
        <ul className="list-disc pl-6">
          <li>
            <strong>Paddle.com</strong> — our Merchant of Record, which processes payments, manages
            subscriptions, handles tax compliance, and issues invoices on our behalf.
          </li>
          <li>
            <strong>Service providers / subprocessors</strong> — hosting providers, analytics tools, email
            and customer support tools that help us operate the service.
          </li>
          <li><strong>Professional advisers</strong> — legal, accounting, and compliance advisers.</li>
          <li>
            <strong>Authorities</strong> — where required by law, court order, or to protect our legal
            rights.
          </li>
        </ul>

        <h2 className="text-xl font-semibold">6. Data Retention</h2>
        <p>
          We keep personal data only for as long as necessary to provide the service, comply with legal
          obligations, resolve disputes, and enforce our agreements. When data is no longer needed, it is
          deleted or anonymized.
        </p>

        <h2 className="text-xl font-semibold">7. Your Rights</h2>
        <p>Depending on your jurisdiction, you may have the right to:</p>
        <ul className="list-disc pl-6">
          <li>Access the personal data we hold about you;</li>
          <li>Request correction of inaccurate data;</li>
          <li>Request deletion of your data;</li>
          <li>Restrict or object to processing;</li>
          <li>Request a copy of your data in a portable format;</li>
          <li>Withdraw consent at any time;</li>
          <li>Lodge a complaint with a data protection authority.</li>
        </ul>
        <p>To exercise any of these rights, please contact us using the details below.</p>

        <h2 className="text-xl font-semibold">8. Security</h2>
        <p>
          We implement appropriate technical and organizational measures to protect your personal data,
          including encryption in transit, access controls, and regular reviews of our security practices.
        </p>

        <h2 className="text-xl font-semibold">9. Cookies</h2>
        <p>
          We use essential cookies to operate the service, and (with your consent) analytics cookies to
          understand how the service is used. You can manage your cookie preferences in your browser
          settings.
        </p>

        <h2 className="text-xl font-semibold">10. International Transfers</h2>
        <p>
          Your data may be transferred to and processed in countries outside your country of residence. Where
          required, we use appropriate safeguards such as Standard Contractual Clauses.
        </p>

        <h2 className="text-xl font-semibold">11. Contact Us</h2>
        <p>
          If you have questions about this Privacy Notice or want to exercise your rights, please contact
          Wammedh Agency through the contact details listed on our website.
        </p>
      </section>
    </main>
  );
};

export default Privacy;
