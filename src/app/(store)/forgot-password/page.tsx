import type { Metadata } from "next";
import Link from "next/link";
import { requestReset } from "@/app/actions/auth";
import { AuthFrame } from "@/components/auth-frame";
import { ActionForm, Field, Submit } from "@/components/ui/form";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function Forgot() {
  return (
    <AuthFrame title="Forgot your password?" text="Enter your email and we will send a link to set a new one.">
      <ActionForm action={requestReset} done>
        <Field name="email" label="Email" type="email" autoComplete="email" inputMode="email" />
        <Submit className="btn btn-primary" busy="Sending">Send the link</Submit>
      </ActionForm>
      <p className="mt-6"><Link href="/login" className="link">Back to sign in</Link></p>
    </AuthFrame>
  );
}
