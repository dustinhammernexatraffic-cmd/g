import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteProduct, saveProduct } from "@/app/admin/actions";
import { Act } from "@/components/admin/buttons";
import { ImagesEditor } from "@/components/admin/images-editor";
import { OptionsEditor } from "@/components/admin/options-editor";
import { Check, Head, Status } from "@/components/admin/ui";
import { ActionForm, Field, FieldError, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { MONTHS } from "@/lib/constants";
import { db } from "@/lib/db";
import { productCategories, productImages, products, type Product } from "@/lib/schema";

export const metadata = { title: "Product" };
const PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

export default async function ProductForm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const isNew = id === "new";
  const p: Partial<Product> | undefined = isNew ? {} : (await db.select().from(products).where(eq(products.id, Number(id) || 0)).limit(1))[0];
  if (!p) notFound();
  const [cats, imgs, inCats, known] = await Promise.all([
    getCategories(),
    isNew ? [] : db.select().from(productImages).where(eq(productImages.productId, p.id!)).orderBy(asc(productImages.sort), asc(productImages.id)),
    isNew ? [] : db.select().from(productCategories).where(eq(productCategories.productId, p.id!)),
    db.select({ gemstone: products.gemstone, colour: products.colour, shape: products.shape, origin: products.origin, metal: products.metal, purity: products.purity, jewelleryType: products.jewelleryType }).from(products),
  ]);
  const tops = cats.filter((c) => !c.parentId);
  const also = new Set(inCats.map((c) => c.categoryId));
  // Suggest values already in use, so the shop filters stay tidy.
  const lists = (["gemstone", "colour", "shape", "origin", "metal", "purity", "jewelleryType"] as const).map((k) => [k, [...new Set(known.map((x) => x[k]).filter(Boolean))].sort()] as const);
  const box = "panel grid content-start gap-5";
  const two = "grid gap-5 sm:grid-cols-2";

  return (
    <>
      <p className="mb-3"><Link href="/admin/products" className="link">All products</Link></p>
      <Head title={isNew ? "Add a product" : p.name!}>{!isNew && <><Status value={p.status!} />{p.status === "active" && <Link href={`/product/${p.slug}`} target="_blank" className="btn btn-line min-h-11">View in shop</Link>}</>}</Head>
      {saved && <p role="status" className="cut-sm mb-5 bg-emerald-50 px-4 py-3 text-emerald-700">Product added.</p>}
      {lists.map(([k, v]) => <datalist key={k} id={`l-${k}`}>{v.map((x) => <option key={x} value={x!} />)}</datalist>)}
      <ActionForm action={saveProduct} className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        {!isNew && <input type="hidden" name="id" value={p.id} />}
        <div className="grid min-w-0 gap-6 xl:col-start-1">
          <section className={box}>
            <h2 className="h3">Name and text</h2>
            <Field name="name" label="Name" defaultValue={p.name} maxLength={160} />
            <Field name="summary" label="Short summary" defaultValue={p.summary} maxLength={300} hint="One sentence. It shows under the name." />
            <Field name="description" label="Description" as="textarea" size={7} defaultValue={p.description} hint="Keep astrology and healing notes as traditional belief, not as a promise." />
          </section>
          <section className={box}><h2 className="h3">Pictures</h2><ImagesEditor key={imgs.map((i) => i.id).join()} start={imgs} /></section>
          <section className={box}>
            <h2 className="h3">Stone</h2>
            <div className={two}>
              <Field name="gemstone" label="Gemstone" optional defaultValue={p.gemstone} list="l-gemstone" />
              <Field name="colour" label="Colour" optional defaultValue={p.colour} list="l-colour" />
              <Field name="shape" label="Shape" optional defaultValue={p.shape} list="l-shape" />
              <Field name="cut" label="Cut" optional defaultValue={p.cut} />
              <Field name="carat" label="Weight in carats" optional inputMode="decimal" defaultValue={p.carat} />
              <Field name="dimensions" label="Dimensions" optional defaultValue={p.dimensions} placeholder="9.1 x 7.4 x 4.8 mm" />
              <Field name="origin" label="Origin" optional defaultValue={p.origin} list="l-origin" hint="Leave empty if you are not sure." />
              <Field name="creation" label="Natural or lab-grown" optional defaultValue={p.creation} options={["Natural", "Lab-grown"]} placeholder="Does not apply" />
            </div>
            <Field name="treatment" label="Treatment" optional defaultValue={p.treatment} hint="For example: Heated, Minor oil, None." />
            <Check name="certified" label="Comes with a laboratory report" on={p.certified} />
            <div className={two}><Field name="certLab" label="Laboratory" optional defaultValue={p.certLab} /><Field name="certNumber" label="Report number" optional defaultValue={p.certNumber} hint="Also add it under Certificates so buyers can verify it." /></div>
          </section>
          <section className={box}>
            <h2 className="h3">Jewellery</h2>
            <div className={two}><Field name="jewelleryType" label="Type" optional defaultValue={p.jewelleryType} list="l-jewelleryType" /><Field name="metal" label="Metal" optional defaultValue={p.metal} list="l-metal" /><Field name="purity" label="Purity" optional defaultValue={p.purity} list="l-purity" /><Field name="grams" label="Weight in grams" optional inputMode="decimal" defaultValue={p.grams} /></div>
          </section>
          <section className={box}><div><h2 className="h3">Choices for the customer</h2><p className="mt-1 text-soft">Ring size, metal, chain length. Metal and chain length start on the first value. Customers must pick the rest themselves.</p></div><OptionsEditor start={p.options ?? []} /></section>
        </div>
        <div className="grid gap-6">
          <section className={box}>
            <h2 className="h3">Price and stock</h2>
            <Field name="price" label="Price in rupees, with GST" inputMode="decimal" defaultValue={p.price != null ? p.price / 100 : ""} />
            <Field name="comparePrice" label="Earlier price in rupees" optional inputMode="decimal" defaultValue={p.comparePrice ? p.comparePrice / 100 : ""} hint="Shows as crossed out. Use a real earlier price." />
            <div className={two}><Field name="stock" label="Pieces in stock" inputMode="numeric" defaultValue={p.stock ?? 1} /><Field name="sku" label="SKU" defaultValue={p.sku} /></div>
            <div className={two}><Field name="gstRate" label="GST %" inputMode="decimal" defaultValue={p.gstRate ?? 3} /><Field name="hsn" label="HSN code" inputMode="numeric" defaultValue={p.hsn ?? "7113"} /></div>
          </section>
          <section className={box}>
            <h2 className="h3">Where it shows</h2>
            <Field name="status" label="Status" defaultValue={p.status ?? "active"} options={[{ value: "active", label: "Active, on sale" }, { value: "draft", label: "Draft, hidden" }]} />
            <div className="field"><label htmlFor="cat" className="label">Main category</label><select id="cat" name="categoryId" defaultValue={p.categoryId ?? ""} className="input"><option value="" disabled>Choose one</option>{tops.map((t) => <optgroup key={t.id} label={t.name}>{cats.filter((c) => c.parentId === t.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}</select><FieldError name="categoryId" /></div>
            <details><summary className="link inline-block list-none">Also show in other categories</summary><div className="mt-3 max-h-72 overflow-y-auto border border-line p-3">{tops.map((t) => <fieldset key={t.id} className="mb-4"><legend className="mb-1 font-medium">{t.name}</legend>{cats.filter((c) => c.parentId === t.id).map((c) => <label key={c.id} className="flex items-center gap-2.5 py-1"><input type="checkbox" name="alsoIn" value={c.id} defaultChecked={also.has(c.id) && c.id !== p.categoryId} className="check mt-0!" /> {c.name}</label>)}</fieldset>)}</div></details>
            <Check name="featured" label="Show in the featured collection" on={p.featured} />
            <Check name="bestseller" label="Mark as a bestseller" on={p.bestseller} />
            {p.isSample && <Check name="isSample" label="This is a sample product" on hint="Untick it to keep the product when you remove sample data." />}
            <Field name="slug" label="Web address" optional defaultValue={p.slug} hint="Made from the name if empty." />
          </section>
          <section className={box}>
            <h2 className="h3">Finders</h2>
            <Field name="gender" label="For" defaultValue={p.gender ?? "unisex"} options={[{ value: "unisex", label: "Everyone" }, { value: "women", label: "Women" }, { value: "men", label: "Men" }]} />
            <Field name="planet" label="Planet, by tradition" optional defaultValue={p.planet} options={[...new Set([...PLANETS, ...(p.planet ? [p.planet] : [])])]} placeholder="None" />
            <Field name="birthMonth" label="Birth month" optional defaultValue={p.birthMonth} options={MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))} placeholder="None" />
            <Field name="tags" label="Tags" optional defaultValue={p.tags?.join(", ")} hint="Separate with commas. The tag healing adds it to that collection." />
          </section>
        </div>
        <div className="sticky bottom-0 z-10 -mx-5 border-t border-line bg-ivory px-5 py-3 md:mx-0 md:px-0 xl:col-span-2"><Submit className="btn btn-primary max-sm:w-full sm:min-w-56" busy="Saving">{isNew ? "Add product" : "Save product"}</Submit></div>
      </ActionForm>
      {!isNew && <div className="mt-12 border-t border-line pt-6"><Act action={deleteProduct.bind(null, p.id!)} confirm={`Delete ${p.name}? This cannot be undone. Past orders keep their details.`} className="btn btn-danger" busy="Deleting">Delete this product</Act></div>}
    </>
  );
}
