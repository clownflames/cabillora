import type { Metadata } from "next";
import AuthForm from "@/app/auth-form";

export const metadata: Metadata = { title: "Create your account · Billora" };
export default function SignupPage() { return <AuthForm mode="signup"/>; }
