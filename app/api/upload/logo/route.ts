import { eq } from "drizzle-orm";
import { db } from "@/db";
import { businessSettings } from "@/db/schema";
import { ApiError, jsonError } from "@/lib/http";
import { isR2Configured, putR2Object } from "@/lib/r2";
import { requireRequestUser } from "@/lib/session";
import { getOrCreateSettings, invalidatePublicInvoicesForUser, invalidateSettingsCache } from "@/lib/workspace";

export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024;
const imageTypes: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
};

function looksLikeImage(buffer: ArrayBuffer, extension: string): boolean {
  const bytes = new Uint8Array(buffer);
  if (extension === "png") {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (extension === "jpg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  return (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

export async function DELETE(request: Request) {
  try {
    const user = await requireRequestUser(request);
    await getOrCreateSettings(user);
    await db.update(businessSettings).set({ logoUrl: "" }).where(eq(businessSettings.userId, user.id));
    await invalidateSettingsCache(user.id);
    await invalidatePublicInvoicesForUser(user.id);
    return Response.json({ logoUrl: "" });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    if (!isR2Configured()) {
      throw new ApiError(
        503,
        "Logo storage is not configured. Add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME and R2_PUBLIC_URL as Worker secrets.",
        "storage_not_configured",
      );
    }
    const form = await request.formData();
    const file = form.get("logo");
    if (!(file instanceof File)) throw new ApiError(400, "Choose a logo image to upload.");
    const extension = imageTypes[file.type];
    if (!extension) throw new ApiError(400, "Use a PNG, JPG or WebP image for your logo.");
    if (file.size === 0) throw new ApiError(400, "The selected image is empty.");
    if (file.size > MAX_BYTES) throw new ApiError(400, "Logo must be 2 MB or smaller.");
    const body = await file.arrayBuffer();
    if (!looksLikeImage(body, extension)) throw new ApiError(400, "That file does not look like a real image.");
    await getOrCreateSettings(user);
    const key = "logos/" + user.id + "/" + crypto.randomUUID() + "." + extension;
    const logoUrl = await putR2Object({ key, contentType: file.type, body });
    await db.update(businessSettings).set({ logoUrl }).where(eq(businessSettings.userId, user.id));
    await invalidateSettingsCache(user.id);
    await invalidatePublicInvoicesForUser(user.id);
    return Response.json({ logoUrl });
  } catch (error) {
    return jsonError(error);
  }
}
