import { jsonError, readJson } from "@/lib/http";
import { requireRequestUser } from "@/lib/session";
import { createInvoice, getWorkspace } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const workspace = await getWorkspace(user);
    return Response.json({ invoices: workspace.invoices });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const invoice = await createInvoice(user, await readJson(request));
    return Response.json({ invoice }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
