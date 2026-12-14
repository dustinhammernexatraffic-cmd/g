import { desc, eq, like, or } from "drizzle-orm";
import Link from "next/link";
import { deleteCertificate, saveCertificate } from "@/app/admin/actions";
import { Act } from "@/components/admin/buttons";
import { Head, Nothing, SearchBox } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { certificates, products } from "@/lib/schema";

export const metadata = { title: "Certificates" };

export default async function Certificates({ searchParams }: { searchParams: Promise<{ edit?: string; q?: string }> }) {
  await requireAdmin();
  const q = await searchParams;
  const term = q.q?.trim();
  const join = () => db.select({ c: certificates, sku: products.sku, name: products.name }).from(certificates).leftJoin(products, eq(products.id, certificates.productId));
  const [list, [hit]] = await Promise.all([join().where(term ? or(like(certificates.number, `%${term}%`), like(certificates.stone, `%${term}%`), like(products.name, `%${term}%`)) : undefined).orderBy(desc(certificates.id)).limit(200), join().where(eq(certificates.id, Number(q.edit) || 0))]);
  const c = hit?.c;
  return (
    <>
      <Head title="Certificates" text="Buyers check these numbers on the Certificate verification page. Copy the details from the real laboratory report."><SearchBox placeholder="Number or stone" value={term} />{!q.edit && <Link href="/admin/certificates?edit=new" className="btn btn-primary min-h-11">Add a certificate</Link>}</Head>
      {(c || q.edit === "new") && (
        <section className="panel mb-7">
          <div className="mb-5 flex justify-between gap-4"><h2 className="h3">{c ? `Edit ${c.number}` : "New certificate"}</h2><Link href="/admin/certificates" className="link">Close</Link></div>
          <ActionForm key={c?.id ?? "new"} action={saveCertificate} reset={!c} className="grid gap-5 md:grid-cols-3">
            {c && <input type="hidden" name="id" value={c.id} />}
            <Field name="number" label="Report number" defaultValue={c?.number} />
            <Field name="lab" label="Laboratory" defaultValue={c?.lab} />
            <Field name="stone" label="Stone" defaultValue={c?.stone} />
            <Field name="sku" label="Product SKU" optional defaultValue={hit?.sku} hint="Links the report to a product." />
            <Field name="carat" label="Weight in carats" optional inputMode="decimal" defaultValue={c?.carat} />
            <Field name="dimensions" label="Measurements" optional defaultValue={c?.dimensions} />
            <Field name="shape" label="Shape" optional defaultValue={c?.shape} />
            <Field name="colour" label="Colour" optional defaultValue={c?.colour} />
            <Field name="treatment" label="Treatment" optional defaultValue={c?.treatment} />
            <Field name="origin" label="Origin" optional defaultValue={c?.origin} />
            <Field name="issuedOn" label="Issued on" type="date" optional defaultValue={c?.issuedOn} />
            <Field name="labUrl" label="Link to the laboratory record" optional defaultValue={c?.labUrl} placeholder="https://" />
            <div className="md:col-span-3"><Submit busy="Saving">Save certificate</Submit></div>
          </ActionForm>
        </section>
      )}
      {list.length ? <div className="sheet"><table><thead><tr><th>Number</th><th>Stone</th><th>Laboratory</th><th>Product</th><th /></tr></thead><tbody>{list.map((x) => <tr key={x.c.id}><td><Link href={`/admin/certificates?edit=${x.c.id}`} className="link font-medium">{x.c.number}</Link></td><td>{x.c.stone}{x.c.carat && `, ${x.c.carat} ct`}</td><td>{x.c.lab}</td><td>{x.name ?? "None"}</td><td className="text-right"><Act action={deleteCertificate.bind(null, x.c.id)} confirm={`Delete certificate ${x.c.number}?`} className="link text-danger" busy="Deleting">Delete</Act></td></tr>)}</tbody></table></div> : <Nothing>No certificates match.</Nothing>}
    </>
  );
}
