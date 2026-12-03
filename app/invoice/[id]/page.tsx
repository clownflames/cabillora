import type { Metadata } from "next";
import { initialInvoices } from "@/lib/demo-data";
import InvoiceDocument from "@/app/invoice/[id]/invoice-document";

export const metadata: Metadata = { title: "Invoice · Billora" };

type Props = { params: Promise<{ id: string }> };

export default async function SharedInvoicePage({ params }: Props) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  return <InvoiceDocument id={decodedId} fallback={initialInvoices.find((item) => item.id === decodedId) ?? null}/>;
}
