import { and, asc, count, desc, eq, inArray, like, lte, or } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { quickEdit } from "@/app/admin/actions";
import { Filters, Head, Nothing, Pager, Status } from "@/components/admin/ui";
import { QuickEdit } from "@/components/admin/quick-edit";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { db } from "@/lib/db";
import { plural } from "@/lib/format";
import { productCategories, productImages, products } from "@/lib/schema";

export const metadata = { title: "Products" };
const SIZE = 30;

export default async function Products({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const q = await searchParams;
  const term = q.q?.trim(), cat = Number(q.cat) || 0, show = q.stock === "low" ? "low" : q.stock === "draft" ? "draft" : "";
  const cats = await getCategories();
  const where = and(
    term ? or(like(products.name, `%${term}%`), like(products.sku, `%${term}%`), like(products.gemstone, `%${term}%`)) : undefined,
    show === "low" ? lte(products.stock, 1) : show === "draft" ? eq(products.status, "draft") : undefined,
    cat ? inArray(products.id, db.select({ id: productCategories.productId }).from(productCategories).where(eq(productCategories.categoryId, cat))) : undefined,
  );
  const [{ n }] = await db.select({ n: count() }).from(products).where(where);
  const pages = Math.max(1, Math.ceil(n / SIZE)), page = Math.min(pages, Math.max(1, Number(q.page) || 1));
  const list = await db.select().from(products).where(where).orderBy(desc(products.createdAt), desc(products.id)).limit(SIZE).offset((page - 1) * SIZE);
  const imgs = list.length ? await db.select().from(productImages).where(inArray(productImages.productId, list.map((p) => p.id))).orderBy(asc(productImages.sort)) : [];
  const keep = { q: term, cat: cat ? String(cat) : undefined, stock: show || undefined };
  return (
    <>
      <Head title="Products" text={`${plural(n, "product")}. Change a price or stock number here, or open a product to edit everything.`}><a href="/admin/export/products" className="btn btn-line min-h-11">Download CSV</a><Link href="/admin/products/new" className="btn btn-primary min-h-11">Add a product</Link></Head>
      {q.deleted && <p role="status" className="cut-sm mb-5 bg-emerald-50 px-4 py-3 text-emerald-700">Product deleted.</p>}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <Filters base="/admin/products" name="stock" value={show} keep={{ q: term, cat: keep.cat }} options={[["", "All"], ["low", "Low stock"], ["draft", "Drafts"]]} />
        <form className="flex flex-wrap gap-2">
          {show && <input type="hidden" name="stock" value={show} />}
          <select name="cat" defaultValue={cat || ""} aria-label="Category" className="input min-h-11 w-auto!"><option value="">All categories</option>{cats.filter((c) => !c.parentId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <input name="q" type="search" defaultValue={term} aria-label="Name, SKU or stone" placeholder="Name, SKU or stone" className="input min-h-11 w-56!" />
          <button type="submit" className="btn btn-line min-h-11">Search</button>
        </form>
      </div>
      {list.length ? (
        <div className="sheet"><table>
          <thead><tr><th>Product</th><th>Category</th><th>Status</th><th>Price in ₹ and stock</th></tr></thead>
          <tbody>{list.map((p) => {
            const img = imgs.find((i) => i.productId === p.id);
            return <tr key={p.id}><td><Link href={`/admin/products/${p.id}`} className="group flex items-center gap-3.5"><span className="cut-sm relative size-14 shrink-0 overflow-hidden bg-ivory-200">{img && <Image src={img.url} alt="" fill sizes="3.5rem" className="object-cover" />}</span><span><span className="font-medium group-hover:underline">{p.name}</span><span className="block text-soft">{p.sku}{p.isSample && ", sample"}</span></span></Link></td><td className="whitespace-nowrap">{cats.find((c) => c.id === p.categoryId)?.name}</td><td><Status value={p.status} /></td><td><QuickEdit action={quickEdit} id={p.id} price={p.price / 100} stock={p.stock} name={p.name} /></td></tr>;
          })}</tbody>
        </table></div>
      ) : <Nothing>No products match.</Nothing>}
      <Pager page={page} pages={pages} base="/admin/products" keep={keep} />
    </>
  );
}
