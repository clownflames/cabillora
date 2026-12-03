"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createAuthClient } from "better-auth/react";
import {
  initials,
  invoiceStatuses,
  invoiceTotal,
  money,
  niceDate,
  type BusinessSettings,
  type Client,
  type Invoice,
  type InvoiceStatus,
  type Workspace,
} from "@/lib/invoice";

type Page = "overview" | "invoices" | "clients" | "reminders" | "reports" | "settings";
type IconName =
  | "grid"
  | "file"
  | "users"
  | "bell"
  | "chart"
  | "settings"
  | "plus"
  | "search"
  | "download"
  | "send"
  | "clock"
  | "arrow"
  | "menu"
  | "external"
  | "copy"
  | "check";

const authClient = createAuthClient();

const pageNames: Record<Page, string> = {
  overview: "Overview",
  invoices: "Invoices",
  clients: "Clients",
  reminders: "Reminders",
  reports: "Reports",
  settings: "Settings",
};

function Icon({ name }: { name: IconName }) {
  const shared = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  const paths: Record<IconName, ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="8" height="8" rx="2" />
        <rect x="13" y="3" width="8" height="5" rx="2" />
        <rect x="13" y="10" width="8" height="11" rx="2" />
        <rect x="3" y="13" width="8" height="8" rx="2" />
      </>
    ),
    file: (
      <>
        <path d="M7 3h8l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M14 3v6h6M9 14h7M9 18h7" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h18M8 15l4-5 4 3 5-7" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19 13.5 1.4 1.1-1.5 2.6-1.7-.6-1.4.8-.3 1.8h-3l-.3-1.8-1.5-.8-1.7.6-1.5-2.6 1.5-1.1v-1.7l-1.5-1.1 1.5-2.6 1.7.6 1.5-.8.3-1.8h3l.3 1.8 1.4.8 1.7-.6 1.5 2.6-1.4 1.1z" transform="translate(-1 -1)" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    download: (
      <>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
      </>
    ),
    send: (
      <>
        <path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    arrow: (
      <>
        <path d="M7 17 17 7M7 7h10v10" />
      </>
    ),
    menu: (
      <>
        <path d="M4 7h16M4 12h16M4 17h16" />
      </>
    ),
    external: (
      <>
        <path d="M14 3h7v7M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      </>
    ),
    copy: (
      <>
        <rect x="8" y="8" width="13" height="13" rx="2" />
        <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
      </>
    ),
    check: (
      <>
        <path d="m5 12 4 4L19 6" />
      </>
    ),
  };
  return <svg {...shared}>{paths[name]}</svg>;
}

function Avatar({ name }: { name: string }) {
  return <span className="client-dot">{initials(name)}</span>;
}

function VideoPlaceholder() {
  return (
    <section className="video-placeholder video-dash" aria-label="Dashboard YouTube video placeholder">
      <div>
        <span className="play-circle" aria-hidden="true">
          ▶
        </span>
        <strong>Your dashboard walkthrough goes here</strong>
        <p>
          Your YouTube tutorial can go right here.
          <br />
          Add the video embed when it&apos;s ready.
        </p>
      </div>
    </section>
  );
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      body && typeof body === "object" && "error" in body && typeof body.error === "string"
        ? body.error
        : "Request failed (" + response.status + ").";
    throw new Error(message);
  }
  return body as T;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

type Props = {
  user: { name: string; email: string };
  initialInvoices: Invoice[];
  initialClients: Client[];
  initialSettings: BusinessSettings;
};

