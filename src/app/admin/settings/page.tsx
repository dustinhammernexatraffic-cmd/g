import { removeSampleData, saveStoreSettings } from "@/app/admin/actions";
import { Check, Head } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { INDIAN_STATES } from "@/lib/constants";
import { emailConfigured } from "@/lib/email";
import { razorpayEnabled, testPaymentsEnabled } from "@/lib/payments";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Settings" };

export default async function Settings() {
  await requireAdmin();
  const s = await getSettings();
  const box = "panel grid content-start gap-5 md:grid-cols-2";
  const webhook = Boolean(process.env.RAZORPAY_WEBHOOK_SECRET);
  return (
    <>
      <Head title="Settings" />
      <ActionForm action={saveStoreSettings} className="grid gap-6">
        <section className={box}>
          <h2 className="h3 md:col-span-2">Brand and contact</h2>
          <Field name="brandName" label="Brand name" defaultValue={s.brandName} hint="Shown in the header, emails and invoices." />
          <Field name="tagline" label="Tagline" optional defaultValue={s.tagline} />
          <Field name="email" label="Store email" type="email" optional defaultValue={s.email} hint="New requests are also sent here." />
          <Field name="phone" label="Phone" optional defaultValue={s.phone} />
          <Field name="whatsapp" label="WhatsApp number" optional defaultValue={s.whatsapp} hint="With country code, like 919876543210." />
          <Field name="hours" label="Opening hours" optional defaultValue={s.hours} />
          <Field name="address" label="Address" as="textarea" size={3} optional defaultValue={s.address} className="md:col-span-2" />
        </section>
        <section className={box}>
          <h2 className="h3 md:col-span-2">Tax and invoices</h2>
          <Field name="legalName" label="Registered business name" optional defaultValue={s.legalName} />
          <Field name="gstin" label="GSTIN" optional defaultValue={s.gstin} maxLength={15} />
          <Field name="storeState" label="State you ship from" defaultValue={s.storeState} options={INDIAN_STATES} hint="Orders to this state show CGST and SGST. Others show IGST." />
        </section>
        <section className={box}>
          <h2 className="h3 md:col-span-2">Shipping, cash on delivery and returns</h2>
          <Field name="freeShippingOver" label="Free shipping from, in rupees" inputMode="decimal" defaultValue={s.freeShippingOver / 100} />
          <Field name="shippingStandard" label="Standard shipping, in rupees" inputMode="decimal" defaultValue={s.shippingStandard / 100} />
          <Field name="shippingRemote" label="Remote area shipping, in rupees" inputMode="decimal" defaultValue={s.shippingRemote / 100} hint="North-east states, Jammu and Kashmir, Ladakh and the islands." />
          <Field name="dispatchDays" label="Dispatch time" defaultValue={s.dispatchDays} />
          <Field name="codFee" label="Cash on delivery fee, in rupees" inputMode="decimal" defaultValue={s.codFee / 100} />
          <Field name="codLimit" label="Largest cash on delivery order, in rupees" inputMode="decimal" defaultValue={s.codLimit / 100} />
          <Field name="returnDays" label="Days to return a piece" inputMode="numeric" defaultValue={s.returnDays} />
          <div className="self-center"><Check name="codEnabled" label="Offer cash on delivery" on={s.codEnabled} /></div>
          <p className="text-soft md:col-span-2">If you change these, also update the shipping and return policy pages under Content.</p>
        </section>
        <section className={box}>
          <h2 className="h3 md:col-span-2">Social links</h2>
          {(["instagram", "facebook", "pinterest", "youtube"] as const).map((k) => <Field key={k} name={k} label={k === "youtube" ? "YouTube" : k[0].toUpperCase() + k.slice(1)} optional defaultValue={s[k]} placeholder="https://" />)}
        </section>
        <section className="panel"><Check name="sampleNotice" label="Show the preview notice in the footer" on={s.sampleNotice} hint="Tells visitors that the products are samples. Turn it off when your own stock is in." /></section>
        <div><Submit className="btn btn-primary min-h-14 px-10" busy="Saving">Save settings</Submit></div>
      </ActionForm>
      <section className="panel mt-12">
        <h2 className="h3">Connections</h2>
        <p className="mt-1 text-soft">Keys are kept in the .env.local file on your server, not in this page. Restart the shop after you change them.</p>
        <dl className="mt-4 grid gap-4">
          {[
            ["Razorpay (UPI, cards, net banking)", razorpayEnabled() ? "Connected." : testPaymentsEnabled() ? "Not connected. Checkout uses a pretend payment." : "Not connected. Only cash on delivery works."],
            ["Razorpay webhook", webhook ? "Secret is set." : "Not set. Add it so a payment still counts when the customer closes the browser."],
            ["Email", emailConfigured() ? "Connected." : "Not connected. Emails are saved under Emails and not sent."],
          ].map(([k, v]) => <div key={k}><dt className="font-medium">{k}</dt><dd className="text-soft">{v}</dd></div>)}
        </dl>
      </section>
      <section id="samples" className="cut mt-6 scroll-mt-20 border border-danger/40 bg-white p-5 md:p-7">
        <h2 className="h3">Remove sample data</h2>
        <p className="mt-1 max-w-[68ch] text-soft">Deletes the sample products, reviews, certificates and orders. Your own products, categories, pages and settings stay. This cannot be undone.</p>
        <ActionForm action={removeSampleData} reset className="mt-5 grid max-w-sm gap-4"><Field name="confirm" label="Type REMOVE to confirm" autoComplete="off" /><Submit className="btn btn-danger justify-self-start" busy="Removing">Remove sample data</Submit></ActionForm>
      </section>
    </>
  );
}
