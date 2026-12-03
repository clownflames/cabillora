import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { ApiError } from "@/lib/http";
import type { SessionUser } from "@/lib/workspace";

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return null;
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
  };
}

export async function requireRequestUser(request: Request): Promise<SessionUser> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) throw new ApiError(401, "Sign in to continue.");
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
  };
}
