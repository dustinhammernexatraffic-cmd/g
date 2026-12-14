import Link from "next/link";
import { BELIEF_NOTE } from "@/lib/constants";
import { discountPct, money } from "@/lib/format";
import { CaretRightIcon, StarHalfIcon, StarIcon } from "./icons";

export function Mark({ className = "size-9" }: { className?: string }) {
  // The brand mark: an emerald cut seen from above.
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M21 4h22l17 17v22L43 60H21L4 43V21z" />
      <path d="M26 17h12l9 9v12l-9 9H26l-9-9V26zM21 4l5 13M43 4l-5 13M60 21l-13 5M60 43l-13-5M43 60l-5-13M21 60l5-13M4 43l13-5M4 21l13 5" />
    </svg>
  );
}

export function Price({ price, was, className = "" }: { price: number; was?: number | null; className?: string }) {
  const off = discountPct(price, was);
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className="font-semibold">{money(price)}</span>
      {off > 0 && (
        <>
          <s className="text-[0.9em] text-soft">
            <span className="sr-only">Earlier price </span>
            {money(was!)}
          </s>
          <span className="text-[0.9em] font-medium text-emerald">{off}% off</span>
        </>
      )}
    </span>
  );
}

export function Stars({ value, size = 16, className = "" }: { value: number; size?: number; className?: string }) {
  return (
    <span className={`inline-flex text-champagne-600 ${className}`} role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) =>
        value >= n - 0.25 ? <StarIcon key={n} size={size} weight="fill" /> : value >= n - 0.75 ? <StarHalfIcon key={n} size={size} weight="fill" /> : <StarIcon key={n} size={size} weight="light" />,
      )}
    </span>
  );
}

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-[0.95rem] text-soft">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {[{ label: "Home", href: "/" }, ...items].map((c, i, all) => (
          <li key={i} className="flex items-center gap-1.5">
            {c.href && i < all.length - 1 ? <Link href={c.href} className="hover:text-ink hover:underline">{c.label}</Link> : <span aria-current="page" className="text-ink">{c.label}</span>}
            {i < all.length - 1 && <CaretRightIcon size={12} aria-hidden />}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export const BeliefNote = ({ className = "" }: { className?: string }) => <p className={`max-w-[68ch] text-[0.95rem] ${className}`}>{BELIEF_NOTE}</p>;

export function SectionHead({ title, text, href, cta, className = "" }: { title: string; text?: string; href?: string; cta?: string; className?: string }) {
  return (
    <div className={`mb-9 flex flex-wrap items-end justify-between gap-x-10 gap-y-4 md:mb-12 ${className}`}>
      <div className="max-w-2xl">
        <h2 className="h2">{title}</h2>
        {text && <p className="mt-3 text-soft">{text}</p>}
      </div>
      {href && <Link href={href} className="link font-medium">{cta}</Link>}
    </div>
  );
}

export function PageHead({ title, text, crumbs, children }: { title: string; text?: string; crumbs?: { label: string; href?: string }[]; children?: React.ReactNode }) {
  return (
    <header className="bg-ivory">
      <div className="wrap pt-6 pb-10 md:pt-8 md:pb-14">
        {crumbs && <Crumbs items={crumbs} />}
        <h1 className="h1 mt-6 max-w-4xl">{title}</h1>
        {text && <p className="mt-4 max-w-[62ch] text-lg text-soft">{text}</p>}
        {children}
      </div>
    </header>
  );
}

export function Empty({ title, text, href, cta }: { title: string; text: string; href?: string; cta?: string }) {
  return (
    <div className="cut-lg bg-ivory px-6 py-16 text-center md:py-24">
      <Mark className="mx-auto size-14 text-champagne-600" />
      <h2 className="h3 mt-6">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-soft">{text}</p>
      {href && <Link href={href} className="btn btn-primary mt-7">{cta}</Link>}
    </div>
  );
}

// Structured data for search engines. "<" is escaped so content cannot close the script tag.
export const JsonLd = ({ data }: { data: unknown }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
