import { jsonError } from "@/lib/http";
import { requireRequestUser } from "@/lib/session";
import { getOrCreateSettings } from "@/lib/workspace";
import { PRO_PRICE_RUPEES, createRazorpayOrder } from "@/lib/billing";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    await getOrCreateSettings(user);
    const order = await createRazorpayOrder(user);
    return Response.json({
      ...order,
      price: PRO_PRICE_RUPEES,
      name: "Cabillora Pro",
      description: "Unlimited invoices for 30 days",
      prefill: { name: user.name, email: user.email },
    });
  } catch (error) {
    return jsonError(error);
  }
}
