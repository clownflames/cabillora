import { jsonError, readJson } from "@/lib/http";
import { requireRequestUser } from "@/lib/session";
import { createClient, getWorkspace } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const workspace = await getWorkspace(user);
    return Response.json({ clients: workspace.clients });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const client = await createClient(user, await readJson(request));
    return Response.json({ client }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
