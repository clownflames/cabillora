"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createAuthClient } from "better-auth/react";
import {
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Crown,
  Download,
  ExternalLink,
  FileText,
  LayoutGrid,
  LogOut,
  Mail,
  Menu,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from "lucide-react";
import { cn } from "cn";
import {
  initials,
  invoiceStatuses,
  invoiceTotal,
  money,
  niceDate,
  type Billing,
  type BusinessSettings,
  type Client,
  type Invoice,
  type InvoiceStatus,
  type Workspace,
} from "@/lib/invoice";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Page = "overview" | "invoices" | "clients" | "reminders" | "reports" | "settings";
type Modal = "invoice" | "client" | "upgrade" | null;

const authClient = createAuthClient();

const pageNames: Record<Page, string> = {
  overview: "Overview",
  invoices: "Invoices",
  clients: "Clients",
  reminders: "Reminders",
  reports: "Reports",
  settings: "Settings",
};

const navItems: { key: Page; label: string; icon: typeof LayoutGrid }[] = [
  { key: "overview", label: "Overview", icon: LayoutGrid },
  { key: "invoices", label: "Invoices", icon: FileText },
  { key: "clients", label: "Clients", icon: Users },
  { key: "reminders", label: "Reminders", icon: Bell },
  { key: "reports", label: "Reports", icon: BarChart3 },
  { key: "settings", label: "Settings", icon: Settings },
];

const statusOptions = invoiceStatuses.map((status) => ({ label: status, value: status }));
const taxOptions = [
  { label: "Non-GST · 0%", value: "0" },
  { label: "GST · 5%", value: "5" },
  { label: "GST · 12%", value: "12" },
  { label: "GST · 18%", value: "18" },
];
const dueOptions = [
  { label: "Due in 7 days", value: "7" },
  { label: "Due in 15 days", value: "15" },
  { label: "Due in 30 days", value: "30" },
];

const statusVariant: Record<InvoiceStatus, "success" | "warning" | "danger" | "muted"> = {
  Paid: "success",
  Pending: "warning",
  Overdue: "danger",
  Draft: "muted",
};

function StatusBadge({ status }: { status: InvoiceStatus }) {
  return (
    <Badge variant={statusVariant[status]} className="gap-1.5">
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </Badge>
  );
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!(typeof FormData !== "undefined" && init?.body instanceof FormData)) {
    headers.set("content-type", "application/json");
  }
  const response = await fetch(url, { ...init, cache: "no-store", headers });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      body && typeof body === "object" && "error" in body && typeof body.error === "string"
        ? body.error
        : "Request failed (" + response.status + ").";
    const error = new Error(message) as Error & { code?: string };
    if (body && typeof body === "object" && "code" in body && typeof body.code === "string") error.code = body.code;
    throw error;
  }
  return body as T;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function shortDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

function errorCode(error: unknown) {
  return error instanceof Error && "code" in error && typeof (error as { code?: unknown }).code === "string"
    ? (error as { code: string }).code
    : undefined;
}

type RazorpaySuccess = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (event: string, handler: (payload: unknown) => void) => void };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const existing = document.getElementById("razorpay-checkout") as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      window.setTimeout(() => resolve(Boolean(window.Razorpay)), 10000);
      return;
    }
    const script = document.createElement("script");
    script.id = "razorpay-checkout";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    window.setTimeout(() => resolve(Boolean(window.Razorpay)), 10000);
    document.body.appendChild(script);
  });
}

function PageHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <p className="text-primary text-[10px] font-semibold tracking-[0.14em] uppercase">{eyebrow}</p>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-xs">{description}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="text-muted-foreground flex flex-col items-center justify-center gap-1 px-4 py-10 text-center text-xs">
      <Sparkles className="mb-1 size-4" />
      {children}
    </div>
  );
}

function StatCard({
  label,
  value,
  caption,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  caption: string;
  icon: typeof LayoutGrid;
  tone: "green" | "amber" | "rose" | "blue";
}) {
  const tones = {
    green: "bg-primary/10 text-primary",
    amber: "bg-amber-100 text-amber-700",
    rose: "bg-rose-100 text-rose-700",
    blue: "bg-sky-100 text-sky-700",
  } as const;
  return (
    <Card className="gap-2 py-4">
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-muted-foreground text-[11px] font-medium">{label}</p>
          <span className={cn("flex size-6 items-center justify-center", tones[tone])}>
            <Icon className="size-3.5" />
          </span>
        </div>
        <p className="text-lg font-semibold tracking-tight">{value}</p>
        <p className="text-muted-foreground text-[10px]">{caption}</p>
      </CardContent>
    </Card>
  );
}


