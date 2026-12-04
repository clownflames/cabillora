"use client";

import { useEffect, useState } from "react";
import { initialInvoices, money, niceDate, type Invoice } from "@/lib/demo-data";
import InvoiceActions from "@/app/invoice/[id]/invoice-actions";

const invoiceStorageKey = "cabillora-demo-invoices-v1";
const settingsStorageKey = "cabillora-demo-settings-v1";
type BusinessProfile = { name: string; email: string; phone: string; gstin: string; address: string; upiId: string };
const defaultBusiness: BusinessProfile = { name: "Studio Katha", email: "hello@example.com", phone: "+91 98765 43210", gstin: "", address: "", upiId: "" };

export default function InvoiceDocument({ id, fallback }: { id: string; fallback: Invoice | null }) {
  const [invoice, setInvoice] = useState<Invoice | null>(fallback ?? null);
  const [business, setBusiness] = useState<BusinessProfile>(defaultBusiness);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const savedBusiness = window.localStorage.getItem(settingsStorageKey);
      if (savedBusiness) setBusiness({ ...defaultBusiness, ...JSON.parse(savedBusiness) });
    } catch { /* Use the default business profile if saved preferences are invalid. */ }
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(invoiceStorageKey) || "null");
      if (Array.isArray(stored)) {
        const match = (stored as Invoice[]).find((item) => item?.id === id);
        if (match) setInvoice(match);
        else if (fallback) setInvoice(fallback);
        else if (initialInvoices.some((item) => item.id === id)) setInvoice(initialInvoices.find((item) => item.id === id) || null);
      } else if (!fallback) setInvoice(initialInvoices.find((item) => item.id === id) || null);
    } catch { if (!fallback) setInvoice(initialInvoices.find((item) => item.id === id) || null); }
    setReady(true);
  }, [fallback, id]);

  if (!ready) return <main className="shared-wrap"><div className="card empty-state">Preparing your invoice…</div></main>;
  if (!invoice) return <main className="shared-wrap"><InvoiceActions invoiceId={id}/><section className="panel panel-pad"><h1 style={{ fontSize: 21 }}>Invoice not found</h1><p className="muted" style={{ fontSize: 12, lineHeight: 1.7 }}>This sample invoice does not exist in this browser. Sample share links only work on the browser where the demo invoice was created.</p><a className="button" href="/dashboard" style={{ display: "inline-flex", marginTop: 8 }}>Back to dashboard</a></section></main>;

  const taxAmount = Math.round(invoice.amount * invoice.tax / 100);

  return <main className="shared-wrap"><InvoiceActions invoiceId={invoice.id}/><article className="invoice-paper card" id="invoice"><div className="invoice-paper-top"><div><h1>Invoice</h1><small>{invoice.id}</small><small>{business.name}{business.address ? ` · ${business.address}` : ""}</small>{business.email && <small>{business.email}{business.phone ? ` · ${business.phone}` : ""}</small>}{business.gstin && <small>GSTIN · {business.gstin}</small>}</div><div style={{ textAlign: "right" }}><span className={`pill ${invoice.status}`}>{invoice.status}</span><small>Created {niceDate(invoice.date)}</small></div></div><div className="invoice-paper-parties"><div><small>Bill to</small><strong>{invoice.client}</strong><small style={{ marginTop: 5, textTransform: "none" }}>{invoice.email || "Client email not provided"}</small></div><div><small>Due date</small><strong>{niceDate(invoice.due)}</strong><small style={{ marginTop: 5, textTransform: "none" }}>{invoice.description}</small></div></div><div className="table-wrap"><table><thead><tr><th>DESCRIPTION</th><th>SUBTOTAL</th><th>GST</th><th>TOTAL</th></tr></thead><tbody><tr><td>{invoice.description}</td><td>{money(invoice.amount)}</td><td>{invoice.tax}% · {money(taxAmount)}</td><td><strong>{money(invoice.amount + taxAmount)}</strong></td></tr></tbody></table></div><div className="paper-total"><div><span>Subtotal</span><span>{money(invoice.amount)}</span></div><div><span>GST · {invoice.tax}%</span><span>{money(taxAmount)}</span></div><div><span>Total due</span><span>{money(invoice.amount + taxAmount)}</span></div></div><div className="success-note" style={{ marginTop: 22 }}>Sample invoice preview. Before accepting payment, connect a server-generated payment link, a verified Razorpay checkout, and a database-backed invoice.</div><span className="button" style={{ marginTop: 15, display: "flex", pointerEvents: "none" }}>Payment checkout · not configured</span></article><p className="muted" style={{ marginTop: 14, textAlign: "center", fontSize: 10 }}>Demo invoice · Cabillora</p></main>;
}
