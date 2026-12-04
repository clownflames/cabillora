import { and, count, desc, eq, gte, like } from "drizzle-orm";
import { db } from "@/db";
import { businessSettings, clients, invoices } from "@/db/schema";
import { user as authUser } from "@/db/auth-schema";
import {
  defaultSettings,
  invoiceStatuses,
  type BusinessSettings,
  type Client,
  type Invoice,
  type InvoiceStatus,
  type Workspace,
} from "@/lib/invoice";
import { cacheDelete, cacheGet, cacheKeys, cacheSet } from "@/lib/cache";
import { ApiError } from "@/lib/http";
import {
  FREE_INVOICE_LIMIT,
  PRO_PRICE_RUPEES,
  effectivePlan,
  isRazorpayConfigured,
} from "@/lib/billing";

export type SessionUser = { id: string; name: string; email: string };
export type PublicInvoice = { invoice: Invoice; settings: BusinessSettings };

const PUBLIC_INVOICE_CACHE_TTL_SECONDS = 180;
const SETTINGS_CACHE_TTL_SECONDS = 30;

type InvoiceRow = typeof invoices.$inferSelect;
type ClientRow = typeof clients.$inferSelect;
type SettingsRow = typeof businessSettings.$inferSelect;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

function toInvoice(row: InvoiceRow): Invoice {
  return {
    id: row.id,
    number: row.number,
    token: row.publicToken,
    clientId: row.clientId,
    client: row.clientName,
    email: row.clientEmail,
 phone: row.clientPhone,
    description: row.description,
    date: row.issueDate,
    due: row.dueDate,
    amount: row.amount,
    tax: row.taxRate,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

function toSettings(row: SettingsRow): BusinessSettings {
  return {
    name: row.name,
    email: row.email,
    phone: row.phone,
    gstin: row.gstin,
    address: row.address,
    logoUrl: row.logoUrl,
    dueDays: row.dueDays,
    tax: row.taxRate,
    prefix: row.prefix,
    upiId: row.upiId,
    remindersEnabled: row.remindersEnabled,
    plan: effectivePlan(row.plan, row.planExpiresAt),
    planExpiresAt: row.planExpiresAt ? row.planExpiresAt.toISOString() : null,
  };
}

function toClients(rows: ClientRow[], invoiceRows: InvoiceRow[]): Client[] {
  return rows.map((row) => {
    const related = invoiceRows.filter(
      (invoice) =>
        invoice.clientId === row.id ||
        (!invoice.clientId &&
 ((invoice.clientEmail && invoice.clientEmail.toLowerCase() === row.email.toLowerCase()) ||
 (invoice.clientPhone && row.phone && invoice.clientPhone === row.phone))),
    );
    return {
      id: row.id,
      name: row.name,
      company: row.company,
      email: row.email,
      billed: related.reduce(
        (total, invoice) =>
          total + invoice.amount + Math.round((invoice.amount * invoice.taxRate) / 100),
        0,
      ),
      phone: row.phone,
 invoices: related.length,
    };
  });
}

function readObject(payload: unknown): Record<string, unknown> {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new ApiError(400, "Send a JSON object in the request body.");
  }
  return payload as Record<string, unknown>;
}

function readString(value: unknown, field: string, max = 200): string {
  if (typeof value !== "string") throw new ApiError(400, `${field} must be text.`);
  const trimmed = value.trim();
  if (!trimmed) throw new ApiError(400, `${field} is required.`);
  if (trimmed.length > max) throw new ApiError(400, `${field} is too long.`);
  return trimmed;
}

function readEmail(value: unknown, optional = true): string {
  if (value === undefined || value === null || value === "") {
    if (optional) return "";
    throw new ApiError(400, "Client email is required.");
  }
  if (typeof value !== "string") throw new ApiError(400, "Email must be text.");
  const trimmed = value.trim().toLowerCase();
  if (!emailPattern.test(trimmed)) throw new ApiError(400, "Enter a valid email address.");
  return trimmed;
}

function readPhone(value: unknown, optional = true): string {
 if (value === undefined || value === null || value === "") {
 if (optional) return "";
 throw new ApiError(400, "Phone number is required.");
 }
 if (typeof value !== "string") throw new ApiError(400, "Phone number must be text.");
 const trimmed = value.trim().replace(/\s+/g, " ");
 if (!/^\+?[0-9][0-9 ()\-]{4,19}$/.test(trimmed)) throw new ApiError(400, "Enter a valid phone number.");
 return trimmed;
}

function readDate(value: unknown, field: string): string {
  if (typeof value !== "string" || !datePattern.test(value) || Number.isNaN(Date.parse(value))) {
    throw new ApiError(400, `${field} must be a valid date.`);
  }
  return value;
}

function readStatus(value: unknown): InvoiceStatus {
  if (typeof value !== "string" || !(invoiceStatuses as string[]).includes(value)) {
    throw new ApiError(400, "Choose a valid invoice status.");
  }
  return value as InvoiceStatus;
}

function readAmount(value: unknown): number {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError(400, "Amount must be greater than zero.");
  }
  return Math.round(amount);
}

