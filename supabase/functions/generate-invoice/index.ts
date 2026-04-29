import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { jsPDF } from "https://esm.sh/jspdf@2.5.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function fmtMoney(cents: number, currency: string) {
  const v = (cents ?? 0) / 100;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(v);
  } catch {
    return `${v.toFixed(2)} ${currency}`;
  }
}

function buildPdf(invoice: any): Uint8Array {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  let y = 50;

  // Header
  doc.setFontSize(22);
  doc.setTextColor(20, 20, 30);
  doc.text("INVOICE", 40, y);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(`#${invoice.invoice_number}`, 40, y + 18);

  // Brand right
  doc.setFontSize(14);
  doc.setTextColor(20, 20, 30);
  doc.text("FunnelForge", pageW - 40, y, { align: "right" });
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text("Sales Funnel & Marketing Automation", pageW - 40, y + 14, {
    align: "right",
  });

  y += 60;
  doc.setDrawColor(220);
  doc.line(40, y, pageW - 40, y);

  // Bill to
  y += 25;
  doc.setFontSize(10);
  doc.setTextColor(110);
  doc.text("BILL TO", 40, y);
  doc.text("ISSUE DATE", pageW - 200, y);
  doc.text("STATUS", pageW - 100, y);

  y += 16;
  doc.setFontSize(11);
  doc.setTextColor(30);
  doc.text(invoice.client_name || invoice.client_email, 40, y);
  doc.text(
    new Date(invoice.issued_at).toLocaleDateString("en-US"),
    pageW - 200,
    y,
  );
  doc.setTextColor(
    invoice.status === "paid" ? 20 : 200,
    invoice.status === "paid" ? 140 : 130,
    invoice.status === "paid" ? 60 : 30,
  );
  doc.text((invoice.status || "issued").toUpperCase(), pageW - 100, y);

  doc.setTextColor(90);
  doc.setFontSize(10);
  y += 14;
  doc.text(invoice.client_email, 40, y);

  // Items table
  y += 40;
  doc.setFillColor(245, 245, 250);
  doc.rect(40, y, pageW - 80, 24, "F");
  doc.setFontSize(10);
  doc.setTextColor(70);
  doc.text("DESCRIPTION", 50, y + 16);
  doc.text("AMOUNT", pageW - 50, y + 16, { align: "right" });

  y += 40;
  doc.setTextColor(30);
  doc.setFontSize(11);

  const items: { label: string; amount: number }[] = [];
  if (invoice.setup_cents > 0) {
    items.push({
      label: `${invoice.plan_name ?? "Plan"} — Setup Fee (${invoice.market_name ?? ""})`,
      amount: invoice.setup_cents,
    });
  }
  if (invoice.monthly_cents > 0) {
    items.push({
      label: `${invoice.plan_name ?? "Plan"} — ${invoice.billing === "yearly" ? "Yearly" : "Monthly"} Subscription`,
      amount: invoice.monthly_cents,
    });
  }
  if (items.length === 0) {
    items.push({
      label: invoice.plan_name ?? "Subscription",
      amount: invoice.subtotal_cents,
    });
  }

  for (const it of items) {
    doc.text(it.label, 50, y);
    doc.text(fmtMoney(it.amount, invoice.currency), pageW - 50, y, {
      align: "right",
    });
    y += 22;
  }

  // Totals
  y += 10;
  doc.setDrawColor(230);
  doc.line(pageW - 240, y, pageW - 40, y);
  y += 20;
  doc.setFontSize(10);
  doc.setTextColor(110);
  doc.text("Subtotal", pageW - 240, y);
  doc.setTextColor(30);
  doc.text(fmtMoney(invoice.subtotal_cents, invoice.currency), pageW - 40, y, {
    align: "right",
  });

  if (invoice.discount_cents > 0) {
    y += 18;
    doc.setTextColor(110);
    doc.text(
      `Discount${invoice.coupon_code ? ` (${invoice.coupon_code})` : ""}`,
      pageW - 240,
      y,
    );
    doc.setTextColor(200, 60, 60);
    doc.text(
      `- ${fmtMoney(invoice.discount_cents, invoice.currency)}`,
      pageW - 40,
      y,
      { align: "right" },
    );
  }

  y += 24;
  doc.setDrawColor(180);
  doc.line(pageW - 240, y, pageW - 40, y);
  y += 20;
  doc.setFontSize(13);
  doc.setTextColor(20);
  doc.text("Total", pageW - 240, y);
  doc.text(fmtMoney(invoice.total_cents, invoice.currency), pageW - 40, y, {
    align: "right",
  });

  // Footer
  doc.setFontSize(9);
  doc.setTextColor(140);
  doc.text(
    "Thank you for your business — FunnelForge",
    pageW / 2,
    doc.internal.pageSize.getHeight() - 30,
    { align: "center" },
  );

  const ab = doc.output("arraybuffer");
  return new Uint8Array(ab);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const auth = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: auth } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const orderId = body.subscription_order_id as string | undefined;
    const invoiceId = body.invoice_id as string | undefined;
    if (!orderId && !invoiceId) {
      return new Response(
        JSON.stringify({
          error: "subscription_order_id or invoice_id required",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // Authorization
    const { data: roles } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id);
    const isAdmin = (roles ?? []).some((r) => r.role === "admin");

    let invoice: any = null;

    if (invoiceId) {
      const { data, error } = await admin
        .from("invoices")
        .select("*")
        .eq("id", invoiceId)
        .maybeSingle();
      if (error || !data) throw new Error(error?.message ?? "Invoice not found");
      invoice = data;
    } else {
      // From order
      const { data: order, error: orderErr } = await admin
        .from("subscription_orders")
        .select("*")
        .eq("id", orderId!)
        .maybeSingle();
      if (orderErr || !order)
        throw new Error(orderErr?.message ?? "Order not found");

      if (!isAdmin && order.client_user_id !== userData.user.id) {
        return new Response(JSON.stringify({ error: "Forbidden" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Existing invoice for this order
      const { data: existing } = await admin
        .from("invoices")
        .select("*")
        .eq("subscription_order_id", order.id)
        .maybeSingle();

      if (existing) {
        invoice = existing;
      } else {
        const [planRes, marketRes] = await Promise.all([
          admin
            .from("pricing_plans")
            .select("name_en, name_ar")
            .eq("id", order.plan_id)
            .maybeSingle(),
          admin
            .from("pricing_markets")
            .select("name_en, name_ar, code")
            .eq("id", order.market_id)
            .maybeSingle(),
        ]);

        const { data: numData, error: numErr } = await admin.rpc(
          "generate_invoice_number",
        );
        if (numErr) throw numErr;

        const subtotal =
          (order.subtotal_amount_cents as number) ||
          (order.setup_amount_cents as number) +
            (order.monthly_amount_cents as number);

        const insertPayload = {
          invoice_number: numData as string,
          subscription_order_id: order.id,
          client_user_id: order.client_user_id,
          client_email: order.client_email,
          client_name: order.client_name,
          currency: order.currency,
          subtotal_cents: subtotal,
          discount_cents: order.discount_amount_cents ?? 0,
          total_cents: order.total_amount_cents,
          setup_cents: order.setup_amount_cents,
          monthly_cents: order.monthly_amount_cents,
          billing: order.billing,
          plan_name: planRes.data?.name_en ?? null,
          market_name: marketRes.data?.name_en ?? null,
          coupon_code: order.coupon_code,
          status: order.status === "active" ? "paid" : "issued",
        };

        const { data: created, error: insErr } = await admin
          .from("invoices")
          .insert(insertPayload)
          .select("*")
          .single();
        if (insErr) throw insErr;
        invoice = created;
      }
    }

    // Authorization for invoice access
    if (
      !isAdmin &&
      invoice.client_user_id !== userData.user.id &&
      invoice.client_email !== userData.user.email
    ) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Generate PDF if not already stored
    const isNewPdf = !invoice.pdf_url;
    if (isNewPdf) {
      const pdfBytes = buildPdf(invoice);
      const ownerId = invoice.client_user_id ?? userData.user.id;
      const path = `${ownerId}/${invoice.invoice_number}.pdf`;

      const { error: upErr } = await admin.storage
        .from("invoices")
        .upload(path, pdfBytes, {
          contentType: "application/pdf",
          upsert: true,
        });
      if (upErr) throw upErr;

      const { data: updated, error: updErr } = await admin
        .from("invoices")
        .update({ pdf_url: path })
        .eq("id", invoice.id)
        .select("*")
        .single();
      if (updErr) throw updErr;
      invoice = updated;
    }

    // Signed URL for client download (1 hour)
    const { data: signed, error: signErr } = await admin.storage
      .from("invoices")
      .createSignedUrl(invoice.pdf_url, 3600);
    if (signErr) throw signErr;

    // Send invoice email on first PDF generation (best-effort)
    if (isNewPdf && invoice.client_email) {
      try {
        const fmtAmount = `${(invoice.total_cents / 100).toLocaleString()} ${invoice.currency}`;
        await admin.functions.invoke("send-email", {
          body: {
            to: invoice.client_email,
            template: "invoice_issued",
            data: {
              client_name: invoice.client_name,
              invoice_number: invoice.invoice_number,
              amount: fmtAmount,
              plan_name: invoice.plan_name,
              download_url: signed.signedUrl,
            },
          },
        });
      } catch (_e) {
        // non-critical
      }
    }

    return new Response(
      JSON.stringify({ invoice, download_url: signed.signedUrl }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: String(e instanceof Error ? e.message : e) }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
