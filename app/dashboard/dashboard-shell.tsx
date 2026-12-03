"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { initialClients, initialInvoices, initials, money, niceDate, type Client, type Invoice, type InvoiceStatus } from "@/lib/demo-data";

type Page = "overview" | "invoices" | "clients" | "reminders" | "reports" | "settings";
type IconName = "grid" | "file" | "users" | "bell" | "chart" | "settings" | "plus" | "search" | "download" | "send" | "clock" | "arrow" | "menu" | "external" | "copy" | "check";

function Icon({ name }: { name: IconName }) {
  const shared = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></>,
    file: <><path d="M7 3h8l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v6h6M9 14h7M9 18h7"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    chart: <><path d="M3 3v18h18M8 15l4-5 4 3 5-7"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19 13.5 1.4 1.1-1.5 2.6-1.7-.6-1.4.8-.3 1.8h-3l-.3-1.8-1.5-.8-1.7.6-1.5-2.6 1.5-1.1v-1.7l-1.5-1.1 1.5-2.6 1.7.6 1.5-.8.3-1.8h3l.3 1.8 1.4.8 1.7-.6 1.5 2.6-1.4 1.1z" transform="translate(-1 -1)"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>, search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></>,
    send: <><path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10"/></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    external: <><path d="M14 3h7v7M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></>,
    copy: <><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
  };
  return <svg {...shared}>{paths[name]}</svg>;
}

function Status({ status }: { status: InvoiceStatus }) { return <span className={`pill ${status}`}>{status}</span>; }
function Avatar({ name }: { name: string }) { return <span className="client-dot">{initials(name)}</span>; }
function VideoPlaceholder() { return <section className="video-placeholder video-dash" aria-label="Dashboard YouTube video placeholder"><div><span className="play-circle" aria-hidden="true">▶</span><strong>Your dashboard walkthrough goes here</strong><p>Your YouTube tutorial can go right here.<br/>Add the video embed when it&apos;s ready.</p></div></section>; }

const pageNames: Record<Page, string> = { overview: "Overview", invoices: "Invoices", clients: "Clients", reminders: "Reminders", reports: "Reports", settings: "Settings" };
const storeKey = "billora-demo-invoices-v1";
const clientStoreKey = "billora-demo-clients-v1";

