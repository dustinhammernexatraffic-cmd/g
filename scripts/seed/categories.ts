// [name, optional Indian name]. Slugs are made from the name.
type Sub = [name: string, local?: string];
export type SeedCategory = {
  slug: string;
  name: string;
  kind: "gemstone" | "spiritual" | "jewellery";
  description: string;
  image: string;
  subs: Sub[];
};

export const CATEGORIES: SeedCategory[] = [
  {
    slug: "precious-gemstones",
    name: "Precious Gemstones",
    kind: "gemstone",
    description: "Ruby, sapphire, emerald, diamond and other fine stones, sold loose and ready to set.",
    image: "/products/blue-sapphire-cushion-310-1.webp",
    subs: [
      ["Ruby", "Manik"], ["Blue Sapphire", "Neelam"], ["Yellow Sapphire", "Pukhraj"], ["Emerald", "Panna"], ["Diamond", "Heera"],
      ["Natural Pearl", "Moti"], ["Red Coral", "Moonga"], ["Hessonite Garnet", "Gomed"], ["Cat's Eye", "Lehsunia"], ["Alexandrite"],
      ["Tanzanite"], ["Spinel"], ["Tourmaline"], ["Aquamarine"], ["Topaz"], ["Opal"],
    ],
  },
  {
    slug: "semi-precious-gemstones",
    name: "Semi-Precious Gemstones",
    kind: "gemstone",
    description: "Quartz, feldspar, chalcedony and other colourful stones at gentle prices.",
    image: "/products/amethyst-cushion-640-1.webp",
    subs: [
      ["Amethyst"], ["Citrine"], ["Peridot"], ["Garnet"], ["Moonstone"], ["Labradorite"], ["Lapis Lazuli"], ["Turquoise"], ["Rose Quartz"],
      ["Smoky Quartz"], ["Clear Quartz"], ["Black Onyx"], ["Agate"], ["Jade"], ["Malachite"], ["Amazonite"], ["Fluorite"], ["Sunstone"],
      ["Carnelian"], ["Bloodstone"], ["Tiger's Eye"],
    ],
  },
  {
    slug: "rudraksha",
    name: "Rudraksha & Spiritual",
    kind: "spiritual",
    description: "Rudraksha beads, malas and crystals for prayer, meditation and daily wear.",
    image: "/products/rudraksha-mala-108-1.webp",
    subs: [
      ["Single Mukhi Rudraksha"], ["Five Mukhi Rudraksha"], ["Seven Mukhi Rudraksha"], ["Eleven Mukhi Rudraksha"], ["Rudraksha Mala"],
      ["Rudraksha Bracelets"], ["Crystal Malas"], ["Healing Crystal Sets"], ["Spiritual Pendants"],
    ],
  },
  {
    slug: "rings",
    name: "Rings",
    kind: "jewellery",
    description: "Engagement rings, daily bands and gemstone rings, made in your size.",
    image: "/products/sapphire-halo-ring-1.webp",
    subs: [
      ["Gemstone Rings"], ["Diamond Rings"], ["Gold Rings"], ["Silver Rings"], ["Engagement Rings"], ["Men's Rings"], ["Women's Rings"],
      ["Astrological Rings"], ["Custom Gemstone Rings"],
    ],
  },
  {
    slug: "necklaces",
    name: "Necklaces & Pendants",
    kind: "jewellery",
    description: "Pendants, pearl strands and statement necklaces.",
    image: "/products/emerald-drop-necklace-1.webp",
    subs: [
      ["Gold Necklaces"], ["Silver Necklaces"], ["Diamond Necklaces"], ["Gemstone Necklaces"], ["Pearl Necklaces"], ["Crystal Pendants"],
      ["Birthstone Pendants"], ["Zodiac Pendants"], ["Custom Pendants"],
    ],
  },
  {
    slug: "earrings",
    name: "Earrings",
    kind: "jewellery",
    description: "Studs, drops, hoops and jhumkas.",
    image: "/products/ruby-jhumka-earrings-1.webp",
    subs: [
      ["Diamond Earrings"], ["Gold Earrings"], ["Silver Earrings"], ["Gemstone Earrings"], ["Pearl Earrings"], ["Stud Earrings"],
      ["Drop Earrings"], ["Hoop Earrings"], ["Traditional Earrings"],
    ],
  },
  {
    slug: "bracelets",
    name: "Bracelets & Bangles",
    kind: "jewellery",
    description: "Tennis bracelets, kadas, bangles and beaded bracelets.",
    image: "/products/ruby-gold-bangles-1.webp",
    subs: [
      ["Gold Bracelets"], ["Silver Bracelets"], ["Diamond Bracelets"], ["Gemstone Bracelets"], ["Crystal Bracelets"], ["Rudraksha Bracelets"],
      ["Pearl Bracelets"], ["Kada"], ["Bangles"],
    ],
  },
  {
    slug: "other-jewellery",
    name: "More Jewellery",
    kind: "jewellery",
    description: "Bridal sets, mangalsutras, brooches, anklets and pieces for men.",
    image: "/products/ruby-bridal-set-1.webp",
    subs: [
      ["Gemstone Brooches"], ["Anklets"], ["Toe Rings"], ["Jewellery Sets"], ["Mangalsutra"], ["Nose Pins"], ["Cufflinks"],
      ["Men's Jewellery"], ["Bridal Jewellery"],
    ],
  },
];