function readTax(value: unknown): number {
  const tax = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
    throw new ApiError(400, "GST rate must be between 0 and 100.");
  }
  return Math.round(tax);
}

export type InvoiceInput = {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  description: string;
  issueDate: string;
  dueDate: string;
  amount: number;
  taxRate: number;
  status: InvoiceStatus;
};

function parseInvoiceFields(payload: unknown, partial: boolean): Partial<InvoiceInput> {
  const body = readObject(payload);
  const result: Partial<InvoiceInput> = {};
  const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);

  if (!partial || has("clientName")) result.clientName = readString(body.clientName, "Client name", 120);
  if (!partial || has("clientEmail")) result.clientEmail = readEmail(body.clientEmail);
 if (!partial || has("clientPhone")) result.clientPhone = readPhone(body.clientPhone);
  if (!partial || has("description")) result.description = readString(body.description, "Description", 240);
  if (!partial || has("issueDate")) result.issueDate = readDate(body.issueDate, "Invoice date");
  if (!partial || has("dueDate")) result.dueDate = readDate(body.dueDate, "Due date");
  if (!partial || has("amount")) result.amount = readAmount(body.amount);
  if (!partial || has("taxRate")) result.taxRate = readTax(body.taxRate);
  if (!partial || has("status")) result.status = has("status") ? readStatus(body.status) : "Pending";

  return result;
}

export async function getOrCreateSettings(user: SessionUser): Promise<BusinessSettings> {
  const cacheKey = cacheKeys.settings(user.id);
  const cached = await cacheGet<BusinessSettings>(cacheKey);
  if (cached) return cached;

  const rows = await db
    .select()
    .from(businessSettings)
    .where(eq(businessSettings.userId, user.id))
    .limit(1);
  if (rows[0]) {
    const settings = toSettings(rows[0]);
    await cacheSet(cacheKey, settings, SETTINGS_CACHE_TTL_SECONDS);
    return settings;
  }

  const defaults = defaultSettings(user.name, user.email);
  await db
    .insert(businessSettings)
    .values({
      userId: user.id,
      name: defaults.name,
      email: defaults.email,
      phone: defaults.phone,
      gstin: defaults.gstin,
      address: defaults.address,
      dueDays: defaults.dueDays,
      taxRate: defaults.tax,
      prefix: defaults.prefix,
      upiId: defaults.upiId,
      remindersEnabled: defaults.remindersEnabled,
    })
    .onConflictDoNothing();
  await cacheSet(cacheKey, defaults, SETTINGS_CACHE_TTL_SECONDS);
  return defaults;
}

function monthStart(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export async function countInvoicesThisMonth(userId: string): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(invoices)
    .where(and(eq(invoices.userId, userId), gte(invoices.createdAt, monthStart())));
  return Number(rows[0]?.value ?? 0);
}

export async function getWorkspace(user: SessionUser): Promise<Workspace> {
  const [invoiceRows, clientRows, settings, used] = await Promise.all([
    db.select().from(invoices).where(eq(invoices.userId, user.id)).orderBy(desc(invoices.createdAt)),
    db.select().from(clients).where(eq(clients.userId, user.id)).orderBy(clients.name),
    getOrCreateSettings(user),
    countInvoicesThisMonth(user.id),
  ]);

  return {
    invoices: invoiceRows.map(toInvoice),
    clients: toClients(clientRows, invoiceRows),
    settings,
    billing: {
      price: PRO_PRICE_RUPEES,
      currency: "INR",
      freeLimit: FREE_INVOICE_LIMIT,
      used,
      remaining: settings.plan === "Pro" ? null : Math.max(FREE_INVOICE_LIMIT - used, 0),
      configured: isRazorpayConfigured(),
    },
    user: { name: user.name, email: user.email },
  };
}

