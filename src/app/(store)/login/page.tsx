import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions/auth";
import { AuthFrame } from "@/components/auth-frame";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { getUser, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  const user = await getUser();
  if (user) redirect(safeNext(next, user.role === "admin" ? "/admin" : "/account"));
  return (
    <AuthFrame title="Sign in" text={<>New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link text-ink">Create an account</Link></>}>
      <ActionForm action={login}>
        <input type="hidden" name="next" value={next} />
        <Field name="email" label="Email" type="email" autoComplete="email" inputMode="email" />
        <Field name="password" label="Password" type="password" autoComplete="current-password" />
        <Submit className="btn btn-primary mt-1" busy="Signing in">Sign in</Submit>
        <p><Link href="/forgot-password" className="link">Forgot your password?</Link></p>
      </ActionForm>
      <p className="mt-8 border-t border-line pt-6 text-soft">Ordered without an account? <Link href="/track-order" className="link text-ink">Track your order</Link></p>
    </AuthFrame>
  );
}
