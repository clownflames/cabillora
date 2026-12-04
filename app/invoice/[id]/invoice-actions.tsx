"use client";

import { Printer, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function InvoiceActions({ invoiceId }: { invoiceId: string }) {
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: "Invoice " + invoiceId, url });
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        window.alert("Invoice link copied.");
      } else window.print();
    } catch {
      /* The client may cancel the native share dialog. */
    }
  }

  return (
    <div className="invoice-actions flex flex-wrap items-center gap-2 print:hidden">
      <Button type="button" variant="outline" onClick={() => window.print()} className="h-9 px-3 text-sm">
        <Printer /> Download / print PDF
      </Button>
      <Button type="button" onClick={() => void share()} className="h-9 px-3 text-sm">
        <Share2 /> Share invoice
      </Button>
    </div>
  );
}
