import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/product-card";
import { BuyBox } from "@/components/product/buy-box";
import { Gallery } from "@/components/product/gallery";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { ReviewForm } from "@/components/product/review-form";
import { BeliefNote, Crumbs, JsonLd, Stars } from "@/components/ui/bits";
import { ArrowUUpLeftIcon, SealCheckIcon, TruckIcon } from "@/components/ui/icons";
import { getUser, siteUrl } from "@/lib/auth";
import { careNotes } from "@/lib/care";
import { getProduct, related } from "@/lib/catalog";
import { db } from "@/lib/db";
import { formatDate, money, pieceName, plural } from "@/lib/format";
import { faqs } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getProduct((await params).slug);
  if (!r) return {};
  return { title: r.product.name, description: r.product.summary, alternates: { canonical: `/product/${r.product.slug}` }, openGraph: { title: r.product.name, description: r.product.summary, images: r.images[0] ? [r.images[0].url] : undefined } };
}

export default async function ProductPage({ params }: Props) {
  const r = await getProduct((await params).slug);
  if (!r) notFound();
  const { product: p, images, reviews, category, parent, rating } = r;
  const [s, user, similar, questions] = await Promise.all([getSettings(), getUser(), related(p), db.select().from(faqs).where(eq(faqs.onProduct, true)).orderBy(asc(faqs.sort))]);
  const freeShip = p.price >= s.freeShippingOver;
  const isStone = p.kind === "gemstone";

  const groups: [string, [string, React.ReactNode][]][] = [
    [p.kind === "spiritual" ? "Bead or stone" : "Gemstone", [["Stone", p.gemstone], ["Weight", p.carat && `${p.carat} ct${isStone ? ` (${(p.carat / 5).toFixed(2)} g)` : ""}`], ["Shape", p.shape], ["Cut", p.cut], ["Colour", p.colour], ["Size", p.dimensions], ["Origin", p.origin]]],
    ["Authenticity", [["Natural or lab-grown", p.creation], ["Treatment", p.treatment === "None" ? "None known" : p.treatment], ["Certificate", p.certified ? `${p.certLab ?? "Laboratory report"}${p.certNumber ? `, ${p.certNumber}` : ""}` : p.gemstone ? "Not included" : null]]],
    ["Metal and make", [["Metal", p.metal], ["Purity", p.purity], ["Type", p.jewelleryType], ["Total weight", !isStone && p.grams ? `${p.grams} g` : null], ["For", p.kind === "jewellery" ? { women: "Women", men: "Men", unisex: "Anyone" }[p.gender] : null], ["Product code", p.sku]]],
  ];
  const real = reviews.filter((x) => !x.isSample);

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.summary, sku: p.sku, image: images.map((i) => new URL(i.url, siteUrl()).href), brand: { "@type": "Brand", name: s.brandName },
          offers: { "@type": "Offer", price: (p.price / 100).toFixed(2), priceCurrency: "INR", availability: `https://schema.org/${p.stock > 0 ? "InStock" : "OutOfStock"}`, url: `${siteUrl()}/product/${p.slug}` },
          ...(real.length && { aggregateRating: { "@type": "AggregateRating", ratingValue: (real.reduce((n, x) => n + x.rating, 0) / real.length).toFixed(1), reviewCount: real.length } }),
        }}
      />
      <div className="wrap pt-6 pb-14 md:pt-8 md:pb-20">
        <Crumbs items={[...(parent ? [{ label: parent.name, href: `/shop/${parent.slug}` }, { label: category.name, href: `/shop/${parent.slug}/${category.slug}` }] : [{ label: category.name, href: `/shop/${category.slug}` }]), { label: p.name }]} />
        <div className="mt-6 grid gap-9 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-26 lg:self-start"><Gallery images={images.map((i) => ({ url: i.url, alt: i.alt || p.name }))} /></div>
          <div>
            <h1 className="h2">{pieceName(p.name)}</h1>
            <p className="mt-3 text-lg text-soft">{p.summary}</p>
            {reviews.length > 0 && <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-soft hover:text-ink"><Stars value={rating} /> {rating.toFixed(1)} from {plural(reviews.length, "review")}</a>}
            <div className="mt-7">
              <BuyBox id={p.id} name={p.name} price={p.price} was={p.comparePrice} stock={p.stock} options={p.options} note={freeShip ? "Price includes GST and insured shipping." : `Price includes GST. Insured shipping from ${money(s.shippingStandard)}.`} />
            </div>
            <ul className="mt-8 grid gap-4 border-t border-line pt-7">
              {p.certified && (
                <li className="flex gap-3.5"><SealCheckIcon size={24} className="mt-0.5 shrink-0 text-emerald" /><div><p className="font-medium">Comes with a laboratory report</p>{p.certNumber && <p className="text-soft">Number {p.certNumber}. <Link href={`/certificate-verification?number=${encodeURIComponent(p.certNumber)}`} className="link">Check it now</Link></p>}</div></li>
              )}
              <li className="flex gap-3.5"><TruckIcon size={24} className="mt-0.5 shrink-0 text-emerald" /><div><p className="font-medium">Leaves us in {s.dispatchDays}</p><p className="text-soft">Insured, tracked and signed for. <Link href="/policies/shipping" className="link">Shipping details</Link></p></div></li>
              <li className="flex gap-3.5"><ArrowUUpLeftIcon size={24} className="mt-0.5 shrink-0 text-emerald" /><div><p className="font-medium">{s.returnDays} days to return it</p><p className="text-soft">Unworn, with its seal and report. <Link href="/policies/returns" className="link">Return details</Link></p></div></li>
            </ul>
          </div>
        </div>
      </div>

      <section className="bg-ivory">
        <div className="section wrap grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-20">
          <div>
            <h2 className="h3">About this piece</h2>
            <div className="mt-4 grid gap-4 whitespace-pre-line text-soft">{p.description || p.summary}</div>
            {p.planet && (
              <div className="mt-8 border-l-2 border-champagne-600 pl-4">
                <p className="font-medium">Traditional association: {p.planet}</p>
                <BeliefNote className="mt-1 text-soft" />
              </div>
            )}
            {!p.planet && p.tags.includes("healing") && <BeliefNote className="mt-8 border-l-2 border-champagne-600 pl-4 text-soft" />}
            {p.isSample && s.sampleNotice && <p className="mt-6 text-[0.95rem] text-soft">This is a sample listing. The picture is a computer image.</p>}
          </div>
          <div className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
            {groups.map(([title, rows]) => {
              const shown = rows.filter(([, v]) => v);
              return shown.length > 0 && (
                <div key={title}>
                  <h3 className="h3">{title}</h3>
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5">{shown.map(([k, v]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
                </div>
              );
            })}
            <div><h3 className="h3">Care</h3><ul className="mt-3 grid gap-2.5 text-soft">{careNotes(p).map((c) => <li key={c}>{c}</li>)}</ul></div>
          </div>
        </div>
      </section>

      <section id="reviews" className="section wrap grid gap-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <h2 className="h2">Reviews</h2>
          {reviews.length ? (
            <>
              <p className="mt-3 flex items-center gap-2.5 text-soft"><Stars value={rating} size={20} /> {rating.toFixed(1)} out of 5, from {plural(reviews.length, "review")}</p>
              <ul className="mt-8 grid gap-8">
                {reviews.map((x) => (
                  <li key={x.id}>
                    <Stars value={x.rating} />
                    <h3 className="mt-1 font-medium">{x.title}</h3>
                    <p className="mt-1 max-w-[62ch]">{x.body}</p>
                    <p className="mt-1.5 text-[0.95rem] text-soft">{x.name}{x.city && `, ${x.city}`}, {formatDate(x.createdAt)}{x.verified && ". Verified purchase"}{x.isSample && ". Sample review"}</p>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="mt-3 text-soft">No reviews yet. If you own this piece, tell others what it is like.</p>}
          <ReviewForm productId={p.id} name={user?.name} />
        </div>
        <div>
          <h2 className="h2">Questions</h2>
          <div className="mt-5">
            {questions.map((q) => (
              <details key={q.id} className="group border-b border-line">
                <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-3 font-medium after:text-2xl after:leading-none after:font-light after:content-['+'] group-open:after:content-['−']">{q.question}</summary>
                <p className="pb-5 text-soft">{q.answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-soft">Something else? <Link href="/contact" className="link">Ask us directly</Link></p>
        </div>
      </section>

      {similar.length > 0 && (
        <section className="wrap pb-16 md:pb-24">
          <h2 className="h2 mb-9">You may also like</h2>
          <ProductGrid items={similar} className="grid-cols-2 lg:grid-cols-4" />
        </section>
      )}
      <RecentlyViewed current={p.id} />
    </>
  );
}
