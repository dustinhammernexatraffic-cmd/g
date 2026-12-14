export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
] as const;

// States that use the higher "remote" courier rate.
export const REMOTE_STATES = new Set<string>([
  "Andaman and Nicobar Islands", "Arunachal Pradesh", "Assam", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Sikkim", "Tripura",
]);

export const STATE_GST_CODE: Record<string, string> = {
  "Jammu and Kashmir": "01", "Himachal Pradesh": "02", Punjab: "03", Chandigarh: "04", Uttarakhand: "05", Haryana: "06", Delhi: "07",
  Rajasthan: "08", "Uttar Pradesh": "09", Bihar: "10", Sikkim: "11", "Arunachal Pradesh": "12", Nagaland: "13", Manipur: "14",
  Mizoram: "15", Tripura: "16", Meghalaya: "17", Assam: "18", "West Bengal": "19", Jharkhand: "20", Odisha: "21", Chhattisgarh: "22",
  "Madhya Pradesh": "23", Gujarat: "24", "Dadra and Nagar Haveli and Daman and Diu": "26", Maharashtra: "27", Karnataka: "29", Goa: "30",
  Lakshadweep: "31", Kerala: "32", "Tamil Nadu": "33", Puducherry: "34", "Andaman and Nicobar Islands": "35", Telangana: "36",
  "Andhra Pradesh": "37", Ladakh: "38",
};

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Modern birthstone list used by the jewellery trade. `slugs` point at gemstone sub-categories.
export const BIRTHSTONES: { month: number; stone: string; slugs: string[]; image: string; note: string }[] = [
  { month: 1, stone: "Garnet", slugs: ["garnet"], image: "garnet", note: "Deep red and hard-wearing. An easy stone for a daily ring." },
  { month: 2, stone: "Amethyst", slugs: ["amethyst"], image: "amethyst", note: "Purple quartz, from pale lilac to deep violet." },
  { month: 3, stone: "Aquamarine", slugs: ["aquamarine", "bloodstone"], image: "aquamarine", note: "A clear sea-blue beryl. Bloodstone is the older choice for March." },
  { month: 4, stone: "Diamond", slugs: ["diamond"], image: "diamond", note: "The hardest natural gem, and the usual engagement stone." },
  { month: 5, stone: "Emerald", slugs: ["emerald"], image: "emerald", note: "Green beryl. Small natural inclusions are normal in emeralds." },
  { month: 6, stone: "Pearl", slugs: ["natural-pearl", "moonstone", "alexandrite"], image: "pearl", note: "June has three stones: pearl, moonstone and alexandrite." },
  { month: 7, stone: "Ruby", slugs: ["ruby"], image: "ruby", note: "Red corundum, second only to diamond in hardness." },
  { month: 8, stone: "Peridot", slugs: ["peridot", "spinel"], image: "peridot", note: "Fresh olive green. Spinel is the second August stone." },
  { month: 9, stone: "Sapphire", slugs: ["blue-sapphire", "yellow-sapphire"], image: "sapphire", note: "Best known in blue, and found in almost every other colour." },
  { month: 10, stone: "Opal", slugs: ["opal", "tourmaline"], image: "opal", note: "Shifting colour in every stone. Tourmaline is the tougher option." },
  { month: 11, stone: "Citrine", slugs: ["citrine", "topaz"], image: "citrine", note: "Golden quartz. Topaz is the other November stone." },
  { month: 12, stone: "Tanzanite", slugs: ["tanzanite", "turquoise"], image: "tanzanite", note: "Violet-blue, found only in Tanzania. Turquoise is the traditional pick." },
];

// Navaratna: the nine stones and planets, laid out as in a traditional navaratna setting
// (ruby at the centre, the other eight by compass direction, north at the top).
export const NAVARATNA: { slug: string; stone: string; local: string; planet: string; graha: string; image: string }[] = [
  { slug: "cats-eye", stone: "Cat's Eye", local: "लहसुनिया", planet: "Ketu", graha: "South lunar node", image: "catseye" },
  { slug: "yellow-sapphire", stone: "Yellow Sapphire", local: "पुखराज", planet: "Jupiter", graha: "Guru", image: "ysapphire" },
  { slug: "emerald", stone: "Emerald", local: "पन्ना", planet: "Mercury", graha: "Budh", image: "emerald" },
  { slug: "blue-sapphire", stone: "Blue Sapphire", local: "नीलम", planet: "Saturn", graha: "Shani", image: "sapphire" },
  { slug: "ruby", stone: "Ruby", local: "माणिक", planet: "Sun", graha: "Surya", image: "ruby" },
  { slug: "diamond", stone: "Diamond", local: "हीरा", planet: "Venus", graha: "Shukra", image: "diamond" },
  { slug: "hessonite-garnet", stone: "Hessonite", local: "गोमेद", planet: "Rahu", graha: "North lunar node", image: "hessonite" },
  { slug: "red-coral", stone: "Red Coral", local: "मूंगा", planet: "Mars", graha: "Mangal", image: "coral" },
  { slug: "natural-pearl", stone: "Pearl", local: "मोती", planet: "Moon", graha: "Chandra", image: "pearl" },
];

export const ZODIAC: { sign: string; rashi: string; dates: string; ruler: string; slugs: string[] }[] = [
  { sign: "Aries", rashi: "Mesh", dates: "21 Mar to 19 Apr", ruler: "Mars", slugs: ["red-coral", "diamond"] },
  { sign: "Taurus", rashi: "Vrishabh", dates: "20 Apr to 20 May", ruler: "Venus", slugs: ["diamond", "emerald"] },
  { sign: "Gemini", rashi: "Mithun", dates: "21 May to 20 Jun", ruler: "Mercury", slugs: ["emerald", "agate"] },
  { sign: "Cancer", rashi: "Kark", dates: "21 Jun to 22 Jul", ruler: "Moon", slugs: ["natural-pearl", "moonstone"] },
  { sign: "Leo", rashi: "Simha", dates: "23 Jul to 22 Aug", ruler: "Sun", slugs: ["ruby", "peridot"] },
  { sign: "Virgo", rashi: "Kanya", dates: "23 Aug to 22 Sep", ruler: "Mercury", slugs: ["emerald", "blue-sapphire"] },
  { sign: "Libra", rashi: "Tula", dates: "23 Sep to 22 Oct", ruler: "Venus", slugs: ["diamond", "opal"] },
  { sign: "Scorpio", rashi: "Vrishchik", dates: "23 Oct to 21 Nov", ruler: "Mars", slugs: ["red-coral", "topaz"] },
  { sign: "Sagittarius", rashi: "Dhanu", dates: "22 Nov to 21 Dec", ruler: "Jupiter", slugs: ["yellow-sapphire", "turquoise"] },
  { sign: "Capricorn", rashi: "Makar", dates: "22 Dec to 19 Jan", ruler: "Saturn", slugs: ["blue-sapphire", "garnet"] },
  { sign: "Aquarius", rashi: "Kumbh", dates: "20 Jan to 18 Feb", ruler: "Saturn", slugs: ["blue-sapphire", "amethyst"] },
  { sign: "Pisces", rashi: "Meen", dates: "19 Feb to 20 Mar", ruler: "Jupiter", slugs: ["yellow-sapphire", "aquamarine"] },
];

export const BELIEF_NOTE =
  "Astrological and healing associations come from traditional belief. They are not scientifically proven, and no stone can guarantee a result or replace medical, legal or financial advice.";
