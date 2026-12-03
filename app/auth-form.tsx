"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createAuthClient } from "better-auth/react";

const authClient = createAuthClient();

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const isSignup = mode === "signup";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");

    try {
      const result = isSignup
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) setError(result.error.message || "We couldn't complete that request. Please check your details and try again.");
      else router.push("/dashboard");
    } catch {
      setError("Couldn't reach the sign-in service. Check the auth configuration and try again.");
    } finally {
      setLoading(false);
    }
  }

  return <main className="auth-page"><section className="auth-main"><div className="auth-box"><Link className="brand" href="/"><img src="/logo-mark.png" alt=""/><span>billora<span>.</span></span></Link><h1>{isSignup ? "A better day starts here." : "Welcome back."}</h1><p>{isSignup ? "Create an account to explore your invoice workspace." : "Sign in to continue to your Billora workspace."}</p><form className="auth-form" onSubmit={submit}>{isSignup && <div className="field"><label htmlFor="name">Your name</label><input id="name" name="name" autoComplete="name" required minLength={2} placeholder="e.g. Arjun Kapoor"/></div>}<div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></div><div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} required minLength={8} placeholder={isSignup ? "At least 8 characters" : "Your password"}/></div>{error && <div role="alert" className="auth-error">{error}</div>}<button className="button primary" type="submit" disabled={loading} style={{ width: "100%", marginTop: 3 }}>{loading ? "One moment…" : isSignup ? "Create account →" : "Log in →"}</button></form><p style={{ marginTop: 19, fontSize: 11 }}>{isSignup ? "Already have an account?" : "New to Billora?"} <Link href={isSignup ? "/login" : "/signup"} style={{ color: "var(--green)", fontWeight: 650 }}>{isSignup ? "Log in" : "Sign up"}</Link></p><div className="demo-note" style={{ marginTop: 21 }}>The dashboard currently uses sample browser data. Account registration and sign-in use the existing BetterAuth setup.</div></div></section><aside className="auth-side"><div className="auth-side-inner"><div className="eyebrow">Thoughtfully simple billing</div><h2>Less invoice admin. More good work.</h2><p>A calmer way to create invoices, keep client details close, and see what&apos;s still outstanding.</p><div className="video-placeholder"><div><span className="play-circle" aria-hidden="true">▶</span><strong>Your getting-started video</strong><p>Leave this space for the YouTube video<br/>you&apos;ll add when you&apos;re ready.</p></div></div></div></aside></main>;
}