export async function getPublicInvoice(token: string): Promise<PublicInvoice | null> {
  if (!token) return null;
  const cacheKey = cacheKeys.publicInvoice(token);
  const cached = await cacheGet<PublicInvoice>(cacheKey);
  if (cached) return cached;
  const rows = await db
    .select({
      invoice: invoices,
      settings: businessSettings,
      ownerName: authUser.name,
      ownerEmail: authUser.email,
    })
    .from(invoices)
    .leftJoin(businessSettings, eq(invoices.userId, businessSettings.userId))
    .leftJoin(authUser, eq(invoices.userId, authUser.id))
    .where(eq(invoices.publicToken, token))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  const data: PublicInvoice = {
    invoice: toInvoice(row.invoice),
    settings: row.settings
      ? toSettings(row.settings)
      : defaultSettings(row.ownerName ?? "", row.ownerEmail ?? ""),
  };
  await cacheSet(cacheKey, data, PUBLIC_INVOICE_CACHE_TTL_SECONDS);
  return data;
}

export async function invalidatePublicInvoice(token: string): Promise<void> {
  await cacheDelete([cacheKeys.publicInvoice(token)]);
}

export async function invalidateSettingsCache(userId: string): Promise<void> {
  await cacheDelete([cacheKeys.settings(userId)]);
}

export async function invalidatePublicInvoicesForUser(userId: string): Promise<void> {
  try {
    const rows = await db
      .select({ token: invoices.publicToken })
      .from(invoices)
      .where(eq(invoices.userId, userId));
    await cacheDelete(rows.map((row) => cacheKeys.publicInvoice(row.token)));
  } catch {
    // Cache invalidation must never block a successful database write.
  }
}

async function resolveClientId(
 userId: string,
 name: string,
 email: string,
 phone: string,
): Promise<string | null> {
 const normalizedEmail = email.trim().toLowerCase();
 const normalizedPhone = phone.trim();
 const match = normalizedEmail
 ? eq(clients.email, normalizedEmail)
 : normalizedPhone
 ? eq(clients.phone, normalizedPhone)
 : eq(clients.name, name);
 const existing = await db
 .select()
 .from(clients)
 .where(and(eq(clients.userId, userId), match))
 .limit(1);
 if (existing[0]) {
 const nextName = existing[0].name === name ? existing[0].name : name;
 const nextPhone = existing[0].phone || normalizedPhone;
 if (nextName !== existing[0].name || nextPhone !== existing[0].phone) {
 await db
 .update(clients)
 .set({ name: nextName, phone: nextPhone })
 .where(eq(clients.id, existing[0].id));
 }
 return existing[0].id;
 }
 const id = crypto.randomUUID();
 await db
 .insert(clients)
 .values({
 id,
 userId,
 name,
 company: name,
 email: normalizedEmail,
 phone: normalizedPhone,
 })
 .onConflictDoNothing();
 const created = await db
 .select({ id: clients.id })
 .from(clients)
 .where(and(eq(clients.userId, userId), match))
 .limit(1);
 return created[0]?.id ?? id;
}

async function nextInvoiceNumber(userId: string, prefix: string, issueDate: string): Promise<string> {
  const year = new Date(`${issueDate}T00:00:00`).getFullYear();
  const head = `${prefix}-${year}-`;
  const rows = await db
    .select({ number: invoices.number })
    .from(invoices)
    .where(and(eq(invoices.userId, userId), like(invoices.number, `${head}%`)));
  const last = rows.reduce((max, row) => {
    const value = Number(row.number.slice(head.length));
    return Number.isFinite(value) ? Math.max(max, value) : max;
  }, 0);
  return `${head}${String(last + 1).padStart(3, "0")}`;
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { code?: string; message?: string };
  return candidate.code === "23505" || Boolean(candidate.message?.includes("duplicate key"));
}