export default function DashboardWorkspace({
  user,
  initialInvoices,
  initialClients,
  initialSettings,
}: Props) {
  const [page, setPage] = useState<Page>("overview");
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [clients, setClients] = useState<Client[]>(initialClients);
  const [settings, setSettings] = useState<BusinessSettings>(initialSettings);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [modal, setModal] = useState<"invoice" | "client" | "upgrade" | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<string | null>(null);
  const [editingClient, setEditingClient] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [plan, setPlan] = useState<"Free" | "Pro">("Free");
  const router = useRouter();

  useEffect(() => {
    document.title = pageNames[page] + " · Billora";
  }, [page]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  }, []);

  const reload = useCallback(async () => {
    const data = await request<Workspace>("/api/workspace");
    setInvoices(data.invoices);
    setClients(data.clients);
    setSettings(data.settings);
  }, []);

  const deleteInvoice = async (invoice: Invoice) => {
    if (!window.confirm("Delete " + invoice.number + "? This permanently removes it from your account.")) return;
    const previous = invoices;
    setInvoices(invoices.filter((item) => item.id !== invoice.id));
    try {
      await request("/api/invoices/" + encodeURIComponent(invoice.id), { method: "DELETE" });
      await reload();
      notify(invoice.number + " deleted.");
    } catch (error) {
      setInvoices(previous);
      notify(errorMessage(error));
    }
  };

  const changeInvoiceStatus = async (id: string, status: InvoiceStatus) => {
    const previous = invoices;
    setInvoices(invoices.map((invoice) => (invoice.id === id ? { ...invoice, status } : invoice)));
    try {
      await request("/api/invoices/" + encodeURIComponent(id), {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await reload();
      notify("Invoice marked " + status.toLowerCase() + ".");
    } catch (error) {
      setInvoices(previous);
      notify(errorMessage(error));
    }
  };

  const nav = (next: Page) => {
    setPage(next);
    setQuery("");
    setFilter("All");
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const searchDashboard = (value: string) => {
    setQuery(value);
    if (value && page !== "invoices" && page !== "clients") setPage("invoices");
  };

  const visibleInvoices = useMemo(
    () =>
      invoices.filter(
        (invoice) =>
          (filter === "All" || invoice.status === filter) &&
          (invoice.number + " " + invoice.client + " " + invoice.email + " " + invoice.description + " " + invoice.status)
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [invoices, filter, query],
  );

  const visibleClients = useMemo(
    () =>
      clients.filter((client) =>
        (client.name + " " + client.company + " " + client.email + " " + client.phone).toLowerCase().includes(query.toLowerCase()),
      ),
    [clients, query],
  );

  const sum = (status: InvoiceStatus) =>
    invoices
      .filter((invoice) => invoice.status === status)
      .reduce((total, invoice) => total + invoiceTotal(invoice), 0);
  const totalPaid = sum("Paid");
  const pending = sum("Pending");
  const overdue = sum("Overdue");
  const totalBilled = invoices
    .filter((invoice) => invoice.status !== "Draft")
    .reduce((total, invoice) => total + invoiceTotal(invoice), 0);

  const exportReport = () => {
    const rows = [
      ["Invoice", "Client", "Description", "Issue date", "Due date", "Subtotal INR", "GST percent", "Total INR", "Status"],
      ...invoices.map((invoice) => [
        invoice.number,
        invoice.client,
        invoice.description,
        invoice.date,
        invoice.due,
        String(invoice.amount),
        String(invoice.tax),
        String(invoiceTotal(invoice)),
        invoice.status,
      ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((cell) => {
            const safe = /^[=+@\-\t\r]/.test(cell) ? "'" : "";
            return '"' + safe + cell.replaceAll('"', '""') + '"';
          })
          .join(","),
      )
      .join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "billora-invoices.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const sendReminder = (invoice: Invoice) => {
    const share = window.location.origin + "/invoice/" + encodeURIComponent(invoice.token);
    const text =
      "A friendly reminder about invoice " +
      invoice.number +
      " for " +
      money(invoiceTotal(invoice)) +
      ". View your invoice: " +
      share;
    const whatsapp = "https://wa.me/?text=" + encodeURIComponent(text);
    window.open(whatsapp, "_blank", "noopener,noreferrer");
    notify("WhatsApp opened with a ready-to-send reminder. Messages are never sent automatically.");
  };

  const copyInvoiceLink = async (invoice: Invoice) => {
    const url = window.location.origin + "/invoice/" + encodeURIComponent(invoice.token);
    try {
      await navigator.clipboard.writeText(url);
      notify("Invoice link copied.");
    } catch {
      notify("Open the invoice page to copy its link.");
    }
  };

  const signOut = async () => {
    try {
      await authClient.signOut();
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  const invoiceRows = (list: Invoice[], limit?: number) => {
    const rows = limit ? list.slice(0, limit) : list;
    if (!rows.length) {
      return (
        <tr>
          <td colSpan={7} className="empty-state">
            Nothing here yet. Create an invoice and it will show up here.
          </td>
        </tr>
      );
    }
    return rows.map((invoice) => (
      <tr key={invoice.id}>
        <td>
          <Link className="invoice-id" href={"/invoice/" + encodeURIComponent(invoice.token)}>
            {invoice.number}
          </Link>
        </td>
        <td>
          <div className="client-cell">
            <Avatar name={invoice.client} />
            {invoice.client}
          </div>
        </td>
        <td>{niceDate(invoice.date)}</td>
        <td>{money(invoiceTotal(invoice))}</td>
        <td>
          <select
            className="filter-control status-select"
            aria-label={"Change " + invoice.number + " status"}
            value={invoice.status}
            onChange={(event) => void changeInvoiceStatus(invoice.id, event.target.value as InvoiceStatus)}
          >
            {invoiceStatuses.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </td>
        <td>{niceDate(invoice.due)}</td>
        <td>
          <div className="row-actions">
            <button
              className="text-link"
              onClick={() => {
                setEditingInvoice(invoice.id);
                setModal("invoice");
              }}
            >
              Edit
            </button>
            <button className="text-link" onClick={() => void copyInvoiceLink(invoice)}>
              Copy link
            </button>
            <button className="text-link danger-link" onClick={() => void deleteInvoice(invoice)}>
              Delete
            </button>
          </div>
        </td>
      </tr>
    ));
  };

  const TablePanel = ({
    list,
    title,
    allLink = false,
    limit,
  }: {
    list: Invoice[];
    title: string;
    allLink?: boolean;
    limit?: number;
  }) => (
    <section className="panel table-panel">
      <div className="table-toolbar">
        <strong>{title}</strong>
        {allLink && (
          <button className="text-link" onClick={() => nav("invoices")}>
            All invoices →
          </button>
        )}
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>INVOICE</th>
              <th>CLIENT</th>
              <th>ISSUED</th>
              <th>AMOUNT</th>
              <th>STATUS</th>
              <th>DUE DATE</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>{invoiceRows(list, limit)}</tbody>
        </table>
      </div>
    </section>
  );

  const Heading = ({
    eyebrow,
    title,
    description,
    children,
  }: {
    eyebrow: string;
    title: string;
    description: string;
    children?: ReactNode;
  }) => (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );

  const Action = ({
    children,
    onClick,
    primary = false,
  }: {
    children: ReactNode;
    onClick?: () => void;
    primary?: boolean;
  }) => (
    <button type="button" className={"button small " + (primary ? "primary" : "")} onClick={onClick}>
      {children}
    </button>
  );

  const WorkspaceBanner = () => (
    <div className="demo-note demo-banner">
      <strong>Connected workspace</strong>
      <span>Signed in as {user.email}. Invoices, clients and settings are saved to your account.</span>
    </div>
  );

  const Stats = () => (
    <div className="stats-grid">
      <article className="stat-card card">
        <div className="stat-label">
          Total collected
          <span className="stat-symbol">
            <Icon name="arrow" />
          </span>
        </div>
        <div className="stat-value">{money(totalPaid)}</div>
        <div className="stat-caption">
          <span className="trend-up">{invoices.filter((item) => item.status === "Paid").length} paid invoices</span> · all time
        </div>
      </article>
      <article className="stat-card card">
        <div className="stat-label">
          Pending payments
          <span className="stat-symbol amber">
            <Icon name="clock" />
          </span>
        </div>
        <div className="stat-value">{money(pending)}</div>
        <div className="stat-caption">
          {invoices.filter((item) => item.status === "Pending").length} invoices awaiting payment
        </div>
      </article>
      <article className="stat-card card">
        <div className="stat-label">
          Overdue
          <span className="stat-symbol rose">
            <Icon name="bell" />
          </span>
        </div>
        <div className="stat-value">{money(overdue)}</div>
        <div className="stat-caption">
          <span className="trend-down">{invoices.filter((item) => item.status === "Overdue").length} invoices</span> · follow up when you&apos;re ready
        </div>
      </article>
      <article className="stat-card card">
        <div className="stat-label">
          Total invoiced
          <span className="stat-symbol blue">
            <Icon name="file" />
          </span>
        </div>
        <div className="stat-value">{money(totalBilled)}</div>
        <div className="stat-caption">{invoices.filter((item) => item.status !== "Draft").length} invoices issued</div>
      </article>
    </div>
  );

  const openInvoiceModal = (id: string | null) => {
    setEditingInvoice(id);
    setModal("invoice");
  };

  const openClientModal = (id: string | null) => {
    setEditingClient(id);
    setModal("client");
  };

  function DashboardView() {
    const cashTotal = totalPaid + pending + overdue;
    const barWidth = (value: number) => (cashTotal ? (value / cashTotal) * 100 : 0) + "%";
    return (
      <>
        <Heading
          eyebrow="Your business, at a glance"
          title="Good morning 👋"
          description="Here's what's happening with your invoices today."
        >
          <Action onClick={exportReport}>
            <Icon name="download" /> Export
          </Action>
          <Action primary onClick={() => openInvoiceModal(null)}>
            <Icon name="plus" /> New invoice
          </Action>
        </Heading>
        <Stats />
        <div className="quick-row">
          <button className="quick-card" onClick={() => openInvoiceModal(null)}>
            <span className="stat-symbol">
              <Icon name="plus" />
            </span>
            <span>
              <strong>Create an invoice</strong>
              <small>Build a client-ready invoice</small>
            </span>
          </button>
          <button className="quick-card" onClick={() => openClientModal(null)}>
            <span className="stat-symbol">
              <Icon name="users" />
            </span>
            <span>
              <strong>Add a client</strong>
              <small>Keep your contacts together</small>
            </span>
          </button>
          <button className="quick-card" onClick={() => nav("reminders")}>
            <span className="stat-symbol amber">
              <Icon name="send" />
            </span>
            <span>
              <strong>Review reminders</strong>
              <small>{invoices.filter((item) => item.status === "Overdue").length} overdue invoices to check</small>
            </span>
          </button>
        </div>
        <div className="two-col">
          <section className="panel panel-pad">
            <div className="panel-heading">
              <div>
                <strong>Payments overview</strong>
                <p>Totals by invoice status</p>
              </div>
              <span className="pill Paid">Live</span>
            </div>
            <div className="collection-amount">
              {money(totalBilled)}
              <span className="muted" style={{ marginLeft: 7, fontSize: 9, fontWeight: 450 }}>
                incl. GST
              </span>
            </div>
            <div className="collection-track">
              <span style={{ width: barWidth(totalPaid) }} />
              <span style={{ width: barWidth(pending) }} />
              <span style={{ width: barWidth(overdue) }} />
            </div>
            <div className="collection-list">
              <div className="collection-row">
                <span>Paid</span>
                <strong>
                  {money(totalPaid)} · {invoices.filter((item) => item.status === "Paid").length}
                </strong>
              </div>
              <div className="collection-row">
                <span>Pending</span>
                <strong>
                  {money(pending)} · {invoices.filter((item) => item.status === "Pending").length}
                </strong>
              </div>
              <div className="collection-row">
                <span>Overdue</span>
                <strong>
                  {money(overdue)} · {invoices.filter((item) => item.status === "Overdue").length}
                </strong>
              </div>
            </div>
          </section>
          <section className="panel panel-pad">
            <div className="panel-heading">
              <div>
                <strong>Invoice tips</strong>
                <p>A few easy ways to stay on top</p>
              </div>
              <Icon name="clock" />
            </div>
            <div className="activity-list">
              <div className="activity-row">
                <span className="activity-icon">
                  <Icon name="file" />
                </span>
                <div>
                  <strong>Make the next step obvious</strong>
                  <p>Share the invoice page with your client.</p>
                </div>
              </div>
              <div className="activity-row">
                <span className="activity-icon">
                  <Icon name="bell" />
                </span>
                <div>
                  <strong>Follow up when you&apos;re ready</strong>
                  <p>Open a prepared message; you choose when to send.</p>
                </div>
              </div>
            </div>
          </section>
        </div>
        <TablePanel list={invoices} limit={5} allLink title="Recent invoices" />
        <VideoPlaceholder />
      </>
    );
  }

  function InvoicesView() {
    return (
      <>
        <Heading
          eyebrow="Everything in one place"
          title="Invoices"
          description="Create, share and keep an eye on what's been paid."
        >
          <Action onClick={exportReport}>
            <Icon name="download" /> Export CSV
          </Action>
          <Action primary onClick={() => openInvoiceModal(null)}>
            <Icon name="plus" /> New invoice
          </Action>
        </Heading>
        <WorkspaceBanner />
        <Stats />
        <div className="search-toolbar">
          <input
            className="input search-input"
            aria-label="Search invoices"
            placeholder="Search invoices or clients…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            className="filter-control"
            aria-label="Filter invoice status"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            {["All", ...invoiceStatuses].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <span className="right-push" />
          <span className="muted" style={{ fontSize: 10 }}>
            {visibleInvoices.length} invoices
          </span>
        </div>
        <TablePanel list={visibleInvoices} title="All invoices" />
        <div className="success-note" style={{ marginTop: 12 }}>
          Invoices are saved to your account. Payment confirmation is not connected to a payment provider yet.
        </div>
      </>
    );
  }

  function ClientsView() {
    const removeClient = async (client: Client) => {
      if (!window.confirm("Delete " + client.name + " from your clients? Existing invoices will be kept.")) return;
      try {
        await request("/api/clients/" + encodeURIComponent(client.id), { method: "DELETE" });
        await reload();
        notify(client.name + " removed. Existing invoices are unchanged.");
      } catch (error) {
        notify(errorMessage(error));
      }
    };
    return (
      <>
        <Heading
          eyebrow="People you work with"
          title="Clients"
          description="Keep useful client details and billing history close by."
        >
          <Action primary onClick={() => openClientModal(null)}>
            <Icon name="plus" /> Add client
          </Action>
        </Heading>
        <WorkspaceBanner />
        <div className="search-toolbar">
          <input
            className="input search-input"
            aria-label="Search clients"
            placeholder="Search clients…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <span className="right-push" />
          <span className="muted" style={{ fontSize: 10 }}>
            {visibleClients.length} clients
          </span>
        </div>
        <div className="clients-grid">
          {visibleClients.map((client) => (
            <article className="client-card card" key={client.id}>
              <div className="client-top">
                <span className="client-square">{initials(client.name)}</span>
                <div>
                  <strong>{client.name}</strong>
                  <small>{client.company}</small>
              {client.phone && <small>{client.phone}</small>}
                </div>
                <div className="row-actions" style={{ marginLeft: "auto" }}>
                  <button className="text-link" onClick={() => openClientModal(client.id)}>
                    Edit
                  </button>
                  <button className="text-link danger-link" onClick={() => void removeClient(client)}>
                    Delete
                  </button>
                </div>
              </div>
              <div className="client-stats">
                <span>
                  Total billed
                  <strong>{money(client.billed)}</strong>
                </span>
                <span>
                  Invoices
                  <strong>{client.invoices}</strong>
                </span>
              </div>
              <a
                className="text-link"
                href={client.email ? "mailto:" + encodeURIComponent(client.email) : "tel:" + client.phone}
                style={{ display: "inline-flex", alignItems: "center", gap: 5, marginTop: 11 }}
              >
                Contact <Icon name="arrow" />
              </a>
            </article>
          ))}
          {visibleClients.length === 0 && <div className="empty-state">No matching clients found.</div>}
        </div>
      </>
    );
  }

  function RemindersView() {
    const needsFollowup = invoices.filter((item) => item.status === "Overdue" || item.status === "Pending");
    const toggleReminders = async () => {
      const next = !settings.remindersEnabled;
      const previous = settings;
      setSettings({ ...settings, remindersEnabled: next });
      try {
        await request("/api/settings", {
          method: "PUT",
          body: JSON.stringify({ ...settings, remindersEnabled: next }),
        });
        notify("Reminder preferences saved.");
      } catch (error) {
        setSettings(previous);
        notify(errorMessage(error));
      }
    };
    return (
      <>
        <Heading
          eyebrow="An easy, friendly follow-up"
          title="Payment reminders"
          description="Choose who to contact and start a message when it suits you."
        >
          <Action
            primary
            onClick={() => {
              if (!needsFollowup.length) return notify("There are no unpaid invoices to remind.");
              notify("Choose a client below to open a WhatsApp reminder draft.");
              document.getElementById("follow-up-list")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <Icon name="send" /> Review reminders
          </Action>
        </Heading>
        <WorkspaceBanner />
        <div className="reminder-cards">
          <article className="reminder-card card">
            <div className="stat-label">
              Overdue
              <span className="stat-symbol rose">
                <Icon name="clock" />
              </span>
            </div>
            <div className="stat-value">{invoices.filter((item) => item.status === "Overdue").length}</div>
            <p>{money(overdue)} in overdue invoices</p>
          </article>
          <article className="reminder-card card">
            <div className="stat-label">
              Pending
              <span className="stat-symbol amber">
                <Icon name="clock" />
              </span>
            </div>
            <div className="stat-value">{invoices.filter((item) => item.status === "Pending").length}</div>
            <p>{money(pending)} waiting on payment</p>
          </article>
          <article className="reminder-card card">
            <div className="stat-label">
              Automatic reminders
              <span className="stat-symbol blue">
                <Icon name="bell" />
              </span>
            </div>
            <div className="stat-value" style={{ fontSize: 16 }}>
              {settings.remindersEnabled ? "Preview" : "Off"}
            </div>
            <p>Sending needs an email or messaging provider.</p>
          </article>
        </div>
        <section className="panel panel-pad" style={{ marginBottom: 12 }}>
          <div className="panel-heading">
            <div>
              <strong>Reminder preferences</strong>
              <p>Suggestions only. Messages do not send automatically.</p>
            </div>
            <button
              className={"toggle " + (settings.remindersEnabled ? "on" : "")}
              aria-label="Toggle reminder preview"
              aria-pressed={settings.remindersEnabled}
              onClick={() => void toggleReminders()}
            />
          </div>
          <div className="setting-row">
            <div>
              <strong>Suggested first follow-up</strong>
              <p>A friendly message a few days after the due date.</p>
            </div>
            <span className="muted" style={{ fontSize: 9 }}>Preview</span>
          </div>
          <div className="setting-row">
            <div>
              <strong>Suggested second follow-up</strong>
              <p>Keep it personal and confirm your preferred payment details.</p>
            </div>
            <span className="muted" style={{ fontSize: 9 }}>Preview</span>
          </div>
        </section>
        <div id="follow-up-list">
          <TablePanel list={needsFollowup} title="Invoices to review" />
        </div>
        <section className="panel panel-pad" style={{ marginTop: 12 }}>
          <div className="panel-heading">
            <div>
              <strong>Start a WhatsApp reminder</strong>
              <p>Opening WhatsApp will fill in a draft. Review it and press Send there yourself.</p>
            </div>
          </div>
          <div className="activity-list">
            {needsFollowup.map((invoice) => (
              <div className="activity-row" key={invoice.id}>
                <span className="activity-icon">
                  <Icon name="bell" />
                </span>
                <div style={{ flex: 1 }}>
                  <strong>
                    {invoice.client} · {money(invoiceTotal(invoice))}
                  </strong>
                  <p>
                    {invoice.number} · due {niceDate(invoice.due)}
                  </p>
                </div>
                <button className="button small" onClick={() => sendReminder(invoice)}>
                  <Icon name="send" /> Open WhatsApp
                </button>
              </div>
            ))}
          </div>
        </section>
      </>
    );
  }

  function ReportsView() {
    const today = new Date().toISOString().slice(0, 10);
    const latestInvoiceDate = invoices.reduce((latest, invoice) => (invoice.date > latest ? invoice.date : latest), today);
    const latestMonth = new Date(latestInvoiceDate.slice(0, 7) + "-01T00:00:00");
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(latestMonth);
      date.setMonth(date.getMonth() - (5 - index));
      return {
        key: date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0"),
        label: new Intl.DateTimeFormat("en", { month: "short" }).format(date),
      };
    });
    const monthlyPaid = months.map(({ key }) =>
      invoices
        .filter((invoice) => invoice.status === "Paid" && invoice.date.startsWith(key))
        .reduce((sumValue, invoice) => sumValue + invoiceTotal(invoice), 0),
    );
    const maxMonthlyPaid = Math.max(...monthlyPaid, 1);
    const maxStatusAmount = Math.max(totalPaid, pending, overdue, 1);
    return (
      <>
        <Heading eyebrow="A clearer picture" title="Reports" description="Useful snapshots calculated from your saved invoices.">
          <Action onClick={exportReport}>
            <Icon name="download" /> Download CSV
          </Action>
        </Heading>
        <WorkspaceBanner />
        <Stats />
        <div className="preferences-grid">
          <section className="panel preference-panel">
            <h2>Invoices by status</h2>
            <p>Totals in your current workspace.</p>
            <div className="report-bars">
              {[
                ["Paid", totalPaid],
                ["Pending", pending],
                ["Overdue", overdue],
              ].map(([name, amount]) => (
                <div className="report-row" key={String(name)}>
                  <span>{name}</span>
                  <div className="bar-track">
                    <span
                      style={{
                        width:
                          (Number(amount) ? Math.max((Number(amount) / maxStatusAmount) * 100, 4) : 0) + "%",
                      }}
                    />
                  </div>
                  <strong>{money(Number(amount))}</strong>
                </div>
              ))}
            </div>
            <p style={{ marginTop: 14 }}>
              These figures reflect your saved invoices, not reconciled bank or payment-processor records.
            </p>
          </section>
          <section className="panel preference-panel">
            <h2>Recent invoices</h2>
            <p>Latest invoices in your workspace.</p>
            <div className="activity-list">
              {invoices.slice(0, 4).map((invoice) => (
                <div className="activity-row" key={invoice.id}>
                  <span className="activity-icon">
                    <Icon name="file" />
                  </span>
                  <div style={{ flex: 1 }}>
                    <strong>{invoice.client}</strong>
                    <p>
                      {invoice.number} · {niceDate(invoice.date)}
                    </p>
                  </div>
                  <strong style={{ fontSize: 9 }}>{money(invoiceTotal(invoice))}</strong>
                </div>
              ))}
            </div>
          </section>
          <section className="panel preference-panel">
            <h2>Revenue timeline</h2>
            <p>Paid totals over the last six months.</p>
            <div className="report-bars">
              {months.map((month, index) => (
                <div className="report-row" key={month.key}>
                  <span>{month.label}</span>
                  <div className="bar-track">
                    <span
                      style={{
                        width:
                          (monthlyPaid[index] ? Math.max((monthlyPaid[index] / maxMonthlyPaid) * 100, 4) : 0) + "%",
                      }}
                    />
                  </div>
                  <strong>{money(monthlyPaid[index])}</strong>
                </div>
              ))}
            </div>
          </section>
          <section className="panel preference-panel">
            <h2>Download or work offline</h2>
            <p>Export your invoice list as a CSV file for a quick review.</p>
            <Action onClick={exportReport}>
              <Icon name="download" /> Export invoices
            </Action>
          </section>
        </div>
      </>
    );
  }

  function SettingsView() {
    const updateSetting = <K extends keyof BusinessSettings>(key: K, value: BusinessSettings[K]) =>
      setSettings((current) => ({ ...current, [key]: value }));
    const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSaving(true);
      try {
        const data = await request<{ settings: BusinessSettings }>("/api/settings", {
          method: "PUT",
          body: JSON.stringify(settings),
        });
        setSettings(data.settings);
        notify("Business profile and invoice defaults saved.");
      } catch (error) {
        notify(errorMessage(error));
      } finally {
        setSaving(false);
      }
    };
    return (
      <form onSubmit={(event) => void saveSettings(event)}>
        <Heading
          eyebrow="Make it yours"
          title="Settings"
          description="Your business identity, invoice defaults, and payment link preferences."
        >
          <button className="button primary small" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </button>
        </Heading>
        <WorkspaceBanner />
        <div className="preferences-grid">
          <section className="panel preference-panel">
            <h2>Business profile</h2>
            <p>Saved to your account and printed on your invoices.</p>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="business-name">Business name</label>
                <input
                  id="business-name"
                  value={settings.name}
                  onChange={(event) => updateSetting("name", event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="business-email">Business email</label>
                <input
                  id="business-email"
                  type="email"
                  value={settings.email}
                  onChange={(event) => updateSetting("email", event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="phone">Phone number</label>
                <input id="phone" value={settings.phone} onChange={(event) => updateSetting("phone", event.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="gst">GSTIN (optional)</label>
                <input
                  id="gst"
                  value={settings.gstin}
                  onChange={(event) => updateSetting("gstin", event.target.value)}
                  placeholder="Enter GSTIN"
                />
              </div>
              <div className="field span-2">
                <label htmlFor="address">Business address</label>
                <input
                  id="address"
                  value={settings.address}
                  onChange={(event) => updateSetting("address", event.target.value)}
                  placeholder="Your business address"
                />
              </div>
            </div>
          </section>
          <section className="panel preference-panel">
            <h2>Invoice defaults</h2>
            <p>These values prefill future invoice forms.</p>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="due-days">Payment terms</label>
                <select
                  id="due-days"
                  value={settings.dueDays}
                  onChange={(event) => updateSetting("dueDays", Number(event.target.value))}
                >
                  <option value="7">Due in 7 days</option>
                  <option value="15">Due in 15 days</option>
                  <option value="30">Due in 30 days</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="default-tax">Default GST</label>
                <select
                  id="default-tax"
                  value={settings.tax}
                  onChange={(event) => updateSetting("tax", Number(event.target.value))}
                >
                  <option value="0">Non-GST · 0%</option>
                  <option value="5">GST · 5%</option>
                  <option value="12">GST · 12%</option>
                  <option value="18">GST · 18%</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="prefix">Invoice prefix</label>
                <input
                  id="prefix"
                  value={settings.prefix}
                  onChange={(event) =>
                    updateSetting(
                      "prefix",
                      event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 10),
                    )
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="upi-id">UPI ID (optional)</label>
                <input
                  id="upi-id"
                  value={settings.upiId}
                  onChange={(event) => updateSetting("upiId", event.target.value)}
                  placeholder="yourname@upi"
                />
              </div>
            </div>
          </section>
          <section className="panel preference-panel">
            <h2>Payments &amp; plans</h2>
            <p>Payment checkout is not configured. No payment will be taken from this workspace.</p>
            <div className="success-note">
              Invoices are stored in your account. Connect a payment provider before collecting money.
            </div>
            <div className="success-note" style={{ marginTop: 14 }}>
             Current plan · {plan}
            </div>
            <div className="row-actions" style={{ marginTop: 12 }}>
             <button className="button small" type="button" onClick={() => setModal("upgrade")}>
             <Icon name="chart" /> See upgrade options
             </button>
            </div>
          </section>
          <section className="panel preference-panel">
            <h2>Authentication</h2>
            <p>You are signed in as {user.email}. Invoice data is stored per account and protected by BetterAuth.</p>
            <Link className="button small" href="/login">
              Open sign-in <Icon name="external" />
            </Link>
          </section>
        </div>
      </form>
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const defaultDue = new Date(Date.now() + settings.dueDays * 86400000).toISOString().slice(0, 10);
  const activeInvoice = editingInvoice ? invoices.find((invoice) => invoice.id === editingInvoice) : undefined;
  const activeClient = editingClient ? clients.find((client) => client.id === editingClient) : undefined;
  const currentView = {
    overview: DashboardView(),
    invoices: InvoicesView(),
    clients: ClientsView(),
    reminders: RemindersView(),
    reports: ReportsView(),
    settings: SettingsView(),
  }[page];

  return (
    <div className="dash-shell">
      <div className={"sidebar-overlay " + (sidebarOpen ? "show" : "")} onClick={() => setSidebarOpen(false)} />
      <aside className={"sidebar " + (sidebarOpen ? "open" : "")}>
        <Link className="brand sidebar-brand" href="/">
          <img src="/logo-mark.png" alt="" />
          <span>
            billora<span>.</span>
          </span>
        </Link>
        <div className="workspace-chip">
          <span className="workspace-monogram">{initials(settings.name || "Workspace").slice(0, 1)}</span>
          <span>
            <strong>{settings.name || "Your business"}</strong>
            <small>Workspace</small>
          </span>
        </div>
        <div className="nav-label">Workspace</div>
        <nav aria-label="Dashboard navigation">
          {(
            [
              ["overview", "grid", "Overview"],
              ["invoices", "file", "Invoices"],
              ["clients", "users", "Clients"],
              ["reminders", "bell", "Reminders"],
              ["reports", "chart", "Reports"],
              ["settings", "settings", "Settings"],
            ] as const
          ).map(([key, icon, title]) => (
            <button
              key={key}
              className={"nav-link " + (page === key ? "active" : "")}
              onClick={() => nav(key)}
              aria-current={page === key ? "page" : undefined}
            >
              <Icon name={icon} />
              {title}
              {key === "invoices" && <span className="nav-badge">{invoices.length}</span>}
              {key === "reminders" && overdue > 0 && (
                <span className="nav-badge">{invoices.filter((item) => item.status === "Overdue").length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="quota-card">
            <div className="quota-top">
              <span>Your workspace</span>
              <span>{invoices.length} invoices</span>
            </div>
            <p>{clients.length} clients · saved to your account</p>
            <div className="quota-track">
              <span style={{ width: Math.min((invoices.length / 10) * 100, 100) + "%" }} />
            </div>
            <button className="button small" style={{ width: "100%", justifyContent: "center", marginTop: 10 }} type="button" onClick={() => setModal("upgrade")}>
             <Icon name="chart" /> Upgrade plan
            </button>
          </div>
          <div className="profile-chip">
            <span className="profile-avatar">{initials(user.name)}</span>
            <span>
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </span>
          </div>
          <button className="text-link" onClick={() => void signOut()}>
            Sign out
          </button>
        </div>
      </aside>
      <main className="dash-main">
        <header className="dash-topbar">
          <button className="mobile-menu" aria-label="Open dashboard navigation" onClick={() => setSidebarOpen(true)}>
            <Icon name="menu" />
          </button>
          <div className="breadcrumbs">
            Workspace <span style={{ margin: "0 7px", color: "#cbd2cc" }}>/</span> <strong>{pageNames[page]}</strong>
          </div>
          <span className="top-spacer" />
          <label className="search-field">
            <Icon name="search" />
            <input
              aria-label="Search invoices or clients"
              placeholder="Search invoices or clients"
              value={query}
              onChange={(event) => searchDashboard(event.target.value)}
            />
          </label>
          <button className="button small" aria-label="Reminders" onClick={() => nav("reminders")}>
            <Icon name="bell" />
          </button>
        </header>
        <div className="content">{currentView}</div>
      </main>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
      {modal && (
        <div
          className="modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-head">
              <h2 id="modal-title">
                {modal === "invoice"
                  ? activeInvoice
                    ? "Edit invoice"
                    : "Create an invoice"
                  : modal === "upgrade"
                  ? "Upgrade your plan"
                  : activeClient
                    ? "Edit client"
                    : "Add a client"}
              </h2>
              <button
                className="close-button"
                onClick={() => {
                  setModal(null);
                  setEditingInvoice(null);
                  setEditingClient(null);
                }}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            {modal === "invoice" ? (
              <form onSubmit={(event) => void submitInvoice(event)}>
                <div className="modal-body">
                  <div className="demo-note" style={{ marginBottom: 14 }}>
                    {activeInvoice
                      ? "Changes are saved to your account."
                      : "This creates an invoice and saves it to your account."}
                  </div>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="invoice-client">Client name</label>
                      <input
                        id="invoice-client"
                        name="client"
                        list="client-options"
                        defaultValue={activeInvoice?.client || ""}
                        required
                        placeholder="e.g. Aditi Sharma"
                      />
                      <datalist id="client-options">
                        {clients.map((client) => (
                          <option key={client.id} value={client.name} />
                        ))}
                      </datalist>
                    </div>
                    <div className="field">
                      <label htmlFor="invoice-email">Client email</label>
                      <input
                        id="invoice-email"
                        name="email"
                        type="email"
                        defaultValue={
                          activeInvoice?.email ||
                          clients.find((client) => client.name === activeInvoice?.client)?.email ||
                          ""
                        }
                        placeholder="client@example.com"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="invoice-phone">Client phone</label>
                      <input
                        id="invoice-phone"
                        name="phone"
                        type="tel"
                        defaultValue={
                          activeInvoice?.phone ||
                          clients.find((client) => client.name === activeInvoice?.client)?.phone ||
                          ""
                        }
                        placeholder="+91 98765 43210"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="invoice-date">Invoice date</label>
                      <input
                        id="invoice-date"
                        name="date"
                        type="date"
                        defaultValue={activeInvoice?.date || today}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="invoice-due">Due date</label>
                      <input
                        id="invoice-due"
                        name="due"
                        type="date"
                        defaultValue={activeInvoice?.due || defaultDue}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="invoice-amount">Subtotal (₹)</label>
                      <input
                        id="invoice-amount"
                        name="amount"
                        type="number"
                        min="1"
                        step="1"
                        defaultValue={activeInvoice?.amount ?? ""}
                        required
                        placeholder="25000"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="invoice-tax">GST rate</label>
                      <select id="invoice-tax" name="tax" defaultValue={activeInvoice?.tax ?? settings.tax}>
                        <option value="0">Non-GST · 0%</option>
                        <option value="5">GST · 5%</option>
                        <option value="12">GST · 12%</option>
                        <option value="18">GST · 18%</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="invoice-status">Status</label>
                      <select
                        id="invoice-status"
                        name="status"
                        defaultValue={activeInvoice?.status ?? "Pending"}
                      >
                      {invoiceStatuses.map((status) => (
                      <option key={status}>{status}</option>
                      ))}
                      </select>
                    </div>
                    <div className="field span-2">
                      <label htmlFor="invoice-description">Service or item</label>
                      <input
                        id="invoice-description"
                        name="description"
                        defaultValue={activeInvoice?.description || ""}
                        required
                        placeholder="e.g. Website design"
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-foot">
                  <button
                    className="button small"
                    type="button"
                    onClick={() => {
                      setModal(null);
                      setEditingInvoice(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button className="button primary small" type="submit" disabled={saving}>
                    <Icon name={activeInvoice ? "check" : "plus"} />{" "}
                    {saving ? "Saving…" : activeInvoice ? "Save changes" : "Create invoice"}
                  </button>
                </div>
              </form>
            ) : modal === "client" ? (
              <form onSubmit={(event) => void submitClient(event)}>
                <div className="modal-body">
                  <div className="demo-note" style={{ marginBottom: 14 }}>
                    Client details are saved to your account and used to prefill invoices.
                  </div>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="client-name">Client name</label>
                      <input
                        id="client-name"
                        name="name"
                        defaultValue={activeClient?.name || ""}
                        required
                        placeholder="e.g. Aditi Sharma"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="client-company">Company</label>
                      <input
                        id="client-company"
                        name="company"
                        defaultValue={activeClient?.company || ""}
                        placeholder="Business name"
                      />
                    </div>
                    <div className="field span-2">
                      <label htmlFor="client-email">Email</label>
                      <input
                        id="client-email"
                        name="email"
                        type="email"
                        defaultValue={activeClient?.email || ""}
                        placeholder="hello@example.com"
                      />
                    </div>
                    <div className="field span-2">
                      <label htmlFor="client-phone">Phone</label>
                      <input
                        id="client-phone"
                        name="phone"
                        type="tel"
                        defaultValue={activeClient?.phone || ""}
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-foot">
                  <button
                    className="button small"
                    type="button"
                    onClick={() => {
                      setModal(null);
                      setEditingClient(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button className="button primary small" type="submit" disabled={saving}>
                    <Icon name={activeClient ? "check" : "plus"} />{" "}
                    {saving ? "Saving…" : activeClient ? "Save changes" : "Add client"}
                  </button>
                </div>
              </form>
            ) : (
            <>
            <div className="modal-body">
             <div className="demo-note" style={{ marginBottom: 14 }}>
             Payments are not connected in this build. Choose a plan now; you are not charged.
             </div>
             <div className="clients-grid">
             <article className="client-card card">
             <div className="client-top">
             <span className="client-square">F</span>
             <div>
             <strong>Free</strong>
             <small>10 invoices per month</small>
             </div>
             {plan === "Free" && <span className="pill" style={{ marginLeft: "auto" }}>Current</span>}
             </div>
             <div className="client-stats">
             <span>Price<strong>{money(0)}</strong></span>
             <span>Clients<strong>Unlimited</strong></span>
             </div>
             </article>
             <article className="client-card card">
             <div className="client-top">
             <span className="client-square">P</span>
             <div>
             <strong>Pro</strong>
             <small>Unlimited invoices and priority support</small>
             </div>
             {plan === "Pro" && <span className="pill Paid" style={{ marginLeft: "auto" }}>Current</span>}
             </div>
             <div className="client-stats">
             <span>Price<strong>{money(499)}<small> / month</small></strong></span>
             <span>Support<strong>Priority</strong></span>
             </div>
             </article>
             </div>
             <div className="success-note" style={{ marginTop: 12 }}>
             Upgrade billing is not live yet, so this choice is not charged or saved after reload.
             </div>
            </div>
            <div className="modal-foot">
             <button className="button small" type="button" onClick={() => setModal(null)}>
             Close
             </button>
             <button className="button primary small" type="button" onClick={() => { setPlan("Pro"); setModal(null); notify("Pro plan selected. Connect Razorpay billing to charge subscriptions."); }}>
             <Icon name="arrow" />{" "}Choose Pro
             </button>
            </div>
            </>
            )}
          </section>
        </div>
      )}
    </div>
  );

  async function submitInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const form = new FormData(event.currentTarget);
      const payload = {
        clientName: String(form.get("client") || "").trim(),
        clientEmail: String(form.get("email") || "").trim(),
  clientPhone: String(form.get("phone") || "").trim(),
        description: String(form.get("description") || "").trim(),
        issueDate: String(form.get("date") || ""),
        dueDate: String(form.get("due") || ""),
        amount: Number(form.get("amount")),
        taxRate: Number(form.get("tax")),
      };
      if (!payload.clientName) throw new Error("Client name is required.");
      if (!payload.description) throw new Error("Describe the service or item.");
      if (!payload.issueDate || !payload.dueDate) throw new Error("Add the invoice and due dates.");
      if (payload.dueDate < payload.issueDate) throw new Error("The due date cannot be before the invoice date.");
      if (!Number.isFinite(payload.amount) || payload.amount <= 0) throw new Error("Enter a subtotal greater than zero.");
      if (!Number.isFinite(payload.taxRate) || payload.taxRate < 0 || payload.taxRate > 100) {
        throw new Error("Choose a valid GST rate.");
      }
      const editing = activeInvoice;
      if (editing) {
        await request("/api/invoices/" + encodeURIComponent(editing.id), {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await request("/api/invoices", { method: "POST", body: JSON.stringify(payload) });
      }
      await reload();
      setModal(null);
      setEditingInvoice(null);
      setPage("invoices");
      notify(editing ? "Invoice " + editing.number + " updated." : "Invoice created and saved.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      notify(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function submitClient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const form = new FormData(event.currentTarget);
      const payload = {
        name: String(form.get("name") || "").trim(),
        company: String(form.get("company") || "").trim(),
        email: String(form.get("email") || "").trim(),
        phone: String(form.get("phone") || "").trim(),
      };
      if (!payload.name) throw new Error("Client name is required.");
      const editing = activeClient;
      if (editing) {
        await request("/api/clients/" + encodeURIComponent(editing.id), {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await request("/api/clients", { method: "POST", body: JSON.stringify(payload) });
      }
      await reload();
      setModal(null);
      setEditingClient(null);
      setPage("clients");
      notify(editing ? payload.name + " updated." : "Client added to your workspace.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      notify(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }
}
