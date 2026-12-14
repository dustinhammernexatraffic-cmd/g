import { and, asc, desc, eq } from "drizzle-orm";
import Image from "@/components/photo";
import Link from "next/link";
import { HeroGem } from "@/components/hero-gem/hero-gem";
import { Birthstones } from "@/components/home/birthstones";
import { Newsletter } from "@/components/home/newsletter";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { BeliefNote, JsonLd, SectionHead, Stars } from "@/components/ui/bits";
import { InstagramLogoIcon } from "@/components/ui/icons";
import { Rail } from "@/components/ui/rail";
import { Tabs } from "@/components/ui/tabs";
import { siteUrl } from "@/lib/auth";
import { cardsByIds, getCategoryTree, pick } from "@/lib/catalog";
import { NAVARATNA } from "@/lib/constants";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { PHOTO, stoneImage } from "@/lib/photos";
import { banners, products, reviews } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

const BENTO = ["col-span-2 lg:row-span-2", "", "", "", "", "", "", "col-span-2"];
const BENTO_ORDER = ["precious-gemstones", "rings", "necklaces", "earrings", "bracelets", "semi-precious-gemstones", "rudraksha", "other-jewellery"];

const GALLERY: [string, string, string][] = [
  [PHOTO.sareeGreen, "Gold jewellery worn with a green saree", "md:row-span-2"],
  [PHOTO.ringsNavy, "Rings on a dark blue surface", ""],
  [PHOTO.bangles, "Stacked bangles on a wrist", ""],
  [PHOTO.bride, "A bride wearing traditional jewellery", "md:col-span-2 md:row-span-2"],
  [PHOTO.benchSaw, "A jeweller at work with a fine saw", ""],
  [PHOTO.earring, "A close view of an earring", ""],
];

