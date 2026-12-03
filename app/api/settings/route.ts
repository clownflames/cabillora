import { jsonError, readJson } from "@/lib/http";
import { requireRequestUser } from "@/lib/session";
import { getOrCreateSettings, updateSettings } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    return Response.json({ settings: await getOrCreateSettings(user) });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const settings = await updateSettings(user, await readJson(request));
    return Response.json({ settings });
  } catch (error) {
    return jsonError(error);
  }
}
