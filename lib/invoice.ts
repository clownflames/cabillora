export type InvoiceStatus = "Paid" | "Pending" | "Overdue" | "Draft";

export const invoiceStatuses: InvoiceStatus[] = ["Paid", "Pending", "Overdue", "Draft"];

export type Invoice = {
  id: string;
  number: string;
  token: string;
  clientId: string | null;
  client: string;
  email: string;
  phone: string;
 description: string;
  date: string;
  due: string;
  amount: number;
  tax: number;
  status: InvoiceStatus;
  createdAt: string;
};

export type Client = {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
 billed: number;
  invoices: number;
};

export type Plan = "Free" | "Pro";

export type Billing = {
  price: number;
  currency: "INR";
  freeLimit: number;
  used: number;
  remaining: number | null;
  configured: boolean;
};

export type BusinessSettings = {
  name: string;
  email: string;
  phone: string;
  gstin: string;
  address: string;
  logoUrl: string;
  dueDays: number;
  tax: number;
  prefix: string;
  upiId: string;
  remindersEnabled: boolean;
  plan: Plan;
  planExpiresAt: string | null;
};

export type Workspace = {
  invoices: Invoice[];
  clients: Client[];
  settings: BusinessSettings;
  billing: Billing;
  user: { name: string; email: string };
};

export const defaultSettings = (name = "", email = ""): BusinessSettings => ({
  name,
  email,
  phone: "",
  gstin: "",
  address: "",
  logoUrl: "",
  dueDays: 7,
  tax: 18,
  prefix: "INV",
  upiId: "",
  remindersEnabled: true,
  plan: "Free",
  planExpiresAt: null,
});

export const invoiceTotal = (invoice: Pick<Invoice, "amount" | "tax">) =>
  invoice.amount + Math.round((invoice.amount * invoice.tax) / 100);

export const invoiceContact = (invoice: Pick<Invoice, "email" | "phone">) =>
 invoice.email || invoice.phone || "No contact added";

export const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

export const niceDate = (value: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return typeof value === "string" && (invoiceStatuses as string[]).includes(value);
}