function QuickAction({
  icon: Icon,
  title,
  description,
  onClick,
  tone = "green",
}: {
  icon: typeof LayoutGrid;
  title: string;
  description: string;
  onClick: () => void;
  tone?: "green" | "amber";
}) {
  const tones = { green: "bg-primary/10 text-primary", amber: "bg-amber-100 text-amber-700" } as const;
  return (
    <button
      type="button"
      onClick={onClick}
      className="group bg-card hover:border-primary/40 hover:bg-muted/40 flex items-center gap-3 border p-3 text-left transition-colors"
    >
      <span className={cn("flex size-8 shrink-0 items-center justify-center", tones[tone])}>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold">{title}</span>
        <span className="text-muted-foreground block truncate text-[10px]">{description}</span>
      </span>
      <ChevronRight className="text-muted-foreground size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}

function CashRow({ label, amount, count, dot }: { label: string; amount: number; count: number; dot: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span className={cn("size-1.5 rounded-full", dot)} />
      <span className="text-muted-foreground">{label}</span>
      <span className="ml-auto font-semibold">{money(amount)}</span>
      <span className="text-muted-foreground text-[10px]">· {count}</span>
    </div>
  );
}

function TipRow({ icon: Icon, title, description }: { icon: typeof LayoutGrid; title: string; description: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="bg-primary/10 text-primary flex size-7 shrink-0 items-center justify-center">
        <Icon className="size-3.5" />
      </span>
      <div className="leading-tight">
        <p className="text-xs font-medium">{title}</p>
        <p className="text-muted-foreground mt-0.5 text-[10px]">{description}</p>
      </div>
    </div>
  );
}
type Props = {
  user: { name: string; email: string };
  initialInvoices: Invoice[];
  initialClients: Client[];
  initialSettings: BusinessSettings;
  initialBilling: Billing;
};

export default function DashboardWorkspace({ user, initialInvoices, initialClients, initialSettings, initialBilling }: Props) {
  const [page, setPage] = useState<Page>("overview");
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [clients, setClients] = useState<Client[]>(initialClients);
  const [settings, setSettings] = useState<BusinessSettings>(initialSettings);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [modal, setModal] = useState<Modal>(null);
  const [editingInvoice, setEditingInvoice] = useState<string | null>(null);
  const [editingClient, setEditingClient] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [billing, setBilling] = useState<Billing>(initialBilling);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const plan = settings.plan;
  const router = useRouter();

  useEffect(() => {
    document.title = pageNames[page] + " · Cabillora";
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
    setBilling(data.billing);
  }, []);


  const today = new Date().toISOString().slice(0, 10);
  const defaultDueDate = new Date();
  defaultDueDate.setDate(defaultDueDate.getDate() + settings.dueDays);
  const defaultDue = defaultDueDate.toISOString().slice(0, 10);

  const activeInvoice = invoices.find((invoice) => invoice.id === editingInvoice) ?? null;
  const activeClient = clients.find((client) => client.id === editingClient) ?? null;

  const sum = (status: InvoiceStatus) =>
    invoices.filter((invoice) => invoice.status === status).reduce((total, invoice) => total + invoiceTotal(invoice), 0);
  const totalPaid = sum("Paid");
  const pending = sum("Pending");
  const overdue = sum("Overdue");
  const totalBilled = invoices
    .filter((invoice) => invoice.status !== "Draft")
    .reduce((total, invoice) => total + invoiceTotal(invoice), 0);
  const overdueCount = invoices.filter((item) => item.status === "Overdue").length;
  const cashTotal = totalPaid + pending + overdue;
  const barWidth = (value: number) => (cashTotal ? Math.max((value / cashTotal) * 100, 0) : 0) + "%";

  const visibleInvoices = useMemo(
    () =>
      invoices.filter(
        (invoice) =>
          (filter === "All" || invoice.status === filter) &&
          (invoice.number + " " + invoice.client + " " + invoice.email + " " + invoice.phone + " " + invoice.description + " " + invoice.status)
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
    link.download = "cabillora-invoices.csv";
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
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener,noreferrer");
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
      await request("/api/invoices/" + encodeURIComponent(id), { method: "PATCH", body: JSON.stringify({ status }) });
      await reload();
      notify("Invoice marked " + status.toLowerCase() + ".");
    } catch (error) {
      setInvoices(previous);
      notify(errorMessage(error));
    }
  };

  const deleteClient = async (client: Client) => {
    if (!window.confirm("Delete " + client.name + " from your clients? Existing invoices will be kept.")) return;
    const previous = clients;
    setClients(clients.filter((item) => item.id !== client.id));
    try {
      await request("/api/clients/" + encodeURIComponent(client.id), { method: "DELETE" });
      await reload();
      notify(client.name + " removed from your clients.");
    } catch (error) {
      setClients(previous);
      notify(errorMessage(error));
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

  const openInvoiceModal = (id: string | null) => {
    if (!id && plan !== "Pro" && billing.used >= billing.freeLimit) {
      setEditingInvoice(null);
      setModal("upgrade");
      setPayError("");
      notify(
        "Free plan limit reached: " +
          billing.used +
          " of " +
          billing.freeLimit +
          " invoices used this month. Upgrade to Pro for unlimited invoices.",
      );
      return;
    }
    setEditingInvoice(id);
    setModal("invoice");
  };

  const openClientModal = (id: string | null) => {
    setEditingClient(id);
    setModal("client");
  };

  const closeModal = () => {
    setModal(null);
    setEditingInvoice(null);
    setEditingClient(null);
    setPayError("");
  };

  const startCheckout = async () => {
    setPaying(true);
    setPayError("");
    try {
      const order = await request<{
        keyId: string;
        orderId: string;
        amount: number;
        currency: string;
        price: number;
        name: string;
        description: string;
        prefill: { name: string; email: string };
      }>("/api/billing/order", { method: "POST" });
      const ready = await loadRazorpay();
      if (!ready || !window.Razorpay) {
        throw new Error("Razorpay checkout did not load. Check your connection and try again.");
      }
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: order.name,
        description: order.description,
        image: window.location.origin + "/logo-mark.png",
        prefill: order.prefill,
        notes: { plan: "Pro" },
        theme: { color: "#138363" },
        handler: async (response: RazorpaySuccess) => {
          try {
            await request("/api/billing/verify", { method: "POST", body: JSON.stringify(response) });
            await reload();
            closeModal();
            notify("Payment successful. You are on Pro for the next 30 days.");
          } catch (error) {
            const message = errorMessage(error);
            setPayError(message);
            notify(message);
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      });
      checkout.on("payment.failed", (payload) => {
        const description =
          payload && typeof payload === "object" && "error" in payload
            ? String((payload as { error?: { description?: string } }).error?.description || "")
            : "";
        const message = description || "The payment did not go through. Please try again.";
        setPayError(message);
        notify(message);
      });
      checkout.open();
    } catch (error) {
      const message = errorMessage(error);
      setPayError(message);
      notify(message);
    } finally {
      setPaying(false);
    }
  };

  const InvoiceTable = ({ list, limit, empty }: { list: Invoice[]; limit?: number; empty: string }) => {
    const rows = limit ? list.slice(0, limit) : list;
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Client</TableHead>
            <TableHead>Issued</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Due date</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7}>
                <EmptyState>{empty}</EmptyState>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((invoice) => (
              <TableRow key={invoice.id}>
                <TableCell>
                  <Link className="text-primary font-medium hover:underline" href={"/invoice/" + encodeURIComponent(invoice.token)}>
                    {invoice.number}
                  </Link>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="bg-primary/10 text-primary flex size-6 items-center justify-center text-[9px] font-semibold">
                      {initials(invoice.client)}
                    </span>
                    <div className="leading-tight">
                      <p className="text-xs font-medium">{invoice.client}</p>
                      <p className="text-muted-foreground text-[10px]">{invoice.phone || invoice.email || "No contact"}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">{niceDate(invoice.date)}</TableCell>
                <TableCell className="font-medium">{money(invoiceTotal(invoice))}</TableCell>
                <TableCell>
                  <Select
                    items={statusOptions}
                    value={invoice.status}
                    onValueChange={(value) => {
                      if (value && value !== invoice.status) void changeInvoiceStatus(invoice.id, value as InvoiceStatus);
                    }}
                  >
                    <SelectTrigger
                      aria-label={"Change " + invoice.number + " status"}
                      title="Change status"
                      className="data-[popup-open]:bg-muted h-6 w-auto border-transparent bg-transparent p-1"
                    >
                      <StatusBadge status={invoice.status} />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-muted-foreground">{niceDate(invoice.due)}</TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-0.5">
                    <Button size="icon-sm" variant="ghost" aria-label={"Edit " + invoice.number} title="Edit" onClick={() => openInvoiceModal(invoice.id)}>
                      <Pencil />
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label={"Copy link for " + invoice.number} title="Copy link" onClick={() => void copyInvoiceLink(invoice)}>
                      <Copy />
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label={"Delete " + invoice.number} title="Delete" className="text-destructive hover:bg-destructive/10" onClick={() => void deleteInvoice(invoice)}>
                      <Trash2 />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    );
  };


  const currentView = {
    overview: DashboardView(),
    invoices: InvoicesView(),
    clients: ClientsView(),
    reminders: RemindersView(),
    reports: ReportsView(),
    settings: SettingsView(),
  }[page];

  return (
    <div className="bg-background text-foreground min-h-screen">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={cn(
          "bg-sidebar fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r transition-transform duration-200 lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 items-center gap-2 border-b px-4">
          <span className="bg-primary text-primary-foreground flex size-7 items-center justify-center text-xs font-bold">B</span>
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-tight">Cabillora</p>
            <p className="text-muted-foreground text-[10px]">Invoicing workspace</p>
          </div>
          <Button variant="ghost" size="icon-sm" className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)} aria-label="Close navigation">
            <X />
          </Button>
        </div>
        <div className="px-3 py-3">
          <div className="bg-background border px-3 py-2">
            <p className="truncate text-xs font-semibold">{settings.name || "Your business"}</p>
            <p className="text-muted-foreground text-[10px]">Saved to your account</p>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Dashboard navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = page === item.key;
            const count = item.key === "invoices" ? invoices.length : item.key === "reminders" ? overdueCount : 0;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => nav(item.key)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex w-full items-center gap-2 px-2.5 py-2 text-xs font-medium transition-colors",
                  active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" />
                {item.label}
                {count > 0 && (
                  <span className={cn("ml-auto px-1.5 py-0.5 text-[9px] font-semibold", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
        <div className="space-y-3 border-t p-3">
          <div className="bg-background border p-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-medium">{plan === "Pro" ? "Pro workspace" : "Free workspace"}</span>
              <span className={cn("text-muted-foreground", plan !== "Pro" && billing.used >= billing.freeLimit && "text-destructive font-medium")}>
                {plan === "Pro" ? "Unlimited" : billing.used + " / " + billing.freeLimit + " invoices"}
              </span>
            </div>
            <div className="bg-muted mt-2 h-1.5 w-full overflow-hidden">
              <div
                className={cn(
                  "h-full transition-all",
                  plan === "Pro" ? "bg-primary" : billing.used >= billing.freeLimit ? "bg-destructive" : "bg-primary",
                )}
                style={{ width: (plan === "Pro" ? 100 : Math.min((billing.used / billing.freeLimit) * 100, 100)) + "%" }}
              />
            </div>
            <p className="text-muted-foreground mt-2 text-[10px]">
              {clients.length} clients · {plan} plan
              {plan === "Pro" && settings.planExpiresAt ? " · active till " + shortDate(settings.planExpiresAt) : ""}
            </p>
            <Button variant="outline" size="sm" className="mt-2.5 w-full justify-center" onClick={() => setModal("upgrade")}>
              <Crown className="size-3.5" /> {plan === "Pro" ? "Extend Pro" : "Upgrade plan"}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center text-[10px] font-semibold">
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-xs font-medium">{user.name}</p>
              <p className="text-muted-foreground truncate text-[10px]">{user.email}</p>
            </div>
            <Button variant="ghost" size="icon-sm" onClick={() => void signOut()} aria-label="Sign out" title="Sign out">
              <LogOut />
            </Button>
          </div>
        </div>
      </aside>
      <div className="lg:pl-60">
        <header className="bg-background/90 sticky top-0 z-20 flex h-14 items-center gap-2 border-b px-4 backdrop-blur lg:px-6">
          <Button variant="outline" size="icon-sm" className="lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
            <Menu />
          </Button>
          <div className="text-muted-foreground hidden items-center gap-1.5 text-xs sm:flex">
            Workspace <ChevronRight className="size-3" />
            <span className="text-foreground font-medium">{pageNames[page]}</span>
          </div>
          <div className="relative ml-auto w-full max-w-xs">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
            <Input
              aria-label="Search invoices or clients"
              placeholder="Search invoices or clients"
              value={query}
              onChange={(event) => searchDashboard(event.target.value)}
              className="pl-8"
            />
          </div>
          <Button variant="outline" size="sm" className="hidden gap-1.5 sm:inline-flex" onClick={() => setModal("upgrade")}>
            <Crown className="size-3.5" />
            {plan === "Pro" ? "Pro plan" : "Upgrade"}
          </Button>
          <Button variant="outline" size="icon-sm" className="relative" onClick={() => nav("reminders")} aria-label="Reminders" title="Reminders">
            <Bell />
            {overdueCount > 0 && (
              <span className="bg-destructive absolute -top-1 -right-1 flex size-3.5 items-center justify-center text-[8px] font-semibold text-white">
                {overdueCount}
              </span>
            )}
          </Button>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-5 lg:px-6">{currentView}</main>
      </div>
      {toast && (
        <div role="status" className="bg-foreground text-background fixed bottom-4 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 px-3 py-2 text-xs shadow-lg">
          <CheckCircle2 className="size-3.5 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <Dialog open={modal !== null} onOpenChange={(open) => { if (!open) closeModal(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {modal === "invoice"
                ? activeInvoice
                  ? "Edit invoice"
                  : "Create an invoice"
                : modal === "upgrade"
                  ? "Upgrade your plan"
                  : activeClient
                    ? "Edit client"
                    : "Add a client"}
            </DialogTitle>
            <DialogDescription>
              {modal === "invoice"
                ? "Choose the status now so paid invoices are saved as paid."
                : modal === "upgrade"
                  ? "Unlock unlimited invoices with a secure Razorpay payment. Pro stays active for 30 days."
                  : "Client details are saved to your account and used to prefill invoices."}
            </DialogDescription>
          </DialogHeader>
          {modal === "invoice" ? (
            <InvoiceForm />
          ) : modal === "client" ? (
            <ClientForm />
          ) : (
            <UpgradePanel />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );

  function DashboardView() {
    const paidCount = invoices.filter((item) => item.status === "Paid").length;
    const pendingCount = invoices.filter((item) => item.status === "Pending").length;
    return (
      <>
        <PageHeading eyebrow="Your business, at a glance" title="Good morning 👋" description="Here is what is happening with your invoices today.">
          <Button variant="outline" size="sm" onClick={exportReport}>
            <Download /> Export
          </Button>
          <Button size="sm" onClick={() => openInvoiceModal(null)}>
            <Plus /> New invoice
          </Button>
        </PageHeading>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total collected" value={money(totalPaid)} caption={paidCount + " paid invoices · all time"} icon={TrendingUp} tone="green" />
          <StatCard label="Pending payments" value={money(pending)} caption={pendingCount + " invoices awaiting payment"} icon={Clock} tone="amber" />
          <StatCard label="Overdue" value={money(overdue)} caption={overdueCount + " invoices · follow up when ready"} icon={Bell} tone="rose" />
          <StatCard label="Total invoiced" value={money(totalBilled)} caption={invoices.filter((item) => item.status !== "Draft").length + " invoices issued"} icon={FileText} tone="blue" />
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <QuickAction icon={Plus} title="Create an invoice" description="Build a client-ready invoice" onClick={() => openInvoiceModal(null)} />
          <QuickAction icon={Users} title="Add a client" description="Keep your contacts together" onClick={() => openClientModal(null)} />
          <QuickAction icon={Send} title="Review reminders" description={overdueCount + " overdue invoices to check"} onClick={() => nav("reminders")} tone="amber" />
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>Payments overview</CardTitle>
                <CardDescription>Totals by invoice status</CardDescription>
              </div>
              <Badge variant="success" className="gap-1.5"><span className="size-1.5 rounded-full bg-current" />Live</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-2xl font-semibold tracking-tight">
                {money(totalBilled)}
                <span className="text-muted-foreground ml-1.5 text-[10px] font-normal">incl. GST</span>
              </p>
              <div className="bg-muted flex h-2 w-full overflow-hidden">
                <span className="bg-primary h-full" style={{ width: barWidth(totalPaid) }} />
                <span className="h-full bg-amber-400" style={{ width: barWidth(pending) }} />
                <span className="h-full bg-rose-400" style={{ width: barWidth(overdue) }} />
              </div>
              <div className="space-y-2 pt-1">
                <CashRow label="Paid" amount={totalPaid} count={paidCount} dot="bg-primary" />
                <CashRow label="Pending" amount={pending} count={pendingCount} dot="bg-amber-400" />
                <CashRow label="Overdue" amount={overdue} count={overdueCount} dot="bg-rose-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div>
                <CardTitle>Invoice tips</CardTitle>
                <CardDescription>A few easy ways to stay on top</CardDescription>
              </div>
              <Clock className="text-muted-foreground size-4" />
            </CardHeader>
            <CardContent className="space-y-3">
              <TipRow icon={FileText} title="Make the next step obvious" description="Share the invoice page with your client." />
              <TipRow icon={Bell} title="Follow up when ready" description="Open a prepared message; you choose when to send." />
            </CardContent>
          </Card>
        </div>
        <Card className="mt-3 overflow-hidden py-0">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b py-3">
            <div>
              <CardTitle>Recent invoices</CardTitle>
              <CardDescription>Latest activity in your workspace</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => nav("invoices")}>
              All invoices <ChevronRight />
            </Button>
          </CardHeader>
          <InvoiceTable list={invoices} limit={5} empty="Nothing here yet. Create an invoice and it will show up here." />
        </Card>
        <VideoPlaceholder />
      </>
    );
  }

  function VideoPlaceholder() {
    return (
      <Card className="bg-muted/30 mt-3 border-dashed py-0">
        <CardContent className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
          <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-full">
            <ChevronRight className="size-4" />
          </span>
          <p className="text-xs font-semibold">Your dashboard walkthrough goes here</p>
          <p className="text-muted-foreground max-w-sm text-[10px]">
            Your YouTube tutorial can go right here. Add the video embed when it is ready.
          </p>
        </CardContent>
      </Card>
    );
  }

  function InvoicesView() {
    return (
      <>
        <PageHeading eyebrow="Everything in one place" title="Invoices" description="Create, share and keep an eye on what has been paid.">
          <Button variant="outline" size="sm" onClick={exportReport}>
            <Download /> Export CSV
          </Button>
          <Button size="sm" onClick={() => openInvoiceModal(null)}>
            <Plus /> New invoice
          </Button>
        </PageHeading>
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
            <Input
              aria-label="Search invoices"
              placeholder="Search invoices or clients"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="pl-8"
            />
          </div>
          <Select items={[{ label: "All statuses", value: "All" }, ...statusOptions]} value={filter} onValueChange={(value) => setFilter(value ?? "All")}>
            <SelectTrigger className="w-full sm:w-[140px]" aria-label="Filter invoice status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All statuses</SelectItem>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-muted-foreground text-[10px] sm:ml-auto">{visibleInvoices.length} invoices</span>
        </div>
        <Card className="overflow-hidden py-0">
          <InvoiceTable list={visibleInvoices} empty="No invoices match this search." />
        </Card>
        <p className="text-muted-foreground mt-3 text-[10px]">
          Invoices are saved to your account. Payment confirmation is not connected to a payment provider yet.
        </p>
      </>
    );
  }


  function ClientsView() {
    return (
      <>
        <PageHeading eyebrow="Your people" title="Clients" description="Keep every contact, invoice count and billed total together.">
          <Button size="sm" onClick={() => openClientModal(null)}>
            <Plus /> Add client
          </Button>
        </PageHeading>
        <div className="relative mb-3 w-full sm:max-w-xs">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
          <Input
            aria-label="Search clients"
            placeholder="Search clients"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-8"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleClients.map((client) => (
            <Card key={client.id}>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-2">
                  <span className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center text-[10px] font-semibold">
                    {initials(client.name)}
                  </span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-xs font-semibold">{client.name}</p>
                    <p className="text-muted-foreground truncate text-[10px]">{client.company || "No company"}</p>
                    <p className="text-muted-foreground truncate text-[10px]">{client.phone || client.email || "No contact details"}</p>
                  </div>
                  <div className="flex shrink-0">
                    <Button size="icon-sm" variant="ghost" aria-label={"Edit " + client.name} title="Edit" onClick={() => openClientModal(client.id)}>
                      <Pencil />
                    </Button>
                    <Button size="icon-sm" variant="ghost" aria-label={"Delete " + client.name} title="Delete" className="text-destructive hover:bg-destructive/10" onClick={() => void deleteClient(client)}>
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 border-t pt-3">
                  <div>
                    <p className="text-muted-foreground text-[10px]">Total billed</p>
                    <p className="text-xs font-semibold">{money(client.billed)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-[10px]">Invoices</p>
                    <p className="text-xs font-semibold">{client.invoices}</p>
                  </div>
                </div>
                <a
                  className="text-primary inline-flex items-center gap-1 text-[10px] font-medium hover:underline"
                  href={client.email ? "mailto:" + encodeURIComponent(client.email) : client.phone ? "tel:" + client.phone : "#"}
                >
                  <Mail className="size-3" /> Contact
                </a>
              </CardContent>
            </Card>
          ))}
          {visibleClients.length === 0 && (
            <Card className="sm:col-span-2 xl:col-span-3">
              <EmptyState>No matching clients found.</EmptyState>
            </Card>
          )}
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
        await request("/api/settings", { method: "PUT", body: JSON.stringify({ ...settings, remindersEnabled: next }) });
        notify("Reminder preferences saved.");
      } catch (error) {
        setSettings(previous);
        notify(errorMessage(error));
      }
    };
    return (
      <>
        <PageHeading eyebrow="An easy, friendly follow-up" title="Payment reminders" description="Choose who to contact and start a message when it suits you.">
          <Button
            size="sm"
            onClick={() => {
              if (!needsFollowup.length) return notify("There are no unpaid invoices to remind.");
              notify("Choose a client below to open a WhatsApp reminder draft.");
              document.getElementById("follow-up-list")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <Send /> Review reminders
          </Button>
        </PageHeading>
        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="gap-2">
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-muted-foreground text-[11px] font-medium">Overdue</p>
                <span className="flex size-6 items-center justify-center bg-rose-100 text-rose-700"><Clock className="size-3.5" /></span>
              </div>
              <p className="mt-2 text-lg font-semibold">{overdueCount}</p>
              <p className="text-muted-foreground text-[10px]">{money(overdue)} in overdue invoices</p>
            </CardContent>
          </Card>
          <Card className="gap-2">
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-muted-foreground text-[11px] font-medium">Pending</p>
                <span className="flex size-6 items-center justify-center bg-amber-100 text-amber-700"><Clock className="size-3.5" /></span>
              </div>
              <p className="mt-2 text-lg font-semibold">{invoices.filter((item) => item.status === "Pending").length}</p>
              <p className="text-muted-foreground text-[10px]">{money(pending)} waiting on payment</p>
            </CardContent>
          </Card>
          <Card className="gap-2">
            <CardContent>
              <div className="flex items-center justify-between">
                <p className="text-muted-foreground text-[11px] font-medium">Automatic reminders</p>
                <span className="flex size-6 items-center justify-center bg-sky-100 text-sky-700"><Bell className="size-3.5" /></span>
              </div>
              <p className="mt-2 text-lg font-semibold">{settings.remindersEnabled ? "Preview" : "Off"}</p>
              <p className="text-muted-foreground text-[10px]">Sending needs an email or messaging provider.</p>
            </CardContent>
          </Card>
        </div>
        <Card className="mt-3">
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold">Reminder preferences</p>
                <p className="text-muted-foreground text-[10px]">Suggestions only. Messages do not send automatically.</p>
              </div>
              <Switch checked={settings.remindersEnabled} onCheckedChange={() => void toggleReminders()} aria-label="Toggle reminder preview" />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium">Suggested first follow-up</p>
                <p className="text-muted-foreground text-[10px]">A friendly message a few days after the due date.</p>
              </div>
              <Badge variant="outline">Preview</Badge>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium">Suggested second follow-up</p>
                <p className="text-muted-foreground text-[10px]">Keep it personal and confirm your preferred payment details.</p>
              </div>
              <Badge variant="outline">Preview</Badge>
            </div>
          </CardContent>
        </Card>
        <div id="follow-up-list" className="mt-3">
          <Card className="overflow-hidden py-0">
            <CardHeader className="border-b py-3">
              <CardTitle>Invoices to review</CardTitle>
              <CardDescription>Pending and overdue invoices in your workspace</CardDescription>
            </CardHeader>
            <InvoiceTable list={needsFollowup} empty="No unpaid invoices right now." />
          </Card>
        </div>
        <Card className="mt-3">
          <CardHeader>
            <CardTitle>Start a WhatsApp reminder</CardTitle>
            <CardDescription>Opening WhatsApp will fill in a draft. Review it and press Send there yourself.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {needsFollowup.length === 0 ? (
              <p className="text-muted-foreground text-xs">All caught up. Nothing to follow up on right now.</p>
            ) : (
              needsFollowup.map((invoice) => (
                <div key={invoice.id} className="flex flex-wrap items-center gap-2 border p-2.5">
                  <span className="flex size-7 shrink-0 items-center justify-center bg-primary/10 text-primary"><Phone className="size-3.5" /></span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-xs font-medium">{invoice.client} · {money(invoiceTotal(invoice))}</p>
                    <p className="text-muted-foreground text-[10px]">{invoice.number} · due {niceDate(invoice.due)}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => sendReminder(invoice)}>
                    <Send /> Open WhatsApp
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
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
    const statusRows = [
      { name: "Paid", amount: totalPaid, color: "bg-primary" },
      { name: "Pending", amount: pending, color: "bg-amber-400" },
      { name: "Overdue", amount: overdue, color: "bg-rose-400" },
    ];
    return (
      <>
        <PageHeading eyebrow="A clearer picture" title="Reports" description="Useful snapshots calculated from your saved invoices.">
          <Button variant="outline" size="sm" onClick={exportReport}>
            <Download /> Download CSV
          </Button>
        </PageHeading>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total collected" value={money(totalPaid)} caption="Paid invoices, all time" icon={TrendingUp} tone="green" />
          <StatCard label="Pending payments" value={money(pending)} caption="Invoices awaiting payment" icon={Clock} tone="amber" />
          <StatCard label="Overdue" value={money(overdue)} caption={overdueCount + " invoices to follow up"} icon={Bell} tone="rose" />
          <StatCard label="Total invoiced" value={money(totalBilled)} caption="Excluding drafts" icon={FileText} tone="blue" />
        </div>
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Invoices by status</CardTitle>
              <CardDescription>Totals in your current workspace.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {statusRows.map((row) => (
                <div key={row.name} className="flex items-center gap-2">
                  <span className="text-muted-foreground w-16 text-[10px]">{row.name}</span>
                  <div className="bg-muted h-1.5 flex-1 overflow-hidden">
                    <div className={cn("h-full", row.color)} style={{ width: (row.amount ? Math.max((row.amount / maxStatusAmount) * 100, 4) : 0) + "%" }} />
                  </div>
                  <span className="w-20 text-right text-[10px] font-semibold">{money(row.amount)}</span>
                </div>
              ))}
              <p className="text-muted-foreground pt-1 text-[10px]">
                These figures reflect your saved invoices, not reconciled bank or payment-processor records.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Recent invoices</CardTitle>
              <CardDescription>Latest invoices in your workspace.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {invoices.slice(0, 4).map((invoice) => (
                <div key={invoice.id} className="flex items-center gap-2 border-b pb-2 last:border-0 last:pb-0">
                  <span className="bg-primary/10 text-primary flex size-7 items-center justify-center"><FileText className="size-3.5" /></span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-xs font-medium">{invoice.client}</p>
                    <p className="text-muted-foreground text-[10px]">{invoice.number} · {niceDate(invoice.date)}</p>
                  </div>
                  <span className="text-xs font-semibold">{money(invoiceTotal(invoice))}</span>
                </div>
              ))}
              {invoices.length === 0 && <EmptyState>No invoices yet.</EmptyState>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Revenue timeline</CardTitle>
              <CardDescription>Paid totals over the last six months.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {months.map((month, index) => (
                <div key={month.key} className="flex items-center gap-2">
                  <span className="text-muted-foreground w-16 text-[10px]">{month.label}</span>
                  <div className="bg-muted h-1.5 flex-1 overflow-hidden">
                    <div
                      className="bg-primary h-full"
                      style={{ width: (monthlyPaid[index] ? Math.max((monthlyPaid[index] / maxMonthlyPaid) * 100, 4) : 0) + "%" }}
                    />
                  </div>
                  <span className="w-20 text-right text-[10px] font-semibold">{money(monthlyPaid[index])}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Download or work offline</CardTitle>
              <CardDescription>Export your invoice list as a CSV file for a quick review.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" onClick={exportReport}>
                <Download /> Export invoices
              </Button>
            </CardContent>
          </Card>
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

    const uploadLogo = async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      setUploadingLogo(true);
      try {
        const body = new FormData();
        body.append("logo", file);
        const data = await request<{ logoUrl: string }>("/api/upload/logo", { method: "POST", body });
        setSettings((current) => ({ ...current, logoUrl: data.logoUrl }));
        notify("Business logo uploaded. It will appear on your invoice page.");
      } catch (error) {
        notify(errorMessage(error));
      } finally {
        setUploadingLogo(false);
      }
    };

    const removeLogo = async () => {
      setUploadingLogo(true);
      try {
        await request<{ logoUrl: string }>("/api/upload/logo", { method: "DELETE" });
        setSettings((current) => ({ ...current, logoUrl: "" }));
        notify("Business logo removed.");
      } catch (error) {
        notify(errorMessage(error));
      } finally {
        setUploadingLogo(false);
      }
    };

    return (
      <form onSubmit={(event) => void saveSettings(event)}>
        <PageHeading eyebrow="Make it yours" title="Settings" description="Your business identity, invoice defaults, and payment preferences.">
          <Button size="sm" type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </Button>
        </PageHeading>
        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Business profile</CardTitle>
              <CardDescription>Saved to your account and printed on your invoices.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-wrap items-center gap-3 border p-3 sm:col-span-2">
                {settings.logoUrl ? (
                  <img src={settings.logoUrl} alt="Business logo" className="bg-background h-16 w-16 border object-contain p-1" />
                ) : (
                  <span className="bg-muted text-muted-foreground flex h-16 w-16 items-center justify-center border text-[10px]">
                    No logo
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium">Business logo</p>
                  <p className="text-muted-foreground text-[10px]">
                    PNG, JPG or WebP up to 2 MB. Stored in Cloudflare R2 and shown at the top of your public invoice page.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <label
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "cursor-pointer",
                        uploadingLogo && "pointer-events-none opacity-50",
                      )}
                    >
                      <Upload className="size-3.5" />
                      {uploadingLogo ? "Uploading…" : settings.logoUrl ? "Replace logo" : "Upload logo"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(event) => void uploadLogo(event)}
                        disabled={uploadingLogo}
                      />
                    </label>
                    {settings.logoUrl && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => void removeLogo()} disabled={uploadingLogo}>
                        <Trash2 /> Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="business-name">Business name</Label>
                <Input id="business-name" value={settings.name} onChange={(event) => updateSetting("name", event.target.value)} required />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="business-email">Business email</Label>
                <Input id="business-email" type="email" value={settings.email} onChange={(event) => updateSetting("email", event.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="business-phone">Phone number</Label>
                <Input id="business-phone" type="tel" value={settings.phone} onChange={(event) => updateSetting("phone", event.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="business-gst">GSTIN (optional)</Label>
                <Input id="business-gst" value={settings.gstin} onChange={(event) => updateSetting("gstin", event.target.value)} placeholder="Enter GSTIN" />
              </div>
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="business-address">Business address</Label>
                <Input id="business-address" value={settings.address} onChange={(event) => updateSetting("address", event.target.value)} placeholder="Your business address" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Invoice defaults</CardTitle>
              <CardDescription>These values prefill future invoice forms.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label>Payment terms</Label>
                <Select items={dueOptions} value={String(settings.dueDays)} onValueChange={(value) => updateSetting("dueDays", Number(value))}>
                  <SelectTrigger className="h-9 w-full text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {dueOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Default GST</Label>
                <Select items={taxOptions} value={String(settings.tax)} onValueChange={(value) => updateSetting("tax", Number(value))}>
                  <SelectTrigger className="h-9 w-full text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {taxOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="invoice-prefix">Invoice prefix</Label>
                <Input
                  id="invoice-prefix"
                  value={settings.prefix}
                  onChange={(event) => updateSetting("prefix", event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 10))}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="upi-id">UPI ID (optional)</Label>
                <Input id="upi-id" value={settings.upiId} onChange={(event) => updateSetting("upiId", event.target.value)} placeholder="yourname@upi" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Payments and plans</CardTitle>
              <CardDescription>Your plan, free monthly usage and Razorpay checkout.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="bg-primary/5 border-primary/20 flex items-center justify-between gap-2 border p-2.5">
                <div>
                  <p className="text-muted-foreground text-[10px]">Current plan</p>
                  <p className="text-xs font-semibold">{plan}</p>
                  <p className="text-muted-foreground text-[10px]">
                    {plan === "Pro"
                      ? settings.planExpiresAt
                        ? "Active till " + shortDate(settings.planExpiresAt)
                        : "Unlimited invoices"
                      : billing.used + " of " + billing.freeLimit + " free invoices used this month"}
                  </p>
                </div>
                <Badge variant={plan === "Pro" ? "success" : "muted"}>{plan}</Badge>
              </div>
              <p className="text-muted-foreground text-[10px]">
                Pro is {money(billing.price)} for 30 days with unlimited invoices. Pay securely with UPI, cards or
                netbanking through Razorpay.
              </p>
              {!billing.configured && (
                <p className="text-destructive text-[10px]">
                  Razorpay keys are missing on the server. Add RAZORPAY_TEST_KEY_ID and RAZORPAY_TEST_KEY_SECRET (or the
                  live keys) as Worker secrets to enable checkout.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" type="button" onClick={() => setModal("upgrade")}>
                  <CreditCard /> {plan === "Pro" ? "Extend Pro" : "Upgrade to Pro"}
                </Button>
                <Button variant="outline" size="sm" type="button" onClick={() => setModal("upgrade")}>
                  <Crown /> View plans
                </Button>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Authentication</CardTitle>
              <CardDescription>You are signed in as {user.email}. Invoice data is stored per account and protected by BetterAuth.</CardDescription>
            </CardHeader>
            <CardContent>
              <Link className={cn(buttonVariants({ variant: "outline", size: "sm" }))} href="/login">
                Open sign-in <ExternalLink />
              </Link>
            </CardContent>
          </Card>
        </div>
      </form>
    );
  }


  function InvoiceForm() {
    const lastAutoFill = useRef<{ email: string; phone: string } | null>(null);

    const selectClient = (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.currentTarget.value.trim().toLowerCase();
      const match = clients.find((client) => client.name.trim().toLowerCase() === value) ?? null;
      const emailInput = document.getElementById("invoice-email") as HTMLInputElement | null;
      const phoneInput = document.getElementById("invoice-phone") as HTMLInputElement | null;
      if (!emailInput || !phoneInput) return;
      if (match) {
        emailInput.value = match.email;
        phoneInput.value = match.phone;
        lastAutoFill.current = { email: match.email, phone: match.phone };
        return;
      }
      const previous = lastAutoFill.current;
      if (previous) {
        if (emailInput.value === previous.email) emailInput.value = "";
        if (phoneInput.value === previous.phone) phoneInput.value = "";
        lastAutoFill.current = null;
      }
    };

    return (
      <form key={editingInvoice ?? "new-invoice"} onSubmit={(event) => void submitInvoice(event)} className="flex min-h-0 flex-1 flex-col">
        <div className="grid gap-3 overflow-y-auto px-4 py-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="invoice-client">Client name</Label>
            <Input
              id="invoice-client"
              name="client"
              list="invoice-client-options"
              defaultValue={activeInvoice?.client || ""}
              autoComplete="off"
              onChange={selectClient}
              required
              placeholder="e.g. Aditi Sharma"
              className="h-9 text-sm"
            />
            <datalist id="invoice-client-options">
              {clients.map((client) => (
                <option key={client.id} value={client.name}>
                  {client.company || client.email || client.phone}
                </option>
              ))}
            </datalist>
            <p className="text-muted-foreground text-[10px]">
              Saved clients appear as suggestions — selecting one fills the email and phone automatically.
            </p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="invoice-email">Client email</Label>
            <Input
              id="invoice-email"
              name="email"
              type="email"
              defaultValue={activeInvoice?.email || clients.find((client) => client.name === activeInvoice?.client)?.email || ""}
              placeholder="client@example.com"
              className="h-9 text-sm"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="invoice-phone">Client phone</Label>
            <Input
              id="invoice-phone"
              name="phone"
              type="tel"
              defaultValue={activeInvoice?.phone || clients.find((client) => client.name === activeInvoice?.client)?.phone || ""}
              placeholder="+91 98765 43210"
              className="h-9 text-sm"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="invoice-date">Invoice date</Label>
            <Input id="invoice-date" name="date" type="date" defaultValue={activeInvoice?.date || today} required className="h-9 text-sm" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="invoice-due">Due date</Label>
            <Input id="invoice-due" name="due" type="date" defaultValue={activeInvoice?.due || defaultDue} required className="h-9 text-sm" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="invoice-amount">Subtotal (₹)</Label>
            <Input
              id="invoice-amount"
              name="amount"
              type="number"
              min="1"
              step="1"
              defaultValue={activeInvoice?.amount ?? ""}
              required
              placeholder="25000"
              className="h-9 text-sm"
            />
          </div>
          <div className="grid gap-1.5">
            <Label>GST rate</Label>
            <Select name="tax" items={taxOptions} defaultValue={String(activeInvoice?.tax ?? settings.tax)}>
              <SelectTrigger className="h-9 w-full text-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                {taxOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Status</Label>
            <Select name="status" items={statusOptions} defaultValue={activeInvoice?.status ?? "Pending"}>
              <SelectTrigger className="w-full" aria-label="Invoice status"><SelectValue /></SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-[10px]">Pick Paid to save a fully paid invoice right away.</p>
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <Label htmlFor="invoice-description">Service or item</Label>
            <Input
              id="invoice-description"
              name="description"
              defaultValue={activeInvoice?.description || ""}
              required
              placeholder="e.g. Website design"
              className="h-9 text-sm"
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={closeModal} disabled={saving}>Cancel</Button>
          <Button type="submit" size="sm" disabled={saving}>
            <Check /> {saving ? "Saving…" : activeInvoice ? "Save changes" : "Create invoice"}
          </Button>
        </DialogFooter>
      </form>
    );
  }

  function ClientForm() {
    return (
      <form key={editingClient ?? "new-client"} onSubmit={(event) => void submitClient(event)} className="flex min-h-0 flex-1 flex-col">
        <div className="grid gap-3 overflow-y-auto px-4 py-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="client-name">Client name</Label>
            <Input id="client-name" name="name" defaultValue={activeClient?.name || ""} required placeholder="e.g. Aditi Sharma" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="client-company">Company</Label>
            <Input id="client-company" name="company" defaultValue={activeClient?.company || ""} placeholder="Business name" />
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <Label htmlFor="client-email">Email</Label>
            <Input id="client-email" name="email" type="email" defaultValue={activeClient?.email || ""} placeholder="hello@example.com" />
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <Label htmlFor="client-phone">Phone</Label>
            <Input id="client-phone" name="phone" type="tel" defaultValue={activeClient?.phone || ""} placeholder="+91 98765 43210" />
          </div>
          <p className="text-muted-foreground text-[10px] sm:col-span-2">Email and phone are both optional. Add one, both, or neither.</p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={closeModal} disabled={saving}>Cancel</Button>
          <Button type="submit" size="sm" disabled={saving}>
            {activeClient ? <Check /> : <Plus />} {saving ? "Saving…" : activeClient ? "Save changes" : "Add client"}
          </Button>
        </DialogFooter>
      </form>
    );
  }

  function UpgradePanel() {
    const remaining = billing.remaining;
    return (
      <>
        <div className="grid gap-3 overflow-y-auto px-4 py-4 sm:grid-cols-2">
          <div className={cn("border p-3", plan === "Free" ? "border-primary bg-primary/5" : "bg-background")}>
            <div className="flex items-center justify-between gap-2">
              <span className="bg-muted flex size-7 items-center justify-center text-[10px] font-semibold">F</span>
              {plan === "Free" && <Badge variant="outline">Current</Badge>}
            </div>
            <p className="mt-2 text-xs font-semibold">Free</p>
            <p className="text-muted-foreground text-[10px]">{billing.freeLimit} invoices per month</p>
            <div className="mt-3 flex items-center justify-between text-[10px]">
              <span className="text-muted-foreground">Used this month</span>
              <strong>
                {billing.used} / {billing.freeLimit}
              </strong>
            </div>
            <div className="bg-muted mt-1.5 h-1.5 w-full overflow-hidden">
              <div
                className={cn("h-full", billing.used >= billing.freeLimit ? "bg-destructive" : "bg-primary")}
                style={{ width: Math.min((billing.used / billing.freeLimit) * 100, 100) + "%" }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px]">
              <span className="text-muted-foreground">Price</span>
              <strong>{money(0)}</strong>
            </div>
          </div>
          <div className={cn("border p-3", plan === "Pro" ? "border-primary bg-primary/5" : "bg-background")}>
            <div className="flex items-center justify-between gap-2">
              <span className="bg-primary/10 text-primary flex size-7 items-center justify-center text-[10px] font-semibold">P</span>
              {plan === "Pro" ? <Badge variant="success">Active</Badge> : <Badge variant="outline">Popular</Badge>}
            </div>
            <p className="mt-2 text-xs font-semibold">Pro</p>
            <p className="text-muted-foreground text-[10px]">Unlimited invoices and priority support</p>
            <div className="mt-3 flex items-center justify-between text-[10px]">
              <span className="text-muted-foreground">Price</span>
              <strong>{money(billing.price)}<span className="text-muted-foreground font-normal"> / 30 days</span></strong>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px]">
              <span className="text-muted-foreground">Support</span>
              <strong>Priority</strong>
            </div>
            {plan === "Pro" && settings.planExpiresAt && (
              <p className="text-muted-foreground mt-2 text-[10px]">Active till {shortDate(settings.planExpiresAt)}. Paying again adds 30 days.</p>
            )}
          </div>
        </div>
        <div className="space-y-1.5 px-4 pb-1 text-[10px]">
          {remaining !== null && remaining > 0 && (
            <p className="text-muted-foreground">
              {remaining} of {billing.freeLimit} free invoices left this month. Upgrade anytime for unlimited invoicing.
            </p>
          )}
          {remaining === 0 && (
            <p className="text-destructive font-medium">
              Free limit reached. You cannot create another invoice this month until you upgrade (or the month resets).
            </p>
          )}
          {billing.configured ? (
            <p className="text-muted-foreground">
              Secure checkout through Razorpay accepts UPI, cards and netbanking. Your plan is activated only after the
              payment signature is verified on the server.
            </p>
          ) : (
            <p className="text-destructive">
              Razorpay keys are missing on the server, so checkout is disabled. Add RAZORPAY_TEST_KEY_ID and
              RAZORPAY_TEST_KEY_SECRET (or live keys) as Worker secrets.
            </p>
          )}
          {payError && <p className="text-destructive font-medium">{payError}</p>}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={closeModal}>
            Close
          </Button>
          <Button type="button" size="sm" disabled={paying || !billing.configured} onClick={() => void startCheckout()}>
            <CreditCard />
            {paying
              ? "Opening checkout…"
              : plan === "Pro"
                ? "Extend 30 days · " + money(billing.price)
                : "Pay " + money(billing.price) + " · Go Pro"}
          </Button>
        </DialogFooter>
      </>
    );
  }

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
        status: String(form.get("status") || "Pending") as InvoiceStatus,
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
      closeModal();
      setPage("invoices");
      notify(editing ? "Invoice " + editing.number + " updated." : "Invoice created and saved.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      if (errorCode(error) === "plan_limit") {
        setModal("upgrade");
        setPayError("");
        void reload().catch(() => undefined);
      }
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
      closeModal();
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
