import type { Metadata } from "next";
import Link from "next/link";
import { sendContact } from "@/app/actions/forms";
import { PageHead } from "@/components/ui/bits";
import { ActionForm, Field, Honeypot, Submit } from "@/components/ui/form";
import { getUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact", description: "Send us a message about a stone, an order or a custom piece." };

export default async function Contact() {
  const [s, user] = await Promise.all([getSettings(), getUser()]);
  const details = ([["Phone", s.phone && <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="link">{s.phone}</a>], ["Email", s.email && <a href={`mailto:${s.email}`} className="link">{s.email}</a>], ["WhatsApp", s.whatsapp && <a href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`} className="link">{s.whatsapp}</a>], ["Address", s.address && <span className="whitespace-pre-line">{s.address}</span>], ["Hours", s.hours]] as const).filter(([, v]) => v);
  return (
    <>
      <PageHead title="Contact us" text="We reply to every message within one working day." crumbs={[{ label: "Contact" }]} />
      <div className="wrap grid gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-24">
        <ActionForm action={sendContact} done className="grid gap-5 sm:grid-cols-2 [&>p[role]]:sm:col-span-2">
          <Field name="name" label="Name" autoComplete="name" defaultValue={user?.name} />
          <Field name="email" label="Email" type="email" autoComplete="email" defaultValue={user?.email} />
          <Field name="phone" label="Mobile number" type="tel" autoComplete="tel" optional defaultValue={user?.phone} />
          <Field name="subject" label="Subject" />
          <Field name="message" label="Message" as="textarea" className="sm:col-span-2" hint="If this is about an order, please include the order number." />
          <Honeypot />
          <Submit className="btn btn-primary justify-self-start" busy="Sending">Send message</Submit>
        </ActionForm>
        <aside>
          <dl className="grid gap-5">{details.map(([k, v]) => <div key={k}><dt className="text-soft">{k}</dt><dd className="text-lg">{v}</dd></div>)}</dl>
          {details.length < 2 && <p className="mt-5 text-soft">Store owner: add your phone, email and address in Admin, under Settings, and they will show here.</p>}
          <h2 className="h3 mt-10">Faster answers</h2>
          <ul className="mt-3 grid gap-2"><li><Link href="/track-order" className="link">Track an order</Link></li><li><Link href="/faqs" className="link">Common questions</Link></li><li><Link href="/consultation" className="link">Book a consultation</Link></li></ul>
        </aside>
      </div>
    </>
  );
}
