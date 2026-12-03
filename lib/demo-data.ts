export type InvoiceStatus = "Paid" | "Pending" | "Overdue" | "Draft";

export type Invoice = {
  id: string;
  client: string;
  email: string;
  description: string;
  date: string;
  due: string;
  amount: number;
  tax: number;
  status: InvoiceStatus;
};

export type Client = {
  name: string;
  company: string;
  email: string;
  billed: number;
  invoices: number;
};

export const initialInvoices: Invoice[] = [
  { id: "INV-2025-048", client: "Aditi Sharma", email: "aditi@design.co", description: "Brand identity design", date: "2025-06-12", due: "2025-06-19", amount: 24800, tax: 18, status: "Paid" },
  { id: "INV-2025-047", client: "Rohan Mehta", email: "rohan@mehta.in", description: "Website redesign — phase 2", date: "2025-06-10", due: "2025-06-17", amount: 42500, tax: 18, status: "Overdue" },
  { id: "INV-2025-046", client: "Neha Kapoor", email: "neha@nkwellness.in", description: "Social media content", date: "2025-06-08", due: "2025-06-22", amount: 12000, tax: 18, status: "Pending" },
  { id: "INV-2025-045", client: "Kabir Malhotra", email: "kabir@mf.co", description: "Packaging design", date: "2025-06-04", due: "2025-06-11", amount: 18500, tax: 18, status: "Paid" },
  { id: "INV-2025-044", client: "Ishita Rao", email: "ishita@rao.in", description: "Interior concept consultation", date: "2025-06-01", due: "2025-06-15", amount: 32000, tax: 18, status: "Pending" },
  { id: "INV-2025-043", client: "Dev Arora", email: "dev@arora.tech", description: "Product illustrations", date: "2025-05-28", due: "2025-06-04", amount: 15000, tax: 18, status: "Overdue" },
  { id: "INV-2025-042", client: "Aditi Sharma", email: "aditi@design.co", description: "Brand guidelines", date: "2025-05-24", due: "2025-05-31", amount: 36000, tax: 18, status: "Paid" },
  { id: "INV-2025-041", client: "Rohan Mehta", email: "rohan@mehta.in", description: "Discovery & strategy", date: "2025-05-20", due: "2025-05-27", amount: 28000, tax: 18, status: "Paid" },
];

export const initialClients: Client[] = [
  { name: "Aditi Sharma", company: "Aditi Design Co.", email: "aditi@design.co", billed: 84500, invoices: 6 },
  { name: "Rohan Mehta", company: "Mehta & Sons", email: "rohan@mehta.in", billed: 126000, invoices: 8 },
  { name: "Neha Kapoor", company: "NK Wellness", email: "neha@nkwellness.in", billed: 42000, invoices: 3 },
  { name: "Kabir Malhotra", company: "Malhotra Foods", email: "kabir@mf.co", billed: 56000, invoices: 4 },
  { name: "Ishita Rao", company: "Rao Interiors", email: "ishita@rao.in", billed: 91500, invoices: 5 },
  { name: "Dev Arora", company: "Arora Tech", email: "dev@arora.tech", billed: 38000, invoices: 2 },
];

export const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

export const niceDate = (value: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`));

export const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
