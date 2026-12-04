import { jsonError } from "@/lib/http";
import { PRO_PRICE_PAISE, activatePro, fetchRazorpayOrder, verifyWebhookSignature } from "@/lib/billing";

export const dynamic = "force-dynamic";

type Entity = {
  id?: string;
  order_id?: string;
  amount?: number;
  currency?: string;
  notes?: Record<string, string>;
};

type WebhookBody = {
  event?: string;
  payload?: { payment?: { entity?: Entity }; order?: { entity?: Entity } };
};

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    await verifyWebhookSignature(rawBody, request.headers.get("x-razorpay-signature"));
    let body: WebhookBody = {};
    try {
      body = JSON.parse(rawBody) as WebhookBody;
    } catch {
      return Response.json({ received: true });
    }
    const payment = body.payload?.payment?.entity;
    const orderEntity = body.payload?.order?.entity;
    const orderId = payment?.order_id || orderEntity?.id;
    if (!orderId) return Response.json({ received: true });
    let notes = payment?.notes?.userId ? payment.notes : orderEntity?.notes;
    let amount = payment?.amount ?? orderEntity?.amount;
    let currency = payment?.currency ?? orderEntity?.currency;
    if (!notes?.userId || amount == null || !currency) {
      const order = await fetchRazorpayOrder(orderId);
      if (!notes?.userId) notes = order.notes;
      if (amount == null) amount = order.amount;
      if (!currency) currency = order.currency;
    }
    const userId = notes?.userId;
    const paymentId = payment?.id || orderEntity?.id;
    const event = body.event || "";
    const paidEvent = event === "payment.captured" || event === "order.paid";
    if (paidEvent && userId && paymentId && Number(amount) >= PRO_PRICE_PAISE && currency === "INR") {
      await activatePro(userId, paymentId);
    }
    return Response.json({ received: true });
  } catch (error) {
    return jsonError(error);
  }
}
