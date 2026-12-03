import { jsonError, readJson } from "@/lib/http";
import { requireRequestUser } from "@/lib/session";
import { deleteInvoice, updateInvoice } from "@/lib/workspace";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const user = await requireRequestUser(request);
    const { id } = await params;
    const invoice = await updateInvoice(user, decodeURIComponent(id), await readJson(request));
    return Response.json({ invoice });
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const user = await requireRequestUser(request);
    const { id } = await params;
    await deleteInvoice(user, decodeURIComponent(id));
    return Response.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
