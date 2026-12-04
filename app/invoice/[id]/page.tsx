import type { Metadata } from "next";
import Link from "next/link";
import InvoicePaper from "@/app/invoice/[id]/invoice-paper";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "cn";
import { getPublicInvoice } from "@/lib/workspace";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const data = await getPublicInvoice(decodeURIComponent(id));
  if (!data) return { title: "Invoice not found · Cabillora" };
  return {
    title: data.invoice.number + " · " + (data.settings.name || "Invoice") + " · Cabillora",
    description: "Invoice " + data.invoice.number + " from " + (data.settings.name || "Cabillora") + ".",
  };
}

export default async function SharedInvoicePage({ params }: Props) {
  const { id } = await params;
  const data = await getPublicInvoice(decodeURIComponent(id));

  if (!data) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-lg items-center px-4 py-10 sm:px-6">
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="text-lg">Invoice not found</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              This invoice link is invalid or the invoice has been deleted. Ask the sender for a new link.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link className={cn(buttonVariants({ variant: "outline", size: "sm" }))} href="/dashboard">
              Back to dashboard
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  return <InvoicePaper invoice={data.invoice} business={data.settings} />;
}
