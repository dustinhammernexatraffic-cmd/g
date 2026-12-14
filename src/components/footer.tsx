import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { EnvelopeSimpleIcon, FacebookLogoIcon, InstagramLogoIcon, MapPinIcon, PhoneIcon, PinterestLogoIcon, YoutubeLogoIcon } from "./ui/icons";
import { Mark } from "./ui/bits";

const COLUMNS: [string, [string, string][]][] = [
  ["Shop", [["Shop all", "/shop"], ["Precious gemstones", "/shop/precious-gemstones"], ["Semi-precious gemstones", "/shop/semi-precious-gemstones"], ["Jewellery", "/shop/jewellery"], ["Rudraksha", "/shop/rudraksha"], ["New arrivals", "/shop/new-arrivals"], ["Bestsellers", "/shop/bestsellers"]]],
  ["Services", [["Gemstone finder", "/finder/gemstone"], ["Birthstone finder", "/finder/birthstone"], ["Zodiac finder", "/finder/zodiac"], ["Custom design", "/custom-design"], ["Consultation", "/consultation"], ["Certificate verification", "/certificate-verification"]]],
  ["Help", [["Track order", "/track-order"], ["FAQs", "/faqs"], ["Shipping policy", "/policies/shipping"], ["Return and refund policy", "/policies/returns"], ["Contact", "/contact"]]],
  ["Company", [["About us", "/about"], ["Journal", "/blog"], ["Privacy policy", "/policies/privacy"], ["Terms and conditions", "/policies/terms"]]],
];

export async function Footer() {
  const s = await getSettings();
  const socials = ([[s.instagram, "Instagram", InstagramLogoIcon], [s.facebook, "Facebook", FacebookLogoIcon], [s.pinterest, "Pinterest", PinterestLogoIcon], [s.youtube, "YouTube", YoutubeLogoIcon]] as const).filter(([url]) => /^https?:\/\//.test(url));
  return (
    <footer className="no-print on-dark bg-navy-950 text-white">
      <div className="wrap grid gap-12 pt-16 pb-12 lg:grid-cols-[1.25fr_2.4fr] lg:gap-20 lg:pt-20">
        <div>
          <Mark className="size-14 text-champagne" />
          <p className="mt-5 font-display text-4xl leading-none">{s.brandName}</p>
          <p className="mt-3 max-w-xs text-mist">{s.tagline}</p>
          <ul className="mt-7 grid gap-2.5 text-mist">
            {s.phone && <li><a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-2.5 hover:text-white"><PhoneIcon size={18} /> {s.phone}</a></li>}
            {s.email && <li><a href={`mailto:${s.email}`} className="inline-flex items-center gap-2.5 hover:text-white"><EnvelopeSimpleIcon size={18} /> {s.email}</a></li>}
            {s.address && <li className="flex items-start gap-2.5"><MapPinIcon size={18} className="mt-1 shrink-0" /> <span className="whitespace-pre-line">{s.address}</span></li>}
          </ul>
          {socials.length > 0 && (
            <ul className="mt-6 -ml-2.5 flex">
              {socials.map(([url, name, Icon]) => <li key={name}><a href={url} target="_blank" rel="noopener" aria-label={name} className="grid size-11 place-items-center text-mist hover:text-champagne"><Icon size={24} /></a></li>)}
            </ul>
          )}
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {COLUMNS.map(([title, links]) => (
            <div key={title}>
              <h2 className="font-display text-xl">{title}</h2>
              <ul className="mt-3">{links.map(([l, h]) => <li key={h}><Link href={h} className="block py-1.5 leading-snug text-mist transition-colors hover:text-white">{l}</Link></li>)}</ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="wrap"><div className="flex flex-wrap justify-between gap-x-10 gap-y-3 border-t border-white/15 py-6 text-[0.95rem] text-mist max-sm:pb-24">
        <p>© {new Date().getFullYear()} {s.legalName || s.brandName}{s.gstin && `. GSTIN ${s.gstin}`}</p>
        <p>UPI, cards, net banking{s.codEnabled && " and cash on delivery"}. Prices include GST.</p>
      </div></div>
      {s.sampleNotice && (
        <div className="bg-white/8">
          <p className="wrap py-4 text-[0.95rem] text-mist">Preview store: the products, reviews and certificates shown here are samples, and product pictures are computer images. They will be replaced with real stock before launch.</p>
        </div>
      )}
    </footer>
  );
}
