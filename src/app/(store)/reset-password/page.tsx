import type { Metadata } from "next";
import Link from "next/link";
import { resetPassword } from "@/app/actions/auth";
import { AuthFrame } from "@/components/auth-frame";
import { ActionForm, Field, Submit } from "@/components/ui/form";

export const metadata: Metadata = { title: "Set a new password", robots: { index: false }, referrer: "no-referrer" };

export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token) return <AuthFrame title="This link is not complete" text="Open the link from your email again, or ask for a new one."><Link href="/forgot-password" className="btn btn-primary">Ask for a new link</Link></AuthFrame>;
  return (
    <AuthFrame title="Set a new password" text="This signs you out on all your other devices.">
      <ActionForm action={resetPassword}>
        <input type="hidden" name="token" value={token} />
        <Field name="password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters." />
        <Submit className="btn btn-primary" busy="Saving">Save and sign in</Submit>
      </ActionForm>
    </AuthFrame>
  );
}