export async function createInvoice(user: SessionUser, payload: unknown): Promise<Invoice> {
  const input = parseInvoiceFields(payload, false) as InvoiceInput;
  if (input.dueDate < input.issueDate) {
    throw new ApiError(400, "The due date cannot be before the invoice date.");
  }
  const settings = await getOrCreateSettings(user);
  if (settings.plan !== "Pro" && (await countInvoicesThisMonth(user.id)) >= FREE_INVOICE_LIMIT) {
    throw new ApiError(
      403,
      "You have used all " + FREE_INVOICE_LIMIT + " invoices on the Free plan this month. Upgrade to Pro for unlimited invoices.",
      "plan_limit",
    );
  }
  const clientId = await resolveClientId(user.id, input.clientName, input.clientEmail, input.clientPhone);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const number = await nextInvoiceNumber(user.id, settings.prefix, input.issueDate);
    try {
      const rows = await db
        .insert(invoices)
        .values({
          id: crypto.randomUUID(),
          publicToken: crypto.randomUUID().replaceAll("-", ""),
          number,
          userId: user.id,
          clientId,
          clientName: input.clientName,
          clientEmail: input.clientEmail,
          clientPhone: input.clientPhone,
          description: input.description,
          issueDate: input.issueDate,
          dueDate: input.dueDate,
          amount: input.amount,
          taxRate: input.taxRate,
          status: input.status,
        })
        .returning();
      return toInvoice(rows[0]);
    } catch (error) {
      if (!isUniqueViolation(error) || attempt === 2) throw error;
    }
  }
  throw new ApiError(500, "Could not generate an invoice number. Please try again.");
}

export async function updateInvoice(
  user: SessionUser,
  invoiceId: string,
  payload: unknown,
): Promise<Invoice> {
  const existing = await db
    .select()
    .from(invoices)
    .where(and(eq(invoices.id, invoiceId), eq(invoices.userId, user.id)))
    .limit(1);
  if (!existing[0]) throw new ApiError(404, "Invoice not found.");

  const current = existing[0];
  const patch = parseInvoiceFields(payload, true);
  const clientName = patch.clientName ?? current.clientName;
  const clientEmail = patch.clientEmail ?? current.clientEmail;
  const clientPhone = patch.clientPhone ?? current.clientPhone;
  const issueDate = patch.issueDate ?? current.issueDate;
  const dueDate = patch.dueDate ?? current.dueDate;
  if (dueDate < issueDate) throw new ApiError(400, "The due date cannot be before the invoice date.");

  const clientId = await resolveClientId(user.id, clientName, clientEmail, clientPhone);
  const rows = await db
    .update(invoices)
    .set({
      clientId,
      clientName,
      clientEmail,
      clientPhone,
      description: patch.description ?? current.description,
      issueDate,
      dueDate,
      amount: patch.amount ?? current.amount,
      taxRate: patch.taxRate ?? current.taxRate,
      status: patch.status ?? current.status,
    })
    .where(and(eq(invoices.id, invoiceId), eq(invoices.userId, user.id)))
    .returning();
  await invalidatePublicInvoice(current.publicToken);
  return toInvoice(rows[0]);
}

export async function deleteInvoice(user: SessionUser, invoiceId: string): Promise<void> {
  const rows = await db
    .delete(invoices)
    .where(and(eq(invoices.id, invoiceId), eq(invoices.userId, user.id)))
    .returning({ id: invoices.id, token: invoices.publicToken });
  if (!rows[0]) throw new ApiError(404, "Invoice not found.");
  await invalidatePublicInvoice(rows[0].token);
}

function parseClientFields(payload: unknown, partial: boolean) {
  const body = readObject(payload);
  const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);
  const result: { name?: string; company?: string; email?: string; phone?: string } = {};
  if (!partial || has("name")) result.name = readString(body.name, "Client name", 120);
  if (!partial || has("company")) {
    result.company =
      body.company === undefined || body.company === null || body.company === ""
        ? ""
        : readString(body.company, "Company", 120);
  }
  if (!partial || has("email")) result.email = readEmail(body.email);
  if (!partial || has("phone")) result.phone = readPhone(body.phone);
  return result;
}

export async function createClient(user: SessionUser, payload: unknown): Promise<Client> {
  const input = parseClientFields(payload, false) as { name: string; company: string; email: string; phone: string };
  const id = crypto.randomUUID();
  try {
    const rows = await db
      .insert(clients)
      .values({
        id,
        userId: user.id,
        name: input.name,
        company: input.company || input.name,
        email: input.email,
        phone: input.phone,
      })
      .returning();
    return {
      id: rows[0].id,
      name: rows[0].name,
      company: rows[0].company,
      email: rows[0].email,
      phone: rows[0].phone,
      billed: 0,
      invoices: 0,
    };
  } catch (error) {
    if (isUniqueViolation(error)) throw new ApiError(409, "A client with that email already exists.");
    throw error;
  }
}

