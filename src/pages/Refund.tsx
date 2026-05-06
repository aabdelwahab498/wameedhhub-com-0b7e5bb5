const Refund = () => {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-6 text-3xl font-bold">Refund Policy</h1>
      <p className="mb-4 text-sm text-muted-foreground">Last updated: May 2026</p>

      <section className="prose prose-sm max-w-none space-y-4 text-foreground">
        <h2 className="text-xl font-semibold">30-Day Money-Back Guarantee</h2>
        <p>
          At <strong>Wammedh Agency</strong>, we want you to be completely satisfied with your purchase. We
          offer a <strong>30-day money-back guarantee</strong> on all our digital products and subscriptions.
        </p>

        <p>
          If you are not satisfied with your purchase, you may request a full refund within{" "}
          <strong>30 days</strong> of your order date.
        </p>

        <h2 className="text-xl font-semibold">How to Request a Refund</h2>
        <p>
          Refunds are processed by our payment provider, <strong>Paddle</strong>, which is the Merchant of
          Record for all our transactions. To request a refund:
        </p>
        <ul className="list-disc pl-6">
          <li>
            Visit{" "}
            <a
              href="https://paddle.net"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              paddle.net
            </a>{" "}
            and enter the email used at checkout to find your order, or
          </li>
          <li>Contact our support team and we will help you process the refund through Paddle.</li>
        </ul>

        <h2 className="text-xl font-semibold">Subscriptions</h2>
        <p>
          You can cancel your subscription at any time through the customer portal. Cancellation will stop
          future renewals; access continues until the end of the current billing period.
        </p>

        <h2 className="text-xl font-semibold">Processing Time</h2>
        <p>
          Refunds are typically processed within 3–10 business days. The time it takes to appear on your
          statement depends on your bank or card issuer.
        </p>

        <h2 className="text-xl font-semibold">Questions?</h2>
        <p>If you have any questions about our refund policy, please contact our support team.</p>
      </section>
    </main>
  );
};

export default Refund;
