import Link from "next/link";
import { Mark } from "./ui/bits";

export const Missing = ({ home = "/", cta = "Go to the homepage" }: { home?: string; cta?: string }) => (
  <div className="wrap grid min-h-[60dvh] content-center justify-items-center py-20 text-center">
    <Mark className="size-16 text-champagne-600" />
    <h1 className="h1 mt-7">We cannot find that page</h1>
    <p className="mt-3 max-w-md text-soft">It may have moved, or the piece may have been sold.</p>
    <p className="mt-8 flex flex-wrap justify-center gap-3"><Link href={home} className="btn btn-primary">{cta}</Link>{home === "/" && <Link href="/shop" className="btn btn-line">Browse the shop</Link>}</p>
  </div>
);