export async function updateClient(
  user: SessionUser,
  clientId: string,
  payload: unknown,
): Promise<Client> {
  const existing = await db
    .select()
    .from(clients)
    .where(and(eq(clients.id, clientId), eq(clients.userId, user.id)))
    .limit(1);
  if (!existing[0]) throw new ApiError(404, "Client not found.");

  const patch = parseClientFields(payload, true);
  const nextEmail = patch.email ?? existing[0].email;
  const nextPhone = patch.phone ?? existing[0].phone;
  const nextName = patch.name ?? existing[0].name;
  try {
    const rows = await db
      .update(clients)
      .set({
        name: nextName,
        company: patch.company ?? existing[0].company,
        email: nextEmail,
        phone: nextPhone,
      })
      .where(and(eq(clients.id, clientId), eq(clients.userId, user.id)))
      .returning();

    await db
      .update(invoices)
      .set({ clientName: nextName, clientEmail: nextEmail, clientPhone: nextPhone })
      .where(and(eq(invoices.clientId, clientId), eq(invoices.userId, user.id)));
    await invalidatePublicInvoicesForUser(user.id);

    return {
      id: rows[0].id,
      name: rows[0].name,
      company: rows[0].company,
      email: rows[0].email,
      phone: rows[0].phone,
      billed: 0,
      invoices: 0,
    };
  } catch (error) {
    if (isUniqueViolation(error)) throw new ApiError(409, "A client with that email already exists.");
    throw error;
  }
}

export async function deleteClient(user: SessionUser, clientId: string): Promise<void> {
  const rows = await db
    .delete(clients)
    .where(and(eq(clients.id, clientId), eq(clients.userId, user.id)))
    .returning({ id: clients.id });
  if (!rows[0]) throw new ApiError(404, "Client not found.");
}

export async function updateSettings(
  user: SessionUser,
  payload: unknown,
): Promise<BusinessSettings> {
  const body = readObject(payload);
  const current = await getOrCreateSettings(user);
  const readOptional = (key: keyof BusinessSettings, value: unknown) =>
    value === undefined ? current[key] : value;

  const name = String(readOptional("name", body.name) ?? "").trim();
  if (!name) throw new ApiError(400, "Business name is required.");

  const emailRaw = String(readOptional("email", body.email) ?? "").trim();
  const email = emailRaw ? emailRaw.toLowerCase() : "";
  if (email && !emailPattern.test(email)) throw new ApiError(400, "Enter a valid business email.");

  const dueDaysValue = Number(readOptional("dueDays", body.dueDays));
  if (![7, 15, 30].includes(dueDaysValue)) throw new ApiError(400, "Payment terms must be 7, 15 or 30 days.");

  const tax = Number(readOptional("tax", body.tax));
  if (!Number.isFinite(tax) || tax < 0 || tax > 100) throw new ApiError(400, "Default GST must be between 0 and 100.");

  const prefix =
    String(readOptional("prefix", body.prefix) ?? "INV")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, "")
      .slice(0, 10) || "INV";

  const logoUrl = String(readOptional("logoUrl", body.logoUrl) ?? "").trim();
  if (logoUrl && !/^https?:\/\//i.test(logoUrl)) {
    throw new ApiError(400, "Logo URL must start with http:// or https://.");
  }
  if (logoUrl.length > 500) throw new ApiError(400, "Logo URL is too long.");

  const remindersEnabled =
    typeof body.remindersEnabled === "boolean"
      ? body.remindersEnabled
      : typeof body.remindersEnabled === "string"
        ? body.remindersEnabled === "true"
        : current.remindersEnabled;

  const rows = await db
    .update(businessSettings)
    .set({
      name,
      email,
      phone: String(readOptional("phone", body.phone) ?? "").trim(),
      gstin: String(readOptional("gstin", body.gstin) ?? "").trim(),
      address: String(readOptional("address", body.address) ?? "").trim(),
      logoUrl,
      dueDays: dueDaysValue,
      taxRate: Math.round(tax),
      prefix,
      upiId: String(readOptional("upiId", body.upiId) ?? "").trim(),
      remindersEnabled,
    })
    .where(eq(businessSettings.userId, user.id))
    .returning();

  if (!rows[0]) throw new ApiError(404, "Settings not found.");
  await invalidateSettingsCache(user.id);
  await invalidatePublicInvoicesForUser(user.id);
  return toSettings(rows[0]);
}
