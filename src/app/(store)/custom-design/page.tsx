import type { Metadata } from "next";
import Image from "@/components/photo";
import { requestCustom } from "@/app/actions/forms";
import { UploadField } from "@/components/upload-field";
import { PageHead } from "@/components/ui/bits";
import { ActionForm, Field, Honeypot, Submit } from "@/components/ui/form";
import { getUser } from "@/lib/auth";
import { PHOTO } from "@/lib/photos";

export const metadata: Metadata = { title: "Custom jewellery design", description: "Send a sketch, a photo or a short description and we will draw and price your piece." };

export default async function CustomDesign({ searchParams }: { searchParams: Promise<{ piece?: string }> }) {
  const [user, q] = await Promise.all([getUser(), searchParams]);
  return (
    <>
      <PageHead title="Custom jewellery design" text="Upload your own design, or describe what you have in mind. A drawing and a price come first, and you decide after that." crumbs={[{ label: "Custom design" }]} />
      <div className="wrap grid gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
        <ActionForm action={requestCustom} done className="grid gap-10">
          <fieldset className="grid gap-5 sm:grid-cols-2">
            <legend className="h3 mb-5">The piece</legend>
            <Field name="piece" label="Type of piece" options={["Ring", "Pendant", "Necklace", "Earrings", "Bracelet or bangle", "Mangalsutra", "Full set", "Something else"]} defaultValue={q.piece} />
            <Field name="metal" label="Metal" optional placeholder="Not sure yet" options={["18K yellow gold", "18K white gold", "18K rose gold", "22K gold", "Silver", "Platinum"]} />
            <Field name="stone" label="Main stone" optional hint="For example: emerald, or my own stone" />
            <Field name="size" label="Size" optional hint="Ring, bangle or chain size" />
            <Field name="budget" label="Budget" optional placeholder="No fixed budget" options={["Up to ₹25,000", "₹25,000 to ₹75,000", "₹75,000 to ₹2 lakh", "Over ₹2 lakh"]} />
            <Field name="occasion" label="Occasion or date" optional hint="Tell us if you need it by a certain day" />
            <Field name="message" label="Describe your idea" as="textarea" className="sm:col-span-2" hint="Shapes you like, how it will be worn, anything to avoid." />
            <UploadField className="sm:col-span-2" />
          </fieldset>
          <fieldset className="grid gap-5 sm:grid-cols-2">
            <legend className="h3 mb-5">How to reach you</legend>
            <Field name="name" label="Name" autoComplete="name" defaultValue={user?.name} />
            <Field name="phone" label="Mobile number" type="tel" autoComplete="tel" optional defaultValue={user?.phone} />
            <Field name="email" label="Email" type="email" autoComplete="email" className="sm:col-span-2" defaultValue={user?.email} />
          </fieldset>
          <Honeypot />
          <Submit className="btn btn-primary justify-self-start" busy="Sending">Send my design request</Submit>
        </ActionForm>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="cut-lg relative aspect-4/3 overflow-hidden"><Image src={PHOTO.sketchRuby} alt="A hand-drawn jewellery design beside coloured stones" fill sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover" /></div>
          <h2 className="h3 mt-8">What happens next</h2>
          <ol className="mt-4 grid list-decimal gap-3 pl-5 text-soft marker:text-champagne-600">
            <li>We read your request and reply within two working days.</li>
            <li>You get a drawing, a choice of stones and a fixed price.</li>
            <li>When you approve it and pay the deposit, work begins.</li>
            <li>We send photos before the piece ships, usually in three to six weeks.</li>
          </ol>
          <p className="mt-6 text-[0.95rem] text-soft">Custom pieces cannot be returned unless they are faulty or differ from the approved drawing. Your files are private and only our team can open them.</p>
        </aside>
      </div>
    </>
  );
}
