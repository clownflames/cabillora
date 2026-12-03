import type { Metadata } from "next";
import InvoicePaper from "@/app/invoice/[id]/invoice-paper";
import { getPublicInvoice } from "@/lib/workspace";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Invoice · Billora" };

type Props = { params: Promise<{ id: string }> };

export default async function SharedInvoicePage({ params }: Props) {
  const { id } = await params;
  const data = await getPublicInvoice(decodeURIComponent(id));

  if (!data) {
    return (
      <main className="shared-wrap">
        <section className="panel panel-pad">
          <h1 style={{ fontSize: 21 }}>Invoice not found</h1>
          <p className="muted" style={{ fontSize: 12, lineHeight: 1.7 }}>
            This invoice link is invalid or the invoice has been deleted. Ask the sender for a new link.
          </p>
          <a className="button" href="/dashboard" style={{ display: "inline-flex", marginTop: 8 }}>
            Back to dashboard
          </a>
        </section>
      </main>
    );
  }

  return <InvoicePaper invoice={data.invoice} business={data.settings} />;
}