export default function DashboardShell() {
  const [page, setPage] = useState<Page>("overview");
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [clients, setClients] = useState<Client[]>(initialClients);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [modal, setModal] = useState<"invoice" | "client" | null>(null);
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [remindersEnabled, setRemindersEnabled] = useState(true);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(storeKey);
      if (saved) {
        const value: unknown = JSON.parse(saved);
        if (Array.isArray(value)) setInvoices(value as Invoice[]);
      }
    } catch { /* Saved demo data is optional. */ }
    try {
      const savedClients = window.localStorage.getItem(clientStoreKey);
      if (savedClients) {
        const value: unknown = JSON.parse(savedClients);
        if (Array.isArray(value)) setClients(value as Client[]);
      }
    } catch { /* Saved demo data is optional. */ }
  }, []);

  useEffect(() => { document.title = `${pageNames[page]} · Billora`; }, [page]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }, []);

  const persistInvoices = (next: Invoice[]) => {
    setInvoices(next);
    try { window.localStorage.setItem(storeKey, JSON.stringify(next)); } catch { /* Private browsing may disable storage. */ }
  };

  const nav = (next: Page) => { setPage(next); setQuery(""); setFilter("All"); setSidebarOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const visibleInvoices = useMemo(() => invoices.filter((invoice) => (filter === "All" || invoice.status === filter) && `${invoice.id} ${invoice.client} ${invoice.description} ${invoice.status}`.toLowerCase().includes(query.toLowerCase())), [invoices, filter, query]);
  const visibleClients = useMemo(() => clients.filter((client) => `${client.name} ${client.company} ${client.email}`.toLowerCase().includes(query.toLowerCase())), [clients, query]);
  const sum = (status: InvoiceStatus) => invoices.filter((invoice) => invoice.status === status).reduce((total, invoice) => total + invoice.amount, 0);
  const totalPaid = sum("Paid");
  const pending = sum("Pending");
  const overdue = sum("Overdue");
  const totalBilled = invoices.filter((invoice) => invoice.status !== "Draft").reduce((total, invoice) => total + invoice.amount, 0);

  const exportReport = () => {
    const rows = [["Invoice", "Client", "Description", "Issue date", "Due date", "Subtotal INR", "GST percent", "Status"], ...invoices.map((invoice) => [invoice.id, invoice.client, invoice.description, invoice.date, invoice.due, String(invoice.amount), String(invoice.tax), invoice.status])];
    const blob = new Blob([rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "billora-invoices-demo.csv"; link.click(); URL.revokeObjectURL(link.href);
  };

  const sendReminder = async (invoice: Invoice) => {
    const share = `${window.location.origin}/invoice/${encodeURIComponent(invoice.id)}`;
    const text = `A friendly reminder about invoice ${invoice.id} for ${money(invoice.amount)}. View your invoice: ${share}`;
    const whatsapp = invoice.email ? `https://wa.me/?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(whatsapp, "_blank", "noopener,noreferrer");
    notify("WhatsApp opened with a ready-to-send reminder. Messages are never sent automatically.");
  };

  const invoiceRows = (list: Invoice[], limit?: number) => {
    const rows = limit ? list.slice(0, limit) : list;
    if (!rows.length) return <tr><td colSpan={6} className="empty-state">Nothing here yet. Create an invoice and it will show up here.</td></tr>;
    return rows.map((invoice) => <tr key={invoice.id}>
      <td><Link className="invoice-id" href={`/invoice/${encodeURIComponent(invoice.id)}`}>{invoice.id}</Link></td>
      <td><div className="client-cell"><Avatar name={invoice.client}/>{invoice.client}</div></td>
      <td>{niceDate(invoice.date)}</td><td>{money(invoice.amount + Math.round(invoice.amount * invoice.tax / 100))}</td>
      <td><Status status={invoice.status}/></td><td>{niceDate(invoice.due)}</td>
    </tr>);
  };

  const TablePanel = ({ list, title, allLink = false, limit }: { list: Invoice[]; title: string; allLink?: boolean; limit?: number }) => <section className="panel table-panel"><div className="table-toolbar"><strong>{title}</strong>{allLink && <button className="text-link" onClick={() => nav("invoices")}>All invoices →</button>}</div><div className="table-wrap"><table><thead><tr><th>INVOICE</th><th>CLIENT</th><th>ISSUED</th><th>AMOUNT</th><th>STATUS</th><th>DUE DATE</th></tr></thead><tbody>{invoiceRows(list, limit)}</tbody></table></div></section>;

  const Heading = ({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children?: ReactNode }) => <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{children && <div className="page-actions">{children}</div>}</div>;
  const Action = ({ children, onClick, primary = false }: { children: ReactNode; onClick: () => void; primary?: boolean }) => <button className={`button small ${primary ? "primary" : ""}`} onClick={onClick}>{children}</button>;
  const DemoBanner = () => <div className="demo-note demo-banner"><strong>Demo workspace</strong><span>Sample invoices &amp; clients are stored in this browser only. Your database schema hasn&apos;t been changed.</span></div>;
  const Stats = () => <div className="stats-grid"><article className="stat-card card"><div className="stat-label">Total collected<span className="stat-symbol"><Icon name="arrow"/></span></div><div className="stat-value">{money(totalPaid)}</div><div className="stat-caption"><span className="trend-up">{invoices.filter((item) => item.status === "Paid").length} paid invoices</span> · demo data</div></article><article className="stat-card card"><div className="stat-label">Pending payments<span className="stat-symbol amber"><Icon name="clock"/></span></div><div className="stat-value">{money(pending)}</div><div className="stat-caption">{invoices.filter((item) => item.status === "Pending").length} invoices awaiting payment</div></article><article className="stat-card card"><div className="stat-label">Overdue<span className="stat-symbol rose"><Icon name="bell"/></span></div><div className="stat-value">{money(overdue)}</div><div className="stat-caption"><span className="trend-down">{invoices.filter((item) => item.status === "Overdue").length} invoices</span> · follow up when you&apos;re ready</div></article><article className="stat-card card"><div className="stat-label">Total invoiced<span className="stat-symbol blue"><Icon name="file"/></span></div><div className="stat-value">{money(totalBilled)}</div><div className="stat-caption">{invoices.filter((item) => item.status !== "Draft").length} sample invoices</div></article></div>;

  function DashboardView() {
    const maxCash = Math.max(totalPaid, pending, overdue, 1);
    const barWidth = (value: number) => `${Math.max(value ? (value / maxCash) * 100 : 0, 4)}%`;
    return <><Heading eyebrow="Your business, at a glance" title="Good morning 👋" description="Here’s what’s happening with your invoices today."><Action onClick={exportReport}><Icon name="download"/> Export</Action><Action primary onClick={() => setModal("invoice")}><Icon name="plus"/> New invoice</Action></Heading>
      <Stats/>
      <div className="quick-row"><button className="quick-card" onClick={() => setModal("invoice")}><span className="stat-symbol"><Icon name="plus"/></span><span><strong>Create an invoice</strong><small>Build a client-ready invoice</small></span></button><button className="quick-card" onClick={() => setModal("client")}><span className="stat-symbol"><Icon name="users"/></span><span><strong>Add a client</strong><small>Keep your contacts together</small></span></button><button className="quick-card" onClick={() => nav("reminders")}><span className="stat-symbol amber"><Icon name="send"/></span><span><strong>Review reminders</strong><small>{invoices.filter((item) => item.status === "Overdue").length} overdue invoices to check</small></span></button></div>
      <div className="two-col"><section className="panel panel-pad"><div className="panel-heading"><div><strong>Payments overview</strong><p>Sample totals by invoice status</p></div><span className="pill Paid">Demo</span></div><div className="collection-amount">{money(totalBilled)}<span className="muted" style={{ marginLeft: 7, fontSize: 9, fontWeight: 450 }}>subtotal</span></div><div className="collection-track"><span style={{ width: barWidth(totalPaid) }}/><span style={{ width: barWidth(pending) }}/><span style={{ width: barWidth(overdue) }}/></div><div className="collection-list"><div className="collection-row"><span>Paid</span><strong>{money(totalPaid)} · {invoices.filter((item) => item.status === "Paid").length}</strong></div><div className="collection-row"><span>Pending</span><strong>{money(pending)} · {invoices.filter((item) => item.status === "Pending").length}</strong></div><div className="collection-row"><span>Overdue</span><strong>{money(overdue)} · {invoices.filter((item) => item.status === "Overdue").length}</strong></div></div></section><section className="panel panel-pad"><div className="panel-heading"><div><strong>Invoice tips</strong><p>A few easy ways to stay on top</p></div><Icon name="clock"/></div><div className="activity-list"><div className="activity-row"><span className="activity-icon"><Icon name="file"/></span><div><strong>Make the next step obvious</strong><p>Share the invoice page with your client.</p></div></div><div className="activity-row"><span className="activity-icon"><Icon name="bell"/></span><div><strong>Follow up when you&apos;re ready</strong><p>Open a prepared message; you choose when to send.</p></div></div></div></section></div>
      <TablePanel list={invoices} limit={5} allLink title="Recent invoices"/><VideoPlaceholder/></>;
  }

  function InvoicesView() {
    return <><Heading eyebrow="Everything in one place" title="Invoices" description="Create, share and keep an eye on what’s been paid."><Action onClick={exportReport}><Icon name="download"/> Export CSV</Action><Action primary onClick={() => setModal("invoice")}><Icon name="plus"/> New invoice</Action></Heading><DemoBanner/><Stats/><div className="search-toolbar"><input className="input search-input" aria-label="Search invoices" placeholder="Search invoices or clients…" value={query} onChange={(event) => setQuery(event.target.value)}/><select className="filter-control" aria-label="Filter invoice status" value={filter} onChange={(event) => setFilter(event.target.value)}>{["All", "Paid", "Pending", "Overdue", "Draft"].map((value) => <option key={value}>{value}</option>)}</select><span className="right-push"/><span className="muted" style={{ fontSize: 10 }}>{visibleInvoices.length} invoices</span></div><TablePanel list={visibleInvoices} title="All invoices"/><div className="success-note" style={{ marginTop: 12 }}>Invoices marked paid, pending and overdue here are examples; payment confirmation is not connected yet.</div></>;
  }

  function ClientsView() {
    return <><Heading eyebrow="People you work with" title="Clients" description="Keep useful client details and billing history close by."><Action primary onClick={() => setModal("client")}><Icon name="plus"/> Add client</Action></Heading><DemoBanner/><div className="search-toolbar"><input className="input search-input" aria-label="Search clients" placeholder="Search clients…" value={query} onChange={(event) => setQuery(event.target.value)}/><span className="right-push"/><span className="muted" style={{ fontSize: 10 }}>{visibleClients.length} clients</span></div><div className="clients-grid">{visibleClients.map((client) => <article className="client-card card" key={client.email}><div className="client-top"><span className="client-square">{initials(client.name)}</span><div><strong>{client.name}</strong><small>{client.company}</small></div><a className="text-link" href={`mailto:${encodeURIComponent(client.email)}`} style={{ marginLeft: "auto" }} aria-label={`Email ${client.name}`}><Icon name="send"/></a></div><div className="client-stats"><span>Total billed<strong>{money(client.billed)}</strong></span><span>Invoices<strong>{client.invoices}</strong></span></div><a className="text-link" href={`mailto:${encodeURIComponent(client.email)}`} style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 11 }}>Contact <Icon name="arrow"/></a></article>)}{visibleClients.length === 0 && <div className="empty-state">No matching clients found.</div>}</div></>;
  }

  function RemindersView() {
    const needsFollowup = invoices.filter((item) => item.status === "Overdue" || item.status === "Pending");
    return <><Heading eyebrow="An easy, friendly follow-up" title="Payment reminders" description="Choose who to contact and start a message when it suits you."><Action primary onClick={() => { if (!needsFollowup.length) return notify("There are no unpaid sample invoices to remind."); notify("Choose a client below to open a WhatsApp reminder draft."); document.getElementById("follow-up-list")?.scrollIntoView({ behavior: "smooth" }); }}><Icon name="send"/> Review reminders</Action></Heading><DemoBanner/><div className="reminder-cards"><article className="reminder-card card"><div className="stat-label">Overdue<span className="stat-symbol rose"><Icon name="clock"/></span></div><div className="stat-value">{invoices.filter((item) => item.status === "Overdue").length}</div><p>{money(overdue)} in sample invoices</p></article><article className="reminder-card card"><div className="stat-label">Pending<span className="stat-symbol amber"><Icon name="clock"/></span></div><div className="stat-value">{invoices.filter((item) => item.status === "Pending").length}</div><p>{money(pending)} waiting on a sample payment</p></article><article className="reminder-card card"><div className="stat-label">Automatic reminders<span className="stat-symbol blue"><Icon name="bell"/></span></div><div className="stat-value" style={{ fontSize: 16 }}>{remindersEnabled ? "Preview" : "Off"}</div><p>Sending needs an email or messaging provider.</p></article></div><section className="panel panel-pad" style={{ marginBottom: 12 }}><div className="panel-heading"><div><strong>Reminder preferences</strong><p>Suggestions only. Messages do not send automatically.</p></div><button className={`toggle ${remindersEnabled ? "on" : ""}`} aria-label="Toggle reminder preview" aria-pressed={remindersEnabled} onClick={() => setRemindersEnabled(!remindersEnabled)}/></div><div className="setting-row"><div><strong>Suggested first follow-up</strong><p>A friendly message a few days after the due date.</p></div><span className="muted" style={{ fontSize: 9 }}>Demo preview</span></div><div className="setting-row"><div><strong>Suggested second follow-up</strong><p>Keep it personal and confirm your preferred payment details.</p></div><span className="muted" style={{ fontSize: 9 }}>Demo preview</span></div></section><div id="follow-up-list"><TablePanel list={needsFollowup} title="Invoices to review"/></div><section className="panel panel-pad" style={{ marginTop: 12 }}><div className="panel-heading"><div><strong>Start a WhatsApp reminder</strong><p>Opening WhatsApp will fill in a draft. Review it and press Send there yourself.</p></div></div><div className="activity-list">{needsFollowup.map((invoice) => <div className="activity-row" key={invoice.id}><span className="activity-icon"><Icon name="bell"/></span><div style={{ flex: 1 }}><strong>{invoice.client} · {money(invoice.amount)}</strong><p>{invoice.id} · due {niceDate(invoice.due)}</p></div><button className="button small" onClick={() => void sendReminder(invoice)}><Icon name="send"/> Open WhatsApp</button></div>)}</div></section></>;
  }

  function ReportsView() {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
    const paidAmount = totalPaid || 1;
    return <><Heading eyebrow="A clearer picture" title="Reports" description="Useful snapshots calculated from your sample invoices."><Action onClick={exportReport}><Icon name="download"/> Download CSV</Action></Heading><DemoBanner/><Stats/><div className="preferences-grid"><section className="panel preference-panel"><h2>Invoices by status</h2><p>Totals in your current example workspace.</p><div className="report-bars">{[["Paid", totalPaid], ["Pending", pending], ["Overdue", overdue]].map(([name, amount]) => <div className="report-row" key={String(name)}><span>{name}</span><div className="bar-track"><span style={{ width: `${Math.max((Number(amount) / paidAmount) * 100, amount ? 4 : 0)}%` }}/></div><strong>{money(Number(amount))}</strong></div>)}</div><p style={{ marginTop: 14 }}>These figures reflect the browser&apos;s current sample data, not reconciled bank or payment-processor records.</p></section><section className="panel preference-panel"><h2>Recent sample invoices</h2><p>Latest examples in the current workspace.</p><div className="activity-list">{invoices.slice(0, 4).map((invoice) => <div className="activity-row" key={invoice.id}><span className="activity-icon"><Icon name="file"/></span><div style={{ flex: 1 }}><strong>{invoice.client}</strong><p>{invoice.id} · {niceDate(invoice.date)}</p></div><strong style={{ fontSize: 9 }}>{money(invoice.amount)}</strong></div>)}</div></section><section className="panel preference-panel"><h2>Revenue timeline</h2><p>Live totals are sourced from your sample, not a connected database.</p><div className="report-bars">{months.map((month, index) => <div className="report-row" key={month}><span>{month}</span><div className="bar-track"><span style={{ width: `${20 + index * 13}%` }}/></div><strong>{index === 5 ? "Current" : "Example"}</strong></div>)}</div></section><section className="panel preference-panel"><h2>Download or work offline</h2><p>Export the current sample invoice list as a CSV file for a quick review.</p><Action onClick={exportReport}><Icon name="download"/> Export sample invoices</Action></section></div></>;
  }

  function SettingsView() {
    return <><Heading eyebrow="Make it yours" title="Settings" description="Your business identity, invoice defaults, and payment link preferences."><Action primary onClick={() => notify("These profile fields are a preview; settings are not saved to a database yet.")}>Save preview</Action></Heading><DemoBanner/><div className="preferences-grid"><section className="panel preference-panel"><h2>Business profile</h2><p>This is sample information. Replace it with your business details when persistent profiles are set up.</p><div className="form-grid"><div className="field"><label htmlFor="business-name">Business name</label><input id="business-name" defaultValue="Studio Katha"/></div><div className="field"><label htmlFor="business-email">Business email</label><input id="business-email" type="email" defaultValue="hello@example.com"/></div><div className="field"><label htmlFor="phone">Phone number</label><input id="phone" defaultValue="+91 98765 43210"/></div><div className="field"><label htmlFor="gst">GSTIN (optional)</label><input id="gst" placeholder="Enter GSTIN"/></div><div className="field span-2"><label htmlFor="address">Business address</label><input id="address" placeholder="Your business address"/></div></div></section><section className="panel preference-panel"><h2>Invoice defaults</h2><p>Change these example starting values for invoice creation.</p><div className="form-grid"><div className="field"><label htmlFor="due-days">Payment terms</label><select id="due-days" defaultValue="7"><option value="7">Due in 7 days</option><option value="15">Due in 15 days</option><option value="30">Due in 30 days</option></select></div><div className="field"><label htmlFor="default-tax">Default GST</label><select id="default-tax" defaultValue="18"><option value="0">Non-GST · 0%</option><option value="5">GST · 5%</option><option value="12">GST · 12%</option><option value="18">GST · 18%</option></select></div><div className="field"><label htmlFor="prefix">Invoice prefix</label><input id="prefix" defaultValue="INV"/></div><div className="field"><label htmlFor="upi-id">UPI ID (optional)</label><input id="upi-id" placeholder="yourname@upi"/></div></div></section><section className="panel preference-panel"><h2>Payments &amp; plans</h2><p>Razorpay keys may be configured, but subscription and live payment processing still need server-side integration. No payment will be taken from this preview.</p><div className="success-note">Free · up to 5 invoices/month<br/>Pro pricing shown on the homepage is preview copy.</div></section><section className="panel preference-panel"><h2>Authentication</h2><p>Sign-in screens and BetterAuth routes are in place. Account-dependent dashboard ownership needs a database-backed invoice schema and session verification.</p><Link className="button small" href="/login">Open sign-in <Icon name="external"/></Link></section></div></>;
  }

  function submitInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const client = String(form.get("client") || "").trim();
    if (!client) return;
    const date = String(form.get("date")); const due = String(form.get("due"));
    const nextNumber = 49 + invoices.length - initialInvoices.length;
    const next: Invoice = { id: `INV-${new Date(`${date}T00:00:00`).getFullYear()}-${String(nextNumber).padStart(3, "0")}`, client, email: String(form.get("email") || ""), description: String(form.get("description") || "Services"), date, due, amount: Number(form.get("amount")), tax: Number(form.get("tax")), status: "Pending" };
    if (!Number.isFinite(next.amount) || next.amount <= 0) return;
    persistInvoices([next, ...invoices]); setModal(null); setPage("invoices"); window.scrollTo({ top: 0, behavior: "smooth" }); notify("Invoice created and saved in this browser’s demo workspace.");
  }

  function submitClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); const name = String(form.get("name") || "").trim(); const email = String(form.get("email") || "").trim(); if (!name || !email) return;
    if (clients.some((client) => client.email.toLowerCase() === email.toLowerCase())) { notify("A client with that email is already in this demo workspace."); return; }
    const client = { name, email, company: String(form.get("company") || name), billed: 0, invoices: 0 }; const next = [client, ...clients]; setClients(next); try { window.localStorage.setItem(clientStoreKey, JSON.stringify(next)); } catch { /* Private browsing may disable storage. */ } setModal(null); setPage("clients"); window.scrollTo({ top: 0, behavior: "smooth" }); notify("Client added to this browser’s demo workspace.");
  }

  const currentView = { overview: <DashboardView/>, invoices: <InvoicesView/>, clients: <ClientsView/>, reminders: <RemindersView/>, reports: <ReportsView/>, settings: <SettingsView/> }[page];

  return <div className="dash-shell"><div className={`sidebar-overlay ${sidebarOpen ? "show" : ""}`} onClick={() => setSidebarOpen(false)}/><aside className={`sidebar ${sidebarOpen ? "open" : ""}`}><Link className="brand sidebar-brand" href="/"><img src="/logo-mark.png" alt=""/><span>billora<span>.</span></span></Link><div className="workspace-chip"><span className="workspace-monogram">S</span><span><strong>Studio Katha</strong><small>Demo workspace</small></span></div><div className="nav-label">Workspace</div><nav aria-label="Dashboard navigation">{([ ["overview", "grid", "Overview"], ["invoices", "file", "Invoices"], ["clients", "users", "Clients"], ["reminders", "bell", "Reminders"], ["reports", "chart", "Reports"], ["settings", "settings", "Settings"] ] as const).map(([key, icon, title]) => <button key={key} className={`nav-link ${page === key ? "active" : ""}`} onClick={() => nav(key)} aria-current={page === key ? "page" : undefined}><Icon name={icon}/>{title}{key === "invoices" && <span className="nav-badge">{invoices.length}</span>}{key === "reminders" && overdue > 0 && <span className="nav-badge">{invoices.filter((item) => item.status === "Overdue").length}</span>}</button>)}</nav><div className="sidebar-bottom"><div className="quota-card"><div className="quota-top"><span>Free plan</span><span>{Math.min(invoices.length, 5)} / 5</span></div><p>Example invoice count. Plans are not connected to billing yet.</p><div className="quota-track"><span style={{ width: `${Math.min(invoices.length / 5 * 100, 100)}%` }}/></div></div><div className="profile-chip"><span className="profile-avatar">AK</span><span><strong>Demo account</strong><small>Sample workspace</small></span></div></div></aside><main className="dash-main"><header className="dash-topbar"><button className="mobile-menu" aria-label="Open dashboard navigation" onClick={() => setSidebarOpen(true)}><Icon name="menu"/></button><div className="breadcrumbs">Workspace <span style={{ margin: "0 7px", color: "#cbd2cc" }}>/</span> <strong>{pageNames[page]}</strong></div><span className="top-spacer"/><label className="search-field"><Icon name="search"/><input aria-label="Search dashboard" placeholder="Search invoices or clients" value={query} onChange={(event) => setQuery(event.target.value)}/></label><button className="button small" aria-label="Reminders" onClick={() => nav("reminders")}><Icon name="bell"/></button></header><div className="content">{currentView}</div></main>{toast && <div className="toast" role="status">{toast}</div>}{modal && <div className="modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-head"><h2 id="modal-title">{modal === "invoice" ? "Create an invoice" : "Add a client"}</h2><button className="close-button" onClick={() => setModal(null)} aria-label="Close">×</button></div>{modal === "invoice" ? <form onSubmit={submitInvoice}><div className="modal-body"><div className="demo-note" style={{ marginBottom: 14 }}>This creates a printable sample invoice saved to this browser only.</div><div className="form-grid"><div className="field"><label htmlFor="invoice-client">Client name</label><input id="invoice-client" name="client" required placeholder="e.g. Aditi Sharma"/></div><div className="field"><label htmlFor="invoice-email">Client email</label><input id="invoice-email" name="email" type="email" placeholder="client@example.com"/></div><div className="field"><label htmlFor="invoice-date">Invoice date</label><input id="invoice-date" name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required/></div><div className="field"><label htmlFor="invoice-due">Due date</label><input id="invoice-due" name="due" type="date" defaultValue={new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)} required/></div><div className="field"><label htmlFor="invoice-amount">Subtotal (₹)</label><input id="invoice-amount" name="amount" type="number" min="1" required placeholder="25000"/></div><div className="field"><label htmlFor="invoice-tax">GST rate</label><select id="invoice-tax" name="tax" defaultValue="18"><option value="0">Non-GST · 0%</option><option value="5">GST · 5%</option><option value="12">GST · 12%</option><option value="18">GST · 18%</option></select></div><div className="field span-2"><label htmlFor="invoice-description">Service or item</label><input id="invoice-description" name="description" required placeholder="e.g. Website design"/></div></div></div><div className="modal-foot"><button className="button small" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button primary small" type="submit"><Icon name="plus"/> Create invoice</button></div></form> : <form onSubmit={submitClient}><div className="modal-body"><div className="demo-note" style={{ marginBottom: 14 }}>Client details are saved to this browser only, along with your demo invoices.</div><div className="form-grid"><div className="field"><label htmlFor="client-name">Client name</label><input id="client-name" name="name" required placeholder="e.g. Aditi Sharma"/></div><div className="field"><label htmlFor="client-company">Company</label><input id="client-company" name="company" placeholder="Business name"/></div><div className="field span-2"><label htmlFor="client-email">Email</label><input id="client-email" name="email" type="email" required placeholder="hello@example.com"/></div></div></div><div className="modal-foot"><button className="button small" type="button" onClick={() => setModal(null)}>Cancel</button><button className="button primary small" type="submit"><Icon name="plus"/> Add client</button></div></form>}</section></div>}</div>;
}
