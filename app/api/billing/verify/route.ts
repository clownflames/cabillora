import { ApiError, jsonError, readJson } from "@/lib/http";
import { requireRequestUser } from "@/lib/session";
import { PRO_PRICE_PAISE, activatePro, fetchRazorpayOrder, verifyPaymentSignature } from "@/lib/billing";

export const dynamic = "force-dynamic";

function readField(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  if (typeof value !== "string" || !value.trim()) throw new ApiError(400, "Missing payment field: " + key + ".");
  return value.trim();
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const body = (await readJson(request)) as Record<string, unknown>;
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new ApiError(400, "Send a JSON object.");
    const orderId = readField(body, "razorpay_order_id");
    const paymentId = readField(body, "razorpay_payment_id");
    const signature = readField(body, "razorpay_signature");
    await verifyPaymentSignature(orderId, paymentId, signature);
    const order = await fetchRazorpayOrder(orderId);
    if (order.notes?.userId !== user.id) throw new ApiError(400, "This payment belongs to a different account.");
    if (Number(order.amount) !== PRO_PRICE_PAISE || order.currency !== "INR") {
      throw new ApiError(400, "The payment amount does not match the Pro plan price.");
    }
    await activatePro(user.id, paymentId);
    return Response.json({ ok: true, plan: "Pro", paymentId });
  } catch (error) {
    return jsonError(error);
  }
}
