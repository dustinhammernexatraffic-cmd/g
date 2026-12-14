import { PHOTO } from "../../src/lib/photos";

export const BANNERS = [
  { slot: "announcement", title: "Free insured shipping in India on orders over ₹5,000", ctaHref: "/policies/shipping", sort: 1 },
  { slot: "announcement", title: "Use code WELCOME10 for 10% off, up to ₹5,000", ctaHref: "/shop", sort: 2 },
  { slot: "announcement", title: "Not sure which stone? Book a free consultation", ctaHref: "/consultation", sort: 3 },
  {
    slot: "hero", title: "Discover the Beauty of Nature, Crafted into Elegance.", sort: 1,
    body: "Natural gemstones and fine jewellery, with the weight, treatment and certificate stated on every listing.",
    ctaLabel: "Shop gemstones", ctaHref: "/shop/gemstones",
  },
  {
    slot: "feature", title: "The Emerald Edit", sort: 1, image: PHOTO.emeraldSatin,
    body: "Step cuts, pear drops and diamond halos, matched for colour by hand.",
    ctaLabel: "See the collection", ctaHref: "/shop/jewellery?stone=Emerald",
  },
] as const;

export const COUPONS = [
  { code: "WELCOME10", description: "10% off orders over ₹2,000, up to ₹5,000 off", type: "percent", value: 10, minSubtotal: 200000, maxDiscount: 500000 },
  { code: "FESTIVE2000", description: "₹2,000 off orders over ₹50,000", type: "fixed", value: 200000, minSubtotal: 5000000 },
  { code: "SHIPFREE", description: "Free shipping on any order", type: "shipping", value: 0, minSubtotal: 0 },
] as const;

export const FAQS: [topic: string, q: string, a: string, onProduct?: boolean][] = [
  ["Gemstones", "How do I know a gemstone is natural?", "Each listing says whether a stone is natural or lab-grown. Certified stones come with a report from an independent gem laboratory, and you can look up the report number on our certificate verification page.", true],
  ["Gemstones", "What does treatment mean?", "Many gems are heated, oiled or otherwise treated to improve colour or clarity. This is normal in the trade, but it affects price, so we state the treatment on every listing.", true],
  ["Gemstones", "What is the difference between carat and ratti?", "Carat is the international unit: one carat is 0.2 grams. Ratti is a traditional Indian unit. One ratti is usually taken as about 0.91 carat, although local practice varies. Our listings use carats.", true],
  ["Gemstones", "Are lab-grown stones real?", "Yes. A lab-grown diamond or sapphire has the same chemical make-up as a mined one. It is made in weeks rather than formed in the earth, and it costs less. We always label them."],
  ["Gemstones", "Do astrological stones really work?", "The links between gemstones, planets and personal fortune come from traditional belief. They are not proven by science and we make no promise of results. Many customers value the tradition, and we are glad to help you choose a good-quality stone."],
  ["Jewellery", "Can my ring be resized?", "Most plain-shank rings can be resized by up to two sizes. Full eternity rings and some patterned bands cannot. Contact us before ordering if you are between sizes.", true],
  ["Jewellery", "Is the gold hallmarked?", "Gold jewellery covered by the mandatory hallmarking rules is supplied with the BIS mark, the purity and a HUID number. You can check a HUID in the BIS Care app."],
  ["Jewellery", "How should I look after my jewellery?", "Put jewellery on last and take it off first. Store pieces apart, keep them away from perfume and chlorine, and wipe them with a soft cloth. Each product page has care notes for its stone and metal."],
  ["Orders", "Which payment methods can I use?", "You can pay by UPI, credit card, debit card and net banking. Cash on delivery is available on smaller orders. The options you can use are shown at checkout."],
  ["Orders", "Do I get a GST invoice?", "Yes. A GST invoice is available from your order page once we confirm the order. If you are buying for a business, add your GSTIN at checkout."],
  ["Orders", "Can I cancel my order?", "You can cancel from your order page at any time before it is packed. Made-to-order pieces can be cancelled until work starts."],
  ["Orders", "Do you need my PAN?", "Indian tax rules require a PAN for purchases above ₹2 lakh. If your order is above that amount, we will contact you before we ship. Please do not send your PAN by chat."],
  ["Delivery", "How long does delivery take?", "Ready pieces leave us in 2 to 4 working days and usually arrive 3 to 6 working days later. Made-to-order pieces take longer, and the listing gives the time."],
  ["Delivery", "Is my parcel insured?", "Yes, until it is signed for. If the parcel looks opened or damaged, please do not accept it, and contact us straight away."],
  ["Returns", "What is your return policy?", "You can ask for a return within 10 days of delivery from your order page. The piece must be unworn, with its certificate and seal intact. Custom, engraved and resized pieces cannot be returned."],
];

