import { asc } from "drizzle-orm";
import Image from "@/components/photo";
import Link from "next/link";
import { deleteBanner, saveBanner } from "@/app/admin/actions";
import { Act } from "@/components/admin/buttons";
import { ImageField } from "@/components/admin/image-field";
import { Check, Head } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { banners } from "@/lib/schema";

export const metadata = { title: "Banners" };
const SLOTS = [
  ["announcement", "Announcement bar", "The gold strip at the top of every page. Several messages take turns."],
  ["hero", "Homepage top", "The first one that is on is used. Without a picture, the turning gemstone shows."],
  ["feature", "Homepage feature", "The large collection panel. The first one that is on is used."],
] as const;

export default async function Banners({ searchParams }: { searchParams: Promise<{ edit?: string; slot?: string }> }) {
  await requireAdmin();
  const q = await searchParams;
  const list = await db.select().from(banners).orderBy(asc(banners.sort), asc(banners.id));
  const b = list.find((x) => x.id === Number(q.edit));
  return (
    <>
      <Head title="Banners" text="The messages and large pictures on the homepage." />
      {(b || q.edit === "new") && (
        <section className="panel mb-7">
          <div className="mb-5 flex justify-between gap-4"><h2 className="h3">{b ? "Edit banner" : "New banner"}</h2><Link href="/admin/banners" className="link">Close</Link></div>
          <ActionForm key={b?.id ?? `new${q.slot}`} action={saveBanner} reset={!b} className="grid gap-5 md:grid-cols-2">
            {b && <input type="hidden" name="id" value={b.id} />}
            <Field name="slot" label="Place" defaultValue={b?.slot ?? q.slot} options={SLOTS.map(([value, label]) => ({ value, label }))} />
            <Field name="sort" label="Position" inputMode="numeric" defaultValue={b?.sort ?? 1} hint="Lower numbers come first." />
            <Field name="title" label="Title" defaultValue={b?.title} maxLength={160} className="md:col-span-2" />
            <Field name="body" label="Text" optional as="textarea" size={2} maxLength={300} defaultValue={b?.body} className="md:col-span-2" hint="Not used in the announcement bar." />
            <Field name="ctaLabel" label="Button text" optional defaultValue={b?.ctaLabel} />
            <Field name="ctaHref" label="Link" optional defaultValue={b?.ctaHref} hint="For example /shop/rings" />
            <ImageField current={b?.image} hint="JPG, PNG or WebP, at least 1600 pixels wide. Not used in the announcement bar." />
            <div className="grid content-end gap-3">{b?.image && <Check name="removeImage" label="Remove the picture" />}<Check name="active" label="Show it" on={b?.active ?? true} /></div>
            <div className="md:col-span-2"><Submit busy="Saving">Save banner</Submit></div>
          </ActionForm>
        </section>
      )}
      <div className="grid gap-9">
        {SLOTS.map(([slot, name, text]) => (
          <section key={slot}>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6"><div><h2 className="h3">{name}</h2><p className="text-soft">{text}</p></div><Link href={`/admin/banners?edit=new&slot=${slot}`} className="link">Add one</Link></div>
            <ul className="grid gap-3">
              {list.filter((x) => x.slot === slot).map((x) => (
                <li key={x.id} className="panel flex flex-wrap items-center gap-5 py-4!">
                  {x.image && <span className="cut-sm relative h-16 w-28 overflow-hidden bg-ivory-200"><Image src={x.image} alt="" fill sizes="7rem" className="object-cover" /></span>}
                  <span className="min-w-52 flex-1"><span className="font-medium">{x.title}</span>{!x.active && <span className="text-soft"> (off)</span>}<span className="block text-soft">{x.body || x.ctaHref}</span></span>
                  <span className="flex gap-5"><Link href={`/admin/banners?edit=${x.id}`} className="link">Edit</Link><Act action={deleteBanner.bind(null, x.id)} confirm="Delete this banner?" className="link text-danger" busy="Deleting">Delete</Act></span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
