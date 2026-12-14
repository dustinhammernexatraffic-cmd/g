import { desc } from "drizzle-orm";
import Link from "next/link";
import { deleteCoupon, saveCoupon } from "@/app/admin/actions";
import { Act } from "@/components/admin/buttons";
import { Check, Head, Nothing } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, money } from "@/lib/format";
import { coupons, type Coupon } from "@/lib/schema";

export const metadata = { title: "Coupons" };
const gives = (c: Coupon) => (c.type === "percent" ? `${c.value}% off${c.maxDiscount ? `, up to ${money(c.maxDiscount)}` : ""}` : c.type === "fixed" ? `${money(c.value)} off` : "Free shipping");
const isoDay = (d?: Date | null) => (d ? new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10) : "");
const state = (c: Coupon) => (!c.active ? "Off" : c.endsAt && c.endsAt < new Date() ? "Expired" : c.startsAt && c.startsAt > new Date() ? `Starts ${formatDate(c.startsAt)}` : c.usageLimit != null && c.used >= c.usageLimit ? "Used up" : "On");

export default async function Coupons({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin();
  const { edit } = await searchParams;
  const list = await db.select().from(coupons).orderBy(desc(coupons.id));
  const c = list.find((x) => x.id === Number(edit));
  return (
    <>
      <Head title="Coupons" text="Customers type the code in their bag or at checkout.">{!edit && <Link href="/admin/coupons?edit=new" className="btn btn-primary min-h-11">Add a coupon</Link>}</Head>
      {(c || edit === "new") && (
        <section className="panel mb-7">
          <div className="mb-5 flex justify-between gap-4"><h2 className="h3">{c ? `Edit ${c.code}` : "New coupon"}</h2><Link href="/admin/coupons" className="link">Close</Link></div>
          <ActionForm key={c?.id ?? "new"} action={saveCoupon} reset={!c} className="grid gap-5 md:grid-cols-3">
            {c && <input type="hidden" name="id" value={c.id} />}
            <Field name="code" label="Code" defaultValue={c?.code} autoCapitalize="characters" />
            <Field name="type" label="Type" defaultValue={c?.type} options={[{ value: "percent", label: "Percent off" }, { value: "fixed", label: "Rupees off" }, { value: "shipping", label: "Free shipping" }]} />
            <Field name="value" label="Percent or rupees" optional inputMode="decimal" defaultValue={c && c.type !== "shipping" ? (c.type === "percent" ? c.value : c.value / 100) : ""} hint="Not needed for free shipping." />
            <Field name="minSubtotal" label="Smallest order in rupees" optional inputMode="decimal" defaultValue={c?.minSubtotal ? c.minSubtotal / 100 : ""} />
            <Field name="maxDiscount" label="Largest discount in rupees" optional inputMode="decimal" defaultValue={c?.maxDiscount ? c.maxDiscount / 100 : ""} />
            <Field name="usageLimit" label="Total uses allowed" optional inputMode="numeric" defaultValue={c?.usageLimit} />
            <Field name="startsAt" label="First day" type="date" optional defaultValue={isoDay(c?.startsAt)} />
            <Field name="endsAt" label="Last day" type="date" optional defaultValue={isoDay(c?.endsAt)} />
            <Field name="description" label="Note for your team" optional defaultValue={c?.description} />
            <div className="md:col-span-3"><Check name="active" label="Customers can use it" on={c?.active ?? true} /></div>
            <div className="md:col-span-3"><Submit busy="Saving">Save coupon</Submit></div>
          </ActionForm>
        </section>
      )}
      {list.length ? (
        <div className="sheet"><table><thead><tr><th>Code</th><th>Gives</th><th>Smallest order</th><th>Used</th><th>State</th><th /></tr></thead><tbody>
          {list.map((x) => <tr key={x.id}><td><Link href={`/admin/coupons?edit=${x.id}`} className="link font-medium">{x.code}</Link><span className="block text-soft">{x.description}</span></td><td>{gives(x)}</td><td>{x.minSubtotal ? money(x.minSubtotal) : "Any"}</td><td>{x.used}{x.usageLimit != null && ` of ${x.usageLimit}`}</td><td className="whitespace-nowrap">{state(x)}{x.endsAt && x.endsAt > new Date() && <span className="block text-soft">Until {formatDate(x.endsAt)}</span>}</td><td className="text-right"><Act action={deleteCoupon.bind(null, x.id)} confirm={`Delete the coupon ${x.code}?`} className="link text-danger" busy="Deleting">Delete</Act></td></tr>)}
        </tbody></table></div>
      ) : <Nothing>No coupons yet.</Nothing>}
    </>
  );
}
