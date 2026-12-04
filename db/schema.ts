import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm/_relations";
import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

export type InvoiceStatus = "Draft" | "Pending" | "Paid" | "Overdue";

export const businessSettings = pgTable("business_settings", {
  userId: text("user_id")
    .primaryKey()
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull().default(""),
  email: text("email").notNull().default(""),
  phone: text("phone").notNull().default(""),
  gstin: text("gstin").notNull().default(""),
  address: text("address").notNull().default(""),
  logoUrl: text("logo_url").notNull().default(""),
  dueDays: integer("due_days").notNull().default(7),
  taxRate: integer("tax_rate").notNull().default(18),
  prefix: text("prefix").notNull().default("INV"),
  upiId: text("upi_id").notNull().default(""),
  remindersEnabled: boolean("reminders_enabled").notNull().default(true),
  plan: text("plan").notNull().default("Free"),
  planExpiresAt: timestamp("plan_expires_at", { withTimezone: true }),
  razorpayPaymentId: text("razorpay_payment_id").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});

export const clients = pgTable(
  "clients",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    company: text("company").notNull().default(""),
 phone: text("phone").notNull().default(""),
    email: text("email").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("clients_userId_idx").on(table.userId),
    uniqueIndex("clients_userId_email_uq")
 .on(table.userId, table.email)
 .where(sql`${table.email} <> ''`),
  ],
);

export const invoices = pgTable(
  "invoices",
  {
    id: text("id").primaryKey(),
    publicToken: text("public_token").notNull().unique(),
    number: text("number").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    clientId: text("client_id").references(() => clients.id, { onDelete: "set null" }),
    clientName: text("client_name").notNull(),
    clientEmail: text("client_email").notNull().default(""),
 clientPhone: text("client_phone").notNull().default(""),
    description: text("description").notNull(),
    issueDate: date("issue_date", { mode: "string" }).notNull(),
    dueDate: date("due_date", { mode: "string" }).notNull(),
    amount: integer("amount").notNull(),
    taxRate: integer("tax_rate").notNull().default(0),
    status: text("status").$type<InvoiceStatus>().notNull().default("Pending"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("invoices_userId_idx").on(table.userId),
    index("invoices_publicToken_idx").on(table.publicToken),
    uniqueIndex("invoices_userId_number_uq").on(table.userId, table.number),
  ],
);

export const clientRelations = relations(clients, ({ many }) => ({
  invoices: many(invoices),
}));

export const invoiceRelations = relations(invoices, ({ one }) => ({
  client: one(clients, {
    fields: [invoices.clientId],
    references: [clients.id],
  }),
}));