export const PAGES: { slug: string; title: string; intro: string; body: string }[] = [
  {
    slug: "about",
    title: "About us",
    intro: "We buy stones one at a time, and we tell you what we know about each one.",
    body: `## Our story

Vaidurya takes its name from an old Sanskrit word used for cat's eye and beryl. The idea behind the shop is simple: buying a gemstone should not depend on knowing the right person in the trade.

*Store owner: add your own story here. Say who started the business, when, and where you work.*

## Our gemstone expertise

We look at colour, clarity, cut and weight, and then at the things that are easy to hide: treatment, origin and whether a stone is natural at all. If we are not sure about an origin, we leave it off the listing.

## Jewellery craftsmanship

Each piece starts with the stone. The setting is drawn around its real measurements, then cast or hand-made, set, polished and checked under magnification before it is packed.

## Quality assurance

Every item is weighed, measured and matched to its listing before it ships. Claws are tested, clasps are opened and closed, and the certificate number is compared with the laboratory's record.

## Ethical sourcing

We ask suppliers to tell us where a stone was mined and cut, and we prefer those who can answer. Full traceability is not yet possible for every gem, so we say what we know and do not guess.

## Authenticity and transparency

Natural or lab-grown, heated or unheated, oiled or clean: it is all on the product page. Astrological and healing meanings are shown as traditional belief, never as a promise.

## Our mission and vision

Our mission is to make fine gemstones clear to understand and safe to buy. Our vision is a jewellery trade where full disclosure is the norm.`,
  },
  {
    slug: "shipping",
    title: "Shipping policy",
    intro: "Every parcel is insured and needs a signature.",
    body: `## Where we ship

We ship to addresses in India. Prices are in Indian rupees and include GST.

## Charges

| Order | Charge |
| --- | --- |
| Orders over ₹5,000 | Free |
| Standard delivery | ₹150 |
| North-east states, Jammu and Kashmir, Ladakh and the islands | ₹250 |
| Cash on delivery | ₹99 extra, on orders up to ₹50,000 |

## Dispatch times

Ready pieces leave us in 2 to 4 working days. Made-to-order pieces take as long as the listing says, usually three to six weeks.

## Delivery

The courier needs a signature. Please check the parcel before you sign. If the seal is broken, refuse the parcel and contact us on the same day so that we can make an insurance claim.

## Tracking

We email a tracking number when your order ships. You can also follow it on the [Track order](/track-order) page.`,
  },
  {
    slug: "returns",
    title: "Return and refund policy",
    intro: "You have 10 days from delivery to ask for a return.",
    body: `## What you can return

Unworn pieces in their original packing, with the certificate, tags and security seal intact.

## What you cannot return

- Made-to-order, engraved or resized pieces
- Pieces with a broken seal or a missing certificate
- Nose pins and earrings that have been worn, for hygiene reasons

These limits do not apply if the piece is faulty or is not what you ordered.

## How to start a return

1. Open your order from your account, or from the link in your confirmation email.
2. Choose **Request a return** and tell us the reason.
3. We reply within two working days and arrange an insured pick-up.

## Refunds

We check the piece when it arrives. Refunds go back to your original payment method within 7 working days of that check. For cash on delivery orders we send the refund to a UPI ID or bank account in your name. Shipping and cash on delivery fees are refunded only if the fault was ours.

## Cancellations

You can cancel from the order page until your order is packed.`,
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    intro: "We collect what we need to run the shop and nothing else.",
    body: `*Template: please have this page checked by a lawyer before you launch.*

## What we collect

- **Your details:** name, email, phone and delivery addresses.
- **Your orders:** what you bought, payment status and returns.
- **Files you send us:** for example, design sketches for custom work.

Card, UPI and bank details are entered with our payment provider. We never see or store them.

## Why we use it

To deliver your order, issue a GST invoice, answer your questions, and send news if you subscribed. You can unsubscribe at any time.

## Who we share it with

Our payment provider, couriers, email provider and hosting company, only as far as they need it to do their work. We may also share data when the law requires it.

## Cookies

We use cookies to keep you signed in and to remember your bag, wishlist and discount code. We do not use advertising cookies.

## How long we keep it

Invoices and order records are kept for as long as tax law requires. Other data is deleted when you close your account.

## Your rights

You can ask to see, correct or delete your personal data, and you can withdraw consent. Write to us using the [contact page](/contact).`,
  },
  {
    slug: "terms",
    title: "Terms and conditions",
    intro: "The rules that apply when you use this site or place an order.",
    body: `*Template: please have this page checked by a lawyer before you launch.*

## Orders

An order is accepted when we confirm it. If an item is out of stock or was listed with a clear pricing error, we may cancel the order and refund you in full.

## Prices

Prices are in Indian rupees and include GST. Metal prices move, so listed prices can change. The price on your order confirmation is the one you pay.

## Product descriptions

Gemstones are natural materials. Colour can look different from screen to screen, and weights may vary by up to 2%. Photos may be enlarged to show detail.

## Traditional beliefs

Any astrological or healing meaning on this site describes traditional belief. It is not scientific, medical, legal or financial advice, and we do not guarantee any result.

## Custom work

Custom pieces start after you approve the design and pay the agreed deposit. Small differences from the drawing are normal in hand-made work.

## Reviews and uploads

Please post only your own honest opinions and only images you have the right to use. We check reviews before they appear.

## Governing law

These terms are governed by the laws of India.`,
  },
];

