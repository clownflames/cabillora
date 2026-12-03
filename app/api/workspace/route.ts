import { requireRequestUser } from "@/lib/session";
import { getWorkspace } from "@/lib/workspace";
import { jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    return Response.json(await getWorkspace(user));
  } catch (error) {
    return jsonError(error);
  }
}
