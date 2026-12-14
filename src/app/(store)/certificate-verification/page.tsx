import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui/bits";
import { SealCheckIcon, WarningCircleIcon } from "@/components/ui/icons";
import { db } from "@/lib/db";
import { allow } from "@/lib/rate-limit";
import { certificates, products } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Certificate verification", description: "Enter a gemstone report number to see the details we hold for it." };

export default async function Verify({ searchParams }: { searchParams: Promise<{ number?: string }> }) {
  const number = String((await searchParams).number ?? "").trim().toUpperCase().slice(0, 60);
  const ok = number ? await allow("certificate", 60, 15) : true;
  const [hit] = number && ok
    ? await db.select({ c: certificates, slug: products.slug, name: products.name }).from(certificates).leftJoin(products, eq(products.id, certificates.productId)).where(eq(certificates.number, number)).limit(1)
    : [];
  const c = hit?.c;
  const { sampleNotice } = await getSettings();
  const rows = c ? ([["Stone", c.stone], ["Weight", c.carat && `${c.carat} ct`], ["Shape", c.shape], ["Colour", c.colour], ["Measurements", c.dimensions], ["Treatment", c.treatment === "None" ? "No treatment found" : c.treatment], ["Origin", c.origin], ["Laboratory", c.lab], ["Issued", c.issuedOn]] as const).filter(([, v]) => v) : [];
  return (
    <>
      <PageHead title="Verify a certificate" text="Enter the report number printed on your certificate or shown on a product page." crumbs={[{ label: "Certificate verification" }]}>
        <form className="mt-8 max-w-xl">
          <label htmlFor="number" className="label">Report number</label>
          <div className="mt-1.5 flex gap-2 max-xs:flex-col">
            <input id="number" name="number" defaultValue={number} required autoComplete="off" placeholder={sampleNotice ? "SAMPLE-1003" : undefined} className="input uppercase placeholder:normal-case" />
            <button className="btn btn-primary">Verify</button>
          </div>
        </form>
      </PageHead>
      <div className="wrap grid gap-12 py-12 md:py-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
        <div aria-live="polite">
          {!ok && <p>Too many checks in a short time. Please wait a few minutes.</p>}
          {c && (
            <div className="cut-lg border border-emerald bg-emerald-50 p-7 md:p-10">
              <p className="flex items-center gap-2.5 font-medium text-emerald"><SealCheckIcon size={26} /> This number matches our records</p>
              <h2 className="h2 mt-4">{c.number}</h2>
              <dl className="mt-6 grid gap-x-10 gap-y-4 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k}><dt className="text-soft">{k}</dt><dd className="text-lg font-medium">{v}</dd></div>)}</dl>
              <p className="mt-7 flex flex-wrap gap-x-7 gap-y-2">{hit.slug && <Link href={`/product/${hit.slug}`} className="link">See {hit.name}</Link>}{c.labUrl && /^https:\/\//.test(c.labUrl) && <a href={c.labUrl} target="_blank" rel="noopener" className="link">Check on the laboratory site</a>}</p>
              {c.isSample && <p className="mt-6 text-[0.95rem] text-soft">Sample record. It was made for this preview and is not a real laboratory report.</p>}
            </div>
          )}
          {number && ok && !c && (
            <div className="cut-lg bg-danger-50 p-7 md:p-10">
              <p className="flex items-center gap-2.5 font-medium text-danger"><WarningCircleIcon size={26} /> We have no record of {number}</p>
              <p className="mt-3 max-w-[56ch]">Check each letter and number, including any dash. Stones bought elsewhere will not be listed here, so look them up on the website of the laboratory that issued the report. <Link href="/contact" className="link">Contact us</Link> if you bought the stone from us.</p>
            </div>
          )}
          {!number && <div className="prose"><h2 className="mt-0!">What you will see</h2><p>The stone, its weight and measurements, any treatment, and the laboratory that wrote the report. Compare these with the paper and with the stone itself.</p><p>Our records cover certified stones sold in this shop. For the final word, use the laboratory&apos;s own website.</p></div>}
        </div>
        <aside className="lg:pt-2">
          <h2 className="h3">Three quick checks</h2>
          <ol className="mt-4 grid list-decimal gap-3 pl-5 text-soft marker:text-champagne-600">
            <li>The weight on the report matches the weight on your invoice.</li>
            <li>The measurements match the stone, to within a tenth of a millimetre.</li>
            <li>The number on the report also appears on the laboratory&apos;s website.</li>
          </ol>
          <p className="mt-6"><Link href="/blog/how-to-read-a-gemstone-certificate" className="link">How to read a gemstone certificate</Link></p>
        </aside>
      </div>
    </>
  );
}