export const POSTS: { slug: string; title: string; topic: string; excerpt: string; image: string; daysOld: number; body: string }[] = [
  {
    slug: "how-to-read-a-gemstone-certificate", title: "How to read a gemstone certificate", topic: "Buying guides", image: PHOTO.garnetTweezers, daysOld: 9,
    excerpt: "Five lines on a lab report tell you most of what you need to know.",
    body: `A gemstone report is a description, not a valuation. It tells you what a stone is and what has been done to it. Here is what to look for.

## Species and variety

This is the identity of the stone. A blue sapphire should read *corundum* for species and *sapphire* for variety. If the report says *synthetic* or *laboratory-grown*, the stone was made by people.

## Weight and measurements

Check both against the listing and, if you can, against the stone. Weight is given in carats to two decimal places. Measurements are the quickest way to confirm that a report belongs to the stone in front of you.

## Treatment

Look for words such as *heated*, *no indications of heating*, *clarity enhanced* or *minor oil*. Two stones that look the same can differ several times in price on this line alone.

## Origin

Origin is an expert opinion based on chemistry and inclusions. Not every report includes it, and not every stone can be placed.

## The report number

Enter the number on the laboratory's own website. The details there should match the paper in your hand.`,
  },
  {
    slug: "heated-or-unheated-sapphire", title: "Heated or unheated: which sapphire should you buy?", topic: "Buying guides", image: PHOTO.blueStones, daysOld: 23,
    excerpt: "Heating is common, permanent and not a fault. It does change the price.",
    body: `Most sapphires on the market have been heated. The process can deepen colour and dissolve fine inclusions, and the result is permanent.

## What heating changes

Colour and clarity can improve. Hardness does not change in any way you would notice, and a heated sapphire needs no special care.

## Why unheated stones cost more

A stone with fine colour straight from the ground is rarer. The price gap grows with size and quality.

## When unheated matters

Some buyers choose unheated stones for astrological use because tradition prefers untouched gems. Collectors prefer them for rarity.

## When heated is the better buy

If you want the best colour for your budget, a heated stone usually wins. Ask for a report either way, so that you know what you are paying for.`,
  },
  {
    slug: "emerald-care", title: "How to care for an emerald", topic: "Care", image: PHOTO.emeraldCluster, daysOld: 41,
    excerpt: "Most emeralds are oiled. That changes how you should clean them.",
    body: `Emeralds score 7.5 to 8 on the Mohs scale, so they resist scratches well. Their natural inclusions make them easier to chip than a sapphire.

## Cleaning

Use lukewarm water, a drop of mild soap and a soft brush. Rinse quickly and pat dry. Do not use ultrasonic or steam cleaners, which can remove the oil that fills fine fissures.

## Wearing

Take an emerald ring off for sport, housework and swimming. Hand sanitiser and perfume can dry out the oil over time.

## Re-oiling

If an emerald starts to look dull or its inclusions become more obvious, a jeweller can clean and re-oil it. For a ring worn often, every few years is normal.`,
  },
  {
    slug: "navaratna-nine-gems", title: "The nine gems of the navaratna", topic: "Tradition", image: PHOTO.sareeGreen, daysOld: 58,
    excerpt: "Why the ruby sits in the middle, and what the other eight stand for in tradition.",
    body: `The navaratna, or nine gems, is one of the oldest settings in Indian jewellery. Each gem stands for one of the nine grahas of traditional astrology.

## The layout

The ruby sits at the centre for the Sun. The other eight are arranged around it by direction: diamond to the east, pearl to the south-east, red coral to the south, hessonite to the south-west, blue sapphire to the west, cat's eye to the north-west, yellow sapphire to the north and emerald to the north-east.

## Choosing stones

A navaratna needs stones that share a size and sit at the same height. Makers usually start with the hardest stone to match, often the cat's eye, and build around it.

## A note on belief

The meanings attached to these gems are traditional and cultural. They are not scientific claims, and no stone can promise a result.`,
  },
];

