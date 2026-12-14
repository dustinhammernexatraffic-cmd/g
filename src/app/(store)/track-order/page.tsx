import type { Metadata } from "next";
import Link from "next/link";
import { findOrder } from "@/app/actions/forms";
import { PageHead } from "@/components/ui/bits";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { getUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Track your order", description: "See where your order is with your order number and email." };

export default async function TrackOrder() {
  const user = await getUser();
  return (
    <>
      <PageHead title="Track your order" text="You will find the order number in your confirmation email." crumbs={[{ label: "Track order" }]} />
      <div className="wrap py-12 md:py-16">
        <ActionForm action={findOrder} className="grid max-w-xl gap-5">
          <Field name="number" label="Order number" autoComplete="off" autoCapitalize="characters" hint="Eight letters and numbers" />
          <Field name="email" label="Email used for the order" type="email" autoComplete="email" defaultValue={user?.email} />
          <Submit className="btn btn-primary justify-self-start" busy="Looking">Find my order</Submit>
        </ActionForm>
        <p className="mt-10 text-soft">{user ? <>All your orders are also in <Link href="/account" className="link">your account</Link>.</> : <>Have an account? <Link href="/login" className="link">Sign in</Link> to see all your orders.</>}</p>
      </div>
    </>
  );
}
