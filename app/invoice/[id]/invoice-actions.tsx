"use client";

export default function InvoiceActions({ invoiceId }: { invoiceId: string }) {
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `Invoice ${invoiceId}`, url });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(url); window.alert("Invoice link copied."); }
      else window.print();
    } catch { /* The client may cancel the native share dialog. */ }
  }

  return <div className="invoice-actions" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 15 }}>
    <a className="brand" href="/"><img src="/logo-mark.png" alt=""/><span>billora<span>.</span></span></a>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      <button className="button small" type="button" onClick={() => window.print()}>Download / print PDF</button>
      <button className="button primary small" type="button" onClick={() => void share()}>Share invoice</button>
    </div>
  </div>;
}
