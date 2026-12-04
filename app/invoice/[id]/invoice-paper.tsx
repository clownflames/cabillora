import Link from "next/link";
import { FileText, Mail, Phone } from "lucide-react";
import InvoiceActions from "@/app/invoice/[id]/invoice-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  initials,
  invoiceTotal,
  money,
  niceDate,
  type BusinessSettings,
  type Invoice,
  type InvoiceStatus,
} from "@/lib/invoice";

const statusVariant: Record<InvoiceStatus, "success" | "warning" | "danger" | "muted"> = {
  Paid: "success",
  Pending: "warning",
  Overdue: "danger",
  Draft: "muted",
};

export default function InvoicePaper({ invoice, business }: { invoice: Invoice; business: BusinessSettings }) {
  const taxAmount = Math.round((invoice.amount * invoice.tax) / 100);
  const contact = [invoice.email, invoice.phone].filter(Boolean).join(" · ");
  const businessContact = [business.email, business.phone].filter(Boolean);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12 print:max-w-none print:p-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link className="flex items-center gap-2 text-base font-semibold tracking-tight" href="/">
          <span className="bg-primary text-primary-foreground flex size-8 items-center justify-center">
            <FileText className="size-4" />
          </span>
          cabillora<span className="text-primary">.</span>
        </Link>
        <InvoiceActions invoiceId={invoice.number} />
      </div>

      <Card className="overflow-hidden py-0 shadow-sm print:border-0 print:shadow-none">
        <CardContent className="p-6 sm:p-10 print:p-0">
          <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              {business.logoUrl ? (
                <img
                  src={business.logoUrl}
                  alt={business.name ? business.name + " logo" : "Business logo"}
                  className="bg-background h-16 w-16 border object-contain p-1"
                />
              ) : (
                <span className="bg-primary/10 text-primary flex h-16 w-16 items-center justify-center border text-lg font-semibold">
                  {initials(business.name || "Cabillora")}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-xl font-semibold leading-tight tracking-tight sm:text-2xl">
                  {business.name || "Your business"}
                </p>
                {business.address && (
                  <p className="text-muted-foreground mt-1.5 max-w-xs text-sm leading-relaxed">{business.address}</p>
                )}
                {businessContact.length > 0 && (
                  <div className="text-muted-foreground mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    {business.email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="size-3.5" /> {business.email}
                      </span>
                    )}
                    {business.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="size-3.5" /> {business.phone}
                      </span>
                    )}
                  </div>
                )}
                {business.gstin && <p className="text-muted-foreground mt-1 text-xs">GSTIN · {business.gstin}</p>}
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-muted-foreground text-[11px] font-medium uppercase tracking-[0.18em]">Invoice</p>
              <p className="mt-1 text-xl font-semibold tracking-tight">{invoice.number}</p>
              <Badge variant={statusVariant[invoice.status]} className="mt-2 px-2 py-0.5 text-[11px]">
                {invoice.status}
              </Badge>
              <p className="text-muted-foreground mt-2 text-xs">Issued {niceDate(invoice.date)}</p>
            </div>
          </header>

          <Separator className="my-6" />

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-muted-foreground text-[11px] font-medium uppercase tracking-wider">Bill to</p>
              <p className="mt-1.5 text-sm font-semibold">{invoice.client}</p>
              <p className="text-muted-foreground mt-0.5 text-sm">{contact || "No contact details"}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-muted-foreground text-[11px] font-medium uppercase tracking-wider">Due date</p>
              <p className="mt-1.5 text-sm font-semibold">{niceDate(invoice.due)}</p>
              <p className="text-muted-foreground mt-0.5 text-sm">{invoice.description}</p>
            </div>
          </div>

          <div className="mt-7 border">
            <Table className="text-sm">
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="text-[11px]">Description</TableHead>
                  <TableHead className="text-right text-[11px]">Subtotal</TableHead>
                  <TableHead className="text-right text-[11px]">GST</TableHead>
                  <TableHead className="text-right text-[11px]">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow className="hover:bg-transparent">
                  <TableCell className="whitespace-normal py-4 text-sm font-medium">{invoice.description}</TableCell>
                  <TableCell className="text-right text-sm">{money(invoice.amount)}</TableCell>
                  <TableCell className="text-right text-sm">
                    {money(taxAmount)}<span className="text-muted-foreground ml-1 text-xs">({invoice.tax}%)</span>
                  </TableCell>
                  <TableCell className="text-right text-sm font-semibold">{money(invoiceTotal(invoice))}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <div className="mt-6 flex justify-end">
            <div className="w-full space-y-2 text-sm sm:max-w-xs">
              <div className="text-muted-foreground flex items-center justify-between gap-6">
                <span>Subtotal</span>
                <span>{money(invoice.amount)}</span>
              </div>
              <div className="text-muted-foreground flex items-center justify-between gap-6">
                <span>GST · {invoice.tax}%</span>
                <span>{money(taxAmount)}</span>
              </div>
              <div className="flex items-center justify-between gap-6 border-t pt-2 text-base font-semibold">
                <span>Total due</span>
                <span>{money(invoiceTotal(invoice))}</span>
              </div>
            </div>
          </div>

          {business.upiId && (
            <div className="bg-muted/50 mt-6 border p-3 text-sm">
              Pay via UPI · <span className="font-semibold">{business.upiId}</span>
            </div>
          )}

          <Separator className="my-6" />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground max-w-md text-xs leading-relaxed">
              This invoice is stored in Cabillora. Online checkout is not configured yet, so no payment can be taken from
              this page.
            </p>
            <Badge variant="muted" className="w-fit">Checkout · not configured</Badge>
          </div>
        </CardContent>
      </Card>

      <p className="text-muted-foreground mt-4 text-center text-xs">Cabillora invoice · {invoice.number}</p>
    </main>
  );
}
