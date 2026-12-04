import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthForm from "@/app/auth-form";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create your account · Cabillora" };

export default async function SignupPage() {
  if (await getSessionUser()) redirect("/dashboard");
  return <AuthForm mode="signup" />;
}
