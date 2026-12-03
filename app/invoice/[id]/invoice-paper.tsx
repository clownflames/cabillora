import InvoiceActions from "@/app/invoice/[id]/invoice-actions";
import { invoiceTotal, money, niceDate, type BusinessSettings, type Invoice } from "@/lib/invoice";

export default function InvoicePaper({ invoice, business }: { invoice: Invoice; business: BusinessSettings }) {
  const taxAmount = Math.round((invoice.amount * invoice.tax) / 100);
  return (
    <main className="shared-wrap">
      <InvoiceActions invoiceId={invoice.number} />
      <article className="invoice-paper card" id="invoice">
        <div className="invoice-paper-top">
          <div>
            <h1>Invoice</h1>
            <small>{invoice.number}</small>
            <small>
              {business.name}
              {business.address ? " · " + business.address : ""}
            </small>
            {business.email && (
              <small>
                {business.email}
                {business.phone ? " · " + business.phone : ""}
              </small>
            )}
            {business.gstin && <small>GSTIN · {business.gstin}</small>}
          </div>
          <div style={{ textAlign: "right" }}>
            <span className={"pill " + invoice.status}>{invoice.status}</span>
            <small>Created {niceDate(invoice.date)}</small>
          </div>
        </div>
        <div className="invoice-paper-parties">
          <div>
            <small>Bill to</small>
            <strong>{invoice.client}</strong>
            <small style={{ marginTop: 5, textTransform: "none" }}>{[invoice.email, invoice.phone].filter(Boolean).join(" · ") || "No contact details"}</small>
          </div>
          <div>
            <small>Due date</small>
            <strong>{niceDate(invoice.due)}</strong>
            <small style={{ marginTop: 5, textTransform: "none" }}>{invoice.description}</small>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>DESCRIPTION</th>
                <th>SUBTOTAL</th>
                <th>GST</th>
                <th>TOTAL</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{invoice.description}</td>
                <td>{money(invoice.amount)}</td>
                <td>
                  {invoice.tax}% · {money(taxAmount)}
                </td>
                <td>
                  <strong>{money(invoiceTotal(invoice))}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="paper-total">
          <div>
            <span>Subtotal</span>
            <span>{money(invoice.amount)}</span>
          </div>
          <div>
            <span>GST · {invoice.tax}%</span>
            <span>{money(taxAmount)}</span>
          </div>
          <div>
            <span>Total due</span>
            <span>{money(invoiceTotal(invoice))}</span>
          </div>
        </div>
        {business.upiId && (
          <div className="success-note" style={{ marginTop: 16 }}>
            UPI · {business.upiId}
          </div>
        )}
        <div className="success-note" style={{ marginTop: 16 }}>
          This invoice is stored in Billora. Online payment checkout is not configured yet, so no payment can be taken
          from this page.
        </div>
        <span className="button" style={{ marginTop: 15, display: "flex", pointerEvents: "none" }}>
          Payment checkout · not configured
        </span>
      </article>
      <p className="muted" style={{ marginTop: 14, textAlign: "center", fontSize: 10 }}>
        Billora invoice · {invoice.number}
      </p>
    </main>
  );
}