// Sample reviews show the layout. They are labelled "Sample" on the site and can be removed in one click.
export const REVIEWS: [product: string, rating: number, name: string, city: string, title: string, body: string, featured?: boolean][] = [
  ["blue-sapphire-cushion-310", 5, "Ishani R.", "Pune", "Colour matches the photos", "The colour is even from every angle and the report number checked out on the first try.", true],
  ["blue-sapphire-cushion-310", 4, "Farhan Q.", "Lucknow", "Lovely stone", "Slightly deeper in tone than I expected, but very clean. Packing was excellent."],
  ["emerald-octagon-340", 5, "Meher D.", "Mumbai", "Honest about the oil", "The listing said minor oil and so did the certificate. That is why I bought here.", true],
  ["yellow-sapphire-oval-405", 5, "Raghav T.", "Jaipur", "Good weight for a ring", "Set it in gold with my own jeweller. The cut is neat and the stone is bright."],
  ["yellow-sapphire-oval-405", 4, "Lata N.", "Nagpur", "Happy with it", "Delivery took six days. The stone itself is very good."],
  ["ruby-oval-205", 5, "Arjun P.", "Kochi", "Lively red", "Not too dark, which is hard to find at this size."],
  ["solitaire-engagement-ring", 5, "Kabir and Noor", "Delhi", "She said yes", "They helped with the ring size without giving the secret away. It sits beautifully on the hand.", true],
  ["sapphire-halo-ring", 5, "Tanvi S.", "Hyderabad", "Finer than I hoped", "The halo is delicate and nothing catches on my clothes."],
  ["sapphire-halo-ring", 4, "Priscilla M.", "Goa", "Beautiful ring", "Needed one resize, which was handled quickly."],
  ["ruby-jhumka-earrings", 5, "Vasudha K.", "Chennai", "Light for their size", "I wore them through a full wedding day with no trouble.", true],
  ["pearl-strand-necklace", 5, "Eleanor J.", "Bengaluru", "Well matched pearls", "Even size and lovely lustre. The knots are small and tight."],
  ["pearl-strand-necklace", 4, "Sumitra B.", "Kolkata", "Classic", "A gift for my mother. She wears it every week."],
  ["diamond-tennis-bracelet", 5, "Aparna G.", "Gurugram", "Very secure clasp", "The safety catch gives me confidence to wear it often."],
  ["moonstone-silver-ring", 5, "Devika L.", "Dehradun", "Soft blue glow", "The glow is stronger in person than in the pictures."],
  ["moonstone-silver-ring", 4, "Anika V.", "Indore", "Everyday ring", "Comfortable and simple. I polish it once a month."],
  ["rudraksha-mala-108", 5, "Harish C.", "Rishikesh", "Even beads", "The beads are well matched and the knotting is neat."],
  ["rose-quartz-bracelet", 5, "Zoya A.", "Bhopal", "Pretty colour", "Soft pink and a good fit."],
  ["rose-quartz-bracelet", 4, "Nikita J.", "Surat", "Nice gift", "Bought two for friends. Both liked them."],
  ["tigers-eye-mens-bracelet", 5, "Rohan W.", "Nashik", "Solid beads", "Good weight and the bands really move in the light."],
  ["diamond-mangalsutra", 5, "Pallavi H.", "Thane", "Right for daily wear", "Light and neat. It does not tangle."],
  ["amethyst-cushion-640", 5, "Gayatri M.", "Mysuru", "Deep purple", "Great colour for the price."],
  ["silver-ghungroo-anklet", 4, "Ritu S.", "Udaipur", "Gentle sound", "The bells are soft, not loud. The clasp is a little stiff at first."],
  ["pave-gold-hoops", 5, "Simran O.", "Chandigarh", "Daily favourites", "They close with a firm click and sparkle without being too much."],
  ["birthstone-pendant", 5, "Joel F.", "Panaji", "Easy present", "Chose the month at checkout and it arrived in a lovely box."],
];