export default async function Home() {
  const [s, tree, heroRows, featureRows, best, newGems, newJewels, newSpirit, quotes, emeralds] = await Promise.all([
    getSettings(),
    getCategoryTree(),
    db.select().from(banners).where(and(eq(banners.slot, "hero"), eq(banners.active, true))).orderBy(asc(banners.sort)).limit(1),
    db.select().from(banners).where(and(eq(banners.slot, "feature"), eq(banners.active, true))).orderBy(asc(banners.sort)).limit(1),
    pick({ kind: "gemstone", collection: "bestsellers" }, 10),
    pick({ kind: "gemstone" }, 4, "newest"),
    pick({ kind: "jewellery" }, 4, "newest"),
    pick({ kind: "spiritual" }, 4, "newest"),
    db.select({ r: reviews, product: products.name, slug: products.slug }).from(reviews).innerJoin(products, eq(products.id, reviews.productId)).where(and(eq(reviews.status, "approved"), eq(reviews.featured, true))).orderBy(desc(reviews.createdAt)).limit(4),
    db.select({ id: products.id }).from(products).where(and(eq(products.status, "active"), eq(products.kind, "jewellery"), eq(products.featured, true))).orderBy(desc(products.gemstone), desc(products.sold)),
  ]);
  const hero = heroRows[0];
  const feature = featureRows[0];
  const inFeature = /stone=Emerald/.test(feature?.ctaHref ?? "")
    ? await db.select({ id: products.id }).from(products).where(and(eq(products.status, "active"), eq(products.kind, "jewellery"), eq(products.gemstone, "Emerald"))).orderBy(desc(products.sold))
    : [];
  const featured = await cardsByIds([...new Set([...inFeature, ...emeralds].map((x) => x.id))].slice(0, 4));
  const cells = [...tree].sort((a, b) => ((BENTO_ORDER.indexOf(a.slug) + 99) % 99) - ((BENTO_ORDER.indexOf(b.slug) + 99) % 99));
  const [lead, ...others] = quotes;
  const arrivals = ([["Gemstones", newGems], ["Jewellery", newJewels], ["Rudraksha", newSpirit]] as const).filter(([, items]) => items.length > 0);

  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "JewelryStore", name: s.brandName, url: siteUrl(), ...(s.phone && { telephone: s.phone }), ...(s.email && { email: s.email }), ...(s.address && { address: s.address }) }} />

      {/* Hero */}
      <section className="on-dark overflow-hidden bg-navy text-white">
        <div className="wrap grid items-center gap-x-10 pt-10 pb-12 md:pt-12 lg:min-h-[min(47rem,calc(100dvh-7rem))] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:py-8">
          <div className="relative z-10">
            <h1 className="enter h-display text-[clamp(2.3rem,1.35rem+2.2vw,3.1rem)] lg:text-wrap">{hero?.title ?? s.tagline}</h1>
            {hero?.body && <p className="enter mt-5 max-w-[46ch] text-lg text-mist" style={{ "--i": 1 } as React.CSSProperties}>{hero.body}</p>}
            <div className="enter mt-8 flex flex-wrap gap-3" style={{ "--i": 2 } as React.CSSProperties}>
              <Link href={hero?.ctaHref ?? "/shop"} className="btn btn-gold">{hero?.ctaLabel ?? "Shop all"}</Link>
              <Link href="/finder/gemstone" className="btn btn-line-light">Find your stone</Link>
            </div>
          </div>
          <div className="enter max-lg:mt-2" style={{ "--i": 1 } as React.CSSProperties}>
            {/* A picture from Admin, Banners replaces the turning stone. */}
            {hero?.image ? <div className="cut-lg relative mx-auto aspect-square w-full max-w-[40rem] overflow-hidden max-lg:mt-8"><Image src={hero.image} alt="" fill priority sizes="(min-width: 1024px) 40rem, 92vw" className="object-cover" /></div> : <HeroGem />}
          </div>
        </div>
      </section>

      {/* Shop by category */}
      <section className="section wrap">
        <SectionHead title="Shop by category" href="/shop" cta="Shop all" />
        <ul className="stagger grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 lg:grid-cols-4">
          {cells.map((c, i) => (
            <li key={c.id} className={BENTO[i] ?? ""}>
              <Link href={`/shop/${c.slug}`} className="group flex h-full flex-col">
                <span className={`cut relative block overflow-hidden bg-ivory-200 ${i === 0 ? "aspect-square lg:aspect-auto lg:flex-1" : i === 7 ? "aspect-[2/1] lg:aspect-auto lg:flex-1" : "aspect-square"}`}>
                  {c.image && <Image src={c.image} alt="" fill sizes={i === 0 || i === 7 ? "(min-width: 1024px) 42rem, 100vw" : "(min-width: 1024px) 21rem, 50vw"} className="object-cover transition duration-1000 ease-out group-hover:scale-105" />}
                </span>
                <span className={`mt-3 block font-display leading-tight ${i === 0 ? "text-[1.7rem]" : "text-[1.3rem]"}`}>{c.name}</span>
                <span className={`text-[0.95rem] text-soft ${i ? "lg:truncate" : ""}`}>{i === 0 ? c.description : c.children.slice(0, 2).map((x) => x.name).join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Bestselling gemstones */}
      {best.length > 0 && (
        <section className="section overflow-hidden bg-ivory">
          <Rail
            label="Bestselling gemstones"
            head={
              <div>
                <h2 className="h2">Bestselling gemstones</h2>
                <Link href="/shop/bestsellers" className="link mt-3 inline-block font-medium">See all bestsellers</Link>
              </div>
            }
          >
            {best.map((p) => <li key={p.id} className="w-[62vw] shrink-0 snap-start xs:w-[44vw] sm:w-[34vw] lg:w-[18.5rem]"><ProductCard p={p} sizes="(min-width: 1024px) 19rem, 60vw" /></li>)}
          </Rail>
        </section>
      )}

      {/* Featured collection */}
      {feature && featured.length > 0 && (
        <section className="section wrap grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            {feature.image && (
              <div className="cut-lg relative aspect-4/5 overflow-hidden bg-emerald-50 max-sm:aspect-square">
                <Image src={feature.image} alt="" fill sizes="(min-width: 1024px) 40rem, 100vw" className="object-cover" />
              </div>
            )}
          </div>
          <div>
            <h2 className="h2">{feature.title}</h2>
            <p className="mt-3 max-w-[48ch] text-soft">{feature.body}</p>
            {feature.ctaHref && <Link href={feature.ctaHref} className="btn btn-emerald mt-6">{feature.ctaLabel ?? "See the collection"}</Link>}
            <ProductGrid items={featured} className="mt-10 grid-cols-2 lg:mt-12" />
          </div>
        </section>
      )}

      {/* New arrivals */}
      {arrivals.length > 0 && <section className="wrap pb-16 md:pb-26">
        <SectionHead title="New arrivals" href="/shop/new-arrivals" cta="See everything new" className="mb-5! md:mb-6!" />
        <Tabs
          label="New arrivals by type"
          tabs={arrivals.map(([label, items]) => ({ label, content: <ProductGrid items={items} className="grid-cols-2 lg:grid-cols-4" /> }))}
        />
      </section>}

      {/* Certified natural gemstones */}
      <section className="wrap">
        <div className="cut-lg on-dark grid overflow-hidden bg-emerald text-white lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="px-6 py-12 md:p-14 lg:p-16">
            <h2 className="h2">Certified natural gemstones</h2>
            <p className="mt-4 max-w-[52ch] text-emerald-50">A laboratory report says what a stone is and what has been done to it. Our certified stones ship with theirs, and you can check the number here first.</p>
            <form action="/certificate-verification" className="mt-8 max-w-lg">
              <label htmlFor="cert" className="label">Report number</label>
              <div className="mt-1.5 flex gap-2 max-xs:flex-col">
                <input id="cert" name="number" required autoComplete="off" placeholder={s.sampleNotice ? "SAMPLE-1003" : undefined} className="input border-transparent uppercase placeholder:normal-case" />
                <button className="btn btn-gold">Verify</button>
              </div>
            </form>
            <dl className="mt-10 grid max-w-xl gap-x-8 gap-y-5 sm:grid-cols-2">
              {[["Identity", "Species and variety, natural or lab-grown."], ["Weight and size", "Carats to two decimals, and measurements."], ["Treatment", "Heat, oil or other work, if any was found."], ["Origin", "Given only when the laboratory supports it."]].map(([t, d]) => (
                <div key={t}><dt className="font-display text-xl">{t}</dt><dd className="text-emerald-50">{d}</dd></div>
              ))}
            </dl>
            <Link href="/shop/certified" className="link mt-9 inline-block font-medium">Shop certified stones</Link>
          </div>
          <div className="relative min-h-80 max-lg:order-first max-sm:min-h-64"><Image src={PHOTO.garnetTweezers} alt="A faceted gemstone held in tweezers for inspection" fill sizes="(min-width: 1024px) 38rem, 100vw" className="object-cover" /></div>
        </div>
      </section>

      {/* Birthstones */}
      <section className="section wrap"><Birthstones month={new Date().getMonth() + 1} /></section>

      {/* Astrology and healing */}
      <section className="on-dark bg-navy text-white">
        <div className="section wrap grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-20">
          <div>
            <h2 className="h2">Navaratna: nine stones for nine grahas</h2>
            <p className="mt-4 max-w-[50ch] text-mist">In Jyotish tradition each planet has a gemstone. A navaratna setting puts ruby, the stone of the Sun, at the centre and the other eight around it.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop/astrology" className="btn btn-gold">Astrology collection</Link>
              <Link href="/shop/healing" className="btn btn-line-light">Healing stones</Link>
            </div>
            <p className="mt-5"><Link href="/finder/zodiac" className="link">Find the stone for your zodiac sign</Link></p>
            <BeliefNote className="mt-8 border-l-2 border-champagne pl-4 text-mist" />
          </div>
          <ul className="cut-lg grid grid-cols-3 gap-px overflow-hidden bg-champagne/45 p-px">
            {NAVARATNA.map((n) => (
              <li key={n.slug} className="bg-navy">
                <Link href={`/shop/precious-gemstones/${n.slug}`} className="group flex h-full flex-col pb-3 text-center sm:pb-4">
                  <span className="relative block aspect-square overflow-hidden"><Image src={stoneImage(n.image, "navy")} alt="" fill sizes="(min-width: 1024px) 14rem, 33vw" className="object-cover transition duration-1000 ease-out group-hover:scale-110" /></span>
                  <span className="mt-2 font-display text-lg leading-tight sm:text-xl"><span lang="hi">{n.local}</span></span>
                  <span className="px-1 text-[0.9rem] leading-tight text-mist sm:text-[0.95rem]">{n.stone}, {n.planet}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Custom design */}
      <section className="section overflow-hidden bg-ivory">
        <div className="wrap grid gap-12 lg:grid-cols-12 lg:gap-6">
          <div className="relative pr-[18%] pb-[16%] lg:col-span-6 lg:col-start-7 lg:row-start-1">
            <div className="cut-lg relative aspect-5/4 overflow-hidden"><Image src={PHOTO.sketchGold} alt="A jewellery design drawn by hand" fill sizes="(min-width: 1024px) 38rem, 90vw" className="object-cover" /></div>
            <div className="cut rise absolute right-0 bottom-0 aspect-square w-[46%] overflow-hidden border-8 border-ivory"><Image src={PHOTO.benchSetting} alt="A stone being set at the jeweller's bench" fill sizes="(min-width: 1024px) 20rem, 46vw" className="object-cover" /></div>
          </div>
          <div className="self-center lg:col-span-5 lg:row-start-1">
            <h2 className="h2">Have something in mind? We will draw it.</h2>
            <p className="mt-4 text-soft">Send a sketch, a photo or a few words. We reply with a drawing and a price, and nothing is made until you approve both.</p>
            <ol className="mt-8 grid gap-5">
              {[["Share the idea", "Upload a file or describe the piece, the stone and your budget."], ["Approve the drawing", "Ask for changes until it is right. Then you get a fixed price."], ["We make it", "Most pieces take three to six weeks at the bench."]].map(([t, d], i) => (
                <li key={t} className="grid grid-cols-[2.25rem_1fr] gap-x-3">
                  <span aria-hidden className="font-display text-2xl leading-none text-champagne-600">{i + 1}</span>
                  <div><h3 className="font-display text-xl leading-tight">{t}</h3><p className="mt-1 text-soft">{d}</p></div>
                </li>
              ))}
            </ol>
            <Link href="/custom-design" className="btn btn-primary mt-9">Start a custom design</Link>
          </div>
        </div>
      </section>

      {/* Why choose us */}
      <section className="section wrap grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <h2 className="h1 lg:max-w-[11ch]">What you can expect from us</h2>
        <div className="stagger grid gap-x-12 gap-y-9 sm:grid-cols-2">
          {[
            ["Full disclosure", "Natural or lab-grown, heated or not: it is written on every listing."],
            ["Reports you can check", "Certified stones carry a number that you can look up before you pay."],
            ["Insured to your door", `Every parcel is insured and signed for. Shipping is free over ${money(s.freeShippingOver)}.`],
            [`${s.returnDays} days to decide`, "Look at the piece at home. If it is not right, ask for a return online."],
            ["Payment your way", `UPI, cards and net banking${s.codEnabled ? `, or cash on delivery up to ${money(s.codLimit)}` : ""}.`],
            ["A person to ask", "Book a free consultation and talk through a stone before you choose."],
          ].map(([t, d]) => <div key={t}><h3 className="h3">{t}</h3><p className="mt-2 text-soft">{d}</p></div>)}
        </div>
      </section>

      {/* Reviews */}
      {lead && (
        <section className="section bg-ivory">
          <div className="wrap">
            <h2 className="h3">Customer reviews</h2>
            <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-20">
              <figure>
                <Stars value={lead.r.rating} size={22} />
                <blockquote className="mt-5 max-w-[24ch] font-display text-[clamp(1.6rem,1.2rem+1.7vw,2.6rem)] leading-[1.25] text-balance">“{lead.r.body}”</blockquote>
                <Byline q={lead} />
              </figure>
              <div className="grid content-start gap-8">
                {others.map((q) => (
                  <figure key={q.r.id}>
                    <Stars value={q.r.rating} />
                    <blockquote className="mt-1.5 text-lg">“{q.r.body}”</blockquote>
                    <Byline q={q} />
                  </figure>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Gallery */}
      <section className="section wrap">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5 md:mb-12">
          <div><h2 className="h2">On Instagram</h2><p className="mt-3 text-soft">Pieces being worn, stones under the lamp and work at the bench.</p></div>
          {/^https?:\/\//.test(s.instagram) && <a href={s.instagram} target="_blank" rel="noopener" className="btn btn-line"><InstagramLogoIcon size={20} /> Follow us</a>}
        </div>
        <ul className="grid grid-cols-2 gap-3 md:auto-rows-[15rem] md:grid-cols-5 md:gap-4 lg:auto-rows-[17.5rem]">
          {GALLERY.map(([src, alt, span]) => (
            <li key={src} className={`cut group relative overflow-hidden bg-ivory-200 max-md:aspect-square ${span}`}><Image src={src} alt={alt} fill sizes="(min-width: 768px) 34rem, 50vw" className="object-cover transition duration-1000 ease-out group-hover:scale-105" /></li>
          ))}
        </ul>
      </section>

      {/* Newsletter */}
      <section className="bg-champagne-50">
        <div className="wrap grid items-center gap-8 py-14 md:py-20 lg:grid-cols-2 lg:gap-20">
          <div><h2 className="h2">New stones, by email</h2><p className="mt-3 max-w-[46ch] text-soft">A short note when new stones and pieces are listed, and when a price drops.</p></div>
          <Newsletter />
        </div>
      </section>
    </>
  );
}

const Byline = ({ q }: { q: { r: typeof reviews.$inferSelect; product: string; slug: string } }) => (
  <figcaption className="mt-3 text-soft">
    {q.r.name}{q.r.city && `, ${q.r.city}`}, on <Link href={`/product/${q.slug}`} className="link">{q.product}</Link>
    {q.r.isSample && <span className="block text-[0.9rem]">Sample review</span>}
  </figcaption>
);
