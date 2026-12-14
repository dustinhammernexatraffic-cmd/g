import { count } from "drizzle-orm";
import Link from "next/link";
import { deleteCategory, saveCategory } from "@/app/admin/actions";
import { ImageField } from "@/components/admin/image-field";
import { Check, Head } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { db } from "@/lib/db";
import { productCategories } from "@/lib/schema";

export const metadata = { title: "Categories" };

export default async function Categories({ searchParams }: { searchParams: Promise<{ edit?: string; parent?: string }> }) {
  await requireAdmin();
  const q = await searchParams;
  const [cats, counts] = await Promise.all([getCategories(), db.select({ id: productCategories.categoryId, n: count() }).from(productCategories).groupBy(productCategories.categoryId)]);
  const c = cats.find((x) => x.id === Number(q.edit));
  const tops = cats.filter((x) => !x.parentId);
  const n = (id: number) => counts.find((x) => x.id === id)?.n ?? 0;
  const parent = c?.parentId ?? (Number(q.parent) || null);
  const form = Boolean(c || q.edit === "new");
  return (
    <>
      <Head title="Categories" text="Main categories appear in the menu and on the homepage. Sub-categories sit inside them.">{!form && <Link href="/admin/categories?edit=new" className="btn btn-primary min-h-11">Add a category</Link>}</Head>
      {form && (
        <section className="panel mb-7">
          <div className="mb-5 flex justify-between gap-4"><h2 className="h3">{c ? `Edit ${c.name}` : "New category"}</h2><Link href="/admin/categories" className="link">Close</Link></div>
          <ActionForm key={c?.id ?? `new${parent}`} action={saveCategory} reset={!c} className="grid gap-5 md:grid-cols-2">
            {c && <input type="hidden" name="id" value={c.id} />}
            <Field name="name" label="Name" defaultValue={c?.name} />
            <Field name="localName" label="Local name" optional defaultValue={c?.localName} hint="For example the Hindi name." />
            <Field name="parentId" label="Inside" optional defaultValue={parent} options={tops.filter((t) => t.id !== c?.id).map((t) => ({ value: String(t.id), label: t.name }))} placeholder="Nothing, this is a main category" />
            <Field name="kind" label="Holds" optional defaultValue={c?.kind} options={[{ value: "gemstone", label: "Gemstones" }, { value: "jewellery", label: "Jewellery" }, { value: "spiritual", label: "Rudraksha and spiritual" }]} hint="Sub-categories follow their main category." />
            <Field name="slug" label="Web address" optional defaultValue={c?.slug} hint="Made from the name if empty. Changing it breaks old links." />
            <Field name="sort" label="Position" inputMode="numeric" defaultValue={c?.sort ?? 99} hint="Lower numbers come first." />
            <Field name="description" label="Description" as="textarea" size={3} optional defaultValue={c?.description} className="md:col-span-2" />
            <ImageField current={c?.image} />
            <div className="self-end"><Check name="visible" label="Show in the shop" on={c?.visible ?? true} /></div>
            <div className="md:col-span-2"><Submit busy="Saving">Save category</Submit></div>
          </ActionForm>
          {c && <ActionForm action={deleteCategory} className="mt-6 grid justify-items-start gap-3 border-t border-line pt-5"><input type="hidden" name="id" value={c.id} /><Submit className="btn btn-danger" confirm={`Delete ${c.name}?`} busy="Deleting">Delete category</Submit></ActionForm>}
        </section>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        {tops.map((t) => (
          <section key={t.id} className="panel">
            <div className="flex items-baseline justify-between gap-4"><h2 className="h3">{t.name}{!t.visible && <span className="text-soft"> (hidden)</span>}</h2><Link href={`/admin/categories?edit=${t.id}`} className="link">Edit</Link></div>
            <p className="text-soft">{n(t.id)} products</p>
            <ul className="mt-3 columns-2 gap-6">{cats.filter((x) => x.parentId === t.id).map((x) => <li key={x.id} className="break-inside-avoid py-1"><Link href={`/admin/categories?edit=${x.id}`} className="hover:underline">{x.name}</Link> <span className="text-soft">{n(x.id)}{!x.visible && ", hidden"}</span></li>)}</ul>
            <Link href={`/admin/categories?edit=new&parent=${t.id}`} className="link mt-3 inline-block">Add a sub-category</Link>
          </section>
        ))}
      </div>
    </>
  );
}
