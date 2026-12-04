import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businessSettings } from "@/db/schema";
import { cacheDelete, cacheKeys } from "@/lib/cache";
import { ApiError } from "@/lib/http";

export const FREE_INVOICE_LIMIT = 10;
export const PRO_PRICE_RUPEES = 499;
export const PRO_PRICE_PAISE = PRO_PRICE_RUPEES * 100;
export const PRO_PLAN_DAYS = 30;

export type Plan = "Free" | "Pro";

export function effectivePlan(plan: string, expiresAt: Date | null): Plan {
  if (plan !== "Pro") return "Free";
  if (!expiresAt) return "Pro";
  return expiresAt.getTime() > Date.now() ? "Pro" : "Free";
}

type RazorpayKeys = {
  mode: "test" | "live";
  keyId: string;
  keySecret: string;
  webhookSecret: string;
};

function readKeys(): RazorpayKeys {
  const rawMode = (process.env.RAZORPAY_MODE || "").trim().toLowerCase();
  const testId = (process.env.RAZORPAY_TEST_KEY_ID || "").trim();
  const testSecret = (process.env.RAZORPAY_TEST_KEY_SECRET || "").trim();
  const liveId = (process.env.RAZORPAY_LIVE_KEY_ID || "").trim();
  const liveSecret = (process.env.RAZORPAY_LIVE_KEY_SECRET || "").trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim();
  const wantsLive = rawMode === "live" || rawMode === "prod" || rawMode === "production";
  const prefer = wantsLive
    ? { mode: "live" as const, keyId: liveId, keySecret: liveSecret }
    : { mode: "test" as const, keyId: testId, keySecret: testSecret };
  if (prefer.keyId && prefer.keySecret) return { ...prefer, webhookSecret };
  const fallback = wantsLive
    ? { mode: "test" as const, keyId: testId, keySecret: testSecret }
    : { mode: "live" as const, keyId: liveId, keySecret: liveSecret };
  return { ...fallback, webhookSecret };
}

export function isRazorpayConfigured(): boolean {
  const keys = readKeys();
  return Boolean(keys.keyId && keys.keySecret);
}

export function getRazorpayConfig(): RazorpayKeys {
  const keys = readKeys();
  if (!keys.keyId || !keys.keySecret) {
    throw new ApiError(
      503,
      "Razorpay is not configured on the server. Add RAZORPAY_TEST_KEY_ID and RAZORPAY_TEST_KEY_SECRET (or the live keys) as Worker secrets, then try again.",
      "billing_not_configured",
    );
  }
  return keys;
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return toHex(signature);
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
): Promise<void> {
  const { keySecret } = getRazorpayConfig();
  const expected = await hmacSha256Hex(keySecret, orderId + "|" + paymentId);
  if (!safeEqual(expected, signature.trim().toLowerCase())) {
    throw new ApiError(400, "Payment signature verification failed. No plan change was made.", "payment_signature");
  }
}

export async function verifyWebhookSignature(rawBody: string, signature: string | null): Promise<void> {
  const { webhookSecret } = readKeys();
  if (!webhookSecret) {
    throw new ApiError(
      503,
      "Razorpay webhooks are not configured. Add RAZORPAY_WEBHOOK_SECRET as a Worker secret.",
      "billing_not_configured",
    );
  }
  if (!signature) throw new ApiError(400, "Missing Razorpay webhook signature.");
  const expected = await hmacSha256Hex(webhookSecret, rawBody);
  if (!safeEqual(expected, signature.trim().toLowerCase())) {
    throw new ApiError(400, "Invalid Razorpay webhook signature.");
  }
}

type RazorpayOrder = {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
  status?: string;
  notes?: Record<string, string>;
};

type RazorpayErrorBody = { error?: { description?: string; reason?: string } };

async function razorpayRequest<T>(path: string, method: string, body?: string): Promise<T> {
  const { keyId, keySecret } = getRazorpayConfig();
  const response = await fetch("https://api.razorpay.com" + path, {
    method,
    headers: {
      authorization: "Basic " + btoa(keyId + ":" + keySecret),
      "content-type": "application/json",
    },
    body,
  });
  const text = await response.text();
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const detail = (payload as RazorpayErrorBody | null)?.error;
    const message = detail?.description || detail?.reason || "Razorpay rejected the request.";
    throw new ApiError(502, "Razorpay: " + message, "razorpay_error");
  }
  return payload as T;
}

export async function createRazorpayOrder(user: { id: string; name: string; email: string }) {
  const receipt = "rcpt_" + crypto.randomUUID().replaceAll("-", "").slice(0, 16);
  const order = await razorpayRequest<RazorpayOrder>(
    "/v1/orders",
    "POST",
    JSON.stringify({
      amount: PRO_PRICE_PAISE,
      currency: "INR",
      receipt,
      notes: { userId: user.id, plan: "Pro", customer: user.email || user.name },
    }),
  );
  const { keyId, mode } = getRazorpayConfig();
  return { orderId: order.id, amount: order.amount, currency: order.currency, keyId, mode };
}

export async function fetchRazorpayOrder(orderId: string): Promise<RazorpayOrder> {
  return razorpayRequest<RazorpayOrder>("/v1/orders/" + encodeURIComponent(orderId), "GET");
}

export async function activatePro(userId: string, paymentId: string): Promise<void> {
  const rows = await db
    .select()
    .from(businessSettings)
    .where(eq(businessSettings.userId, userId))
    .limit(1);
  const current = rows[0];
  if (!current) throw new ApiError(404, "Set up your workspace before upgrading.");
  if (current.razorpayPaymentId === paymentId) return;
  const now = new Date();
  const base =
    current.plan === "Pro" && current.planExpiresAt && current.planExpiresAt.getTime() > now.getTime()
      ? current.planExpiresAt
      : now;
  const until = new Date(base.getTime() + PRO_PLAN_DAYS * 24 * 60 * 60 * 1000);
  await db
    .update(businessSettings)
    .set({ plan: "Pro", planExpiresAt: until, razorpayPaymentId: paymentId })
    .where(eq(businessSettings.userId, userId));
  await cacheDelete([cacheKeys.settings(userId)]);
}
