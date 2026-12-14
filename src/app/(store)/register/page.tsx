import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { register } from "@/app/actions/auth";
import { AuthFrame } from "@/components/auth-frame";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { getUser, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "" } = await searchParams;
  if (await getUser()) redirect(safeNext(next));
  return (
    <AuthFrame title="Create an account" text={<>Already have one? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link text-ink">Sign in</Link></>}>
      <ActionForm action={register}>
        <input type="hidden" name="next" value={next} />
        <Field name="name" label="Full name" autoComplete="name" />
        <Field name="email" label="Email" type="email" autoComplete="email" inputMode="email" />
        <Field name="phone" label="Mobile number" type="tel" autoComplete="tel" inputMode="tel" optional />
        <Field name="password" label="Password" type="password" autoComplete="new-password" hint="At least 10 characters." />
        <Submit className="btn btn-primary mt-1" busy="Creating your account">Create account</Submit>
        <p className="text-[0.95rem] text-soft">By creating an account you accept our <Link href="/policies/terms" className="link">terms</Link> and <Link href="/policies/privacy" className="link">privacy policy</Link>.</p>
      </ActionForm>
    </AuthFrame>
  );
}
