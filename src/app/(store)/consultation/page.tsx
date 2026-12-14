import type { Metadata } from "next";
import Image from "@/components/photo";
import { requestConsultation } from "@/app/actions/forms";
import { BeliefNote, PageHead } from "@/components/ui/bits";
import { ActionForm, Field, Honeypot, Submit } from "@/components/ui/form";
import { getUser } from "@/lib/auth";
import { PHOTO } from "@/lib/photos";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Gemstone consultation", description: "Book a free call to talk through a stone, a setting or a gift before you buy." };

export default async function Consultation() {
  const [user, s] = await Promise.all([getUser(), getSettings()]);
  return (
    <>
      <PageHead title="Gemstone consultation" text="A free call of about 20 minutes. Ask anything, and there is no need to buy." crumbs={[{ label: "Consultation" }]} />
      <div className="wrap grid gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <aside className="max-lg:order-last lg:sticky lg:top-28 lg:self-start">
          <div className="cut-lg relative aspect-square overflow-hidden"><Image src={PHOTO.emeraldCluster} alt="A close view of green gemstones" fill sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover" /></div>
          <h2 className="h3 mt-8">Good things to have ready</h2>
          <ul className="mt-3 grid gap-2 text-soft"><li>Your rough budget.</li><li>How often the piece will be worn.</li><li>A ring or wrist size, if you know it.</li><li>Links to anything you liked on this site.</li></ul>
          <p className="mt-5 text-soft">Calls are held {s.hours}.</p>
        </aside>
        <div>
          <ActionForm action={requestConsultation} done className="grid gap-5 sm:grid-cols-2 [&>p[role]]:sm:col-span-2">
            <Field name="purpose" label="What would you like help with?" className="sm:col-span-2" options={["Choosing a loose gemstone", "An engagement or wedding piece", "A gift", "A stone chosen for astrology or tradition", "A custom design", "Checking a stone I already own"]} />
            <Field name="name" label="Name" autoComplete="name" defaultValue={user?.name} />
            <Field name="phone" label="Mobile number" type="tel" autoComplete="tel" defaultValue={user?.phone} />
            <Field name="email" label="Email" type="email" autoComplete="email" defaultValue={user?.email} />
            <Field name="budget" label="Budget" optional placeholder="Not sure yet" options={["Up to ₹10,000", "₹10,000 to ₹50,000", "₹50,000 to ₹2 lakh", "Over ₹2 lakh"]} />
            <Field name="channel" label="How should we reach you?" options={["Phone call", "WhatsApp", "Video call"]} />
            <Field name="day" label="Best day" optional placeholder="Any day" options={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]} />
            <Field name="slot" label="Best time" optional placeholder="Any time" options={["Morning, 10 to 12", "Afternoon, 12 to 4", "Evening, 4 to 7"]} />
            <Field name="message" label="Anything else?" as="textarea" optional className="sm:col-span-2" />
            <Honeypot />
            <Submit className="btn btn-primary justify-self-start" busy="Sending">Request a call</Submit>
          </ActionForm>
          <BeliefNote className="mt-10 border-l-2 border-champagne-600 pl-4 text-soft" />
        </div>
      </div>
    </>
  );
}
