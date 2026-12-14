import type { Product } from "./schema";

const ULTRASONIC_OK = new Set(["Diamond", "Ruby", "Blue Sapphire", "Yellow Sapphire", "Spinel"]);
const POROUS = new Set(["Turquoise", "Lapis Lazuli", "Malachite", "Amazonite", "Opal"]);
const ORGANIC = new Set(["Natural Pearl", "Pearl", "Red Coral"]);
const SOFT = new Set(["Fluorite", "Tanzanite", "Moonstone", "Labradorite", "Sunstone", "Peridot"]);

// Care notes based on the stone and metal of the piece.
export function careNotes(p: Pick<Product, "gemstone" | "metal" | "kind" | "name" | "treatment">) {
  const g = p.gemstone ?? "";
  const out: string[] = [];
  if (/rudraksha/i.test(p.name)) out.push("Keep the beads dry. Take them off before bathing, and brush gently with a little sandalwood or mustard oil a few times a year.");
  if (ORGANIC.has(g)) out.push("Wipe with a soft damp cloth after wearing. Keep away from perfume, hair spray and acids, which dull the surface for good.");
  else if (POROUS.has(g)) out.push("This stone is porous. Clean with a damp cloth only, and keep it away from soap, oils and long soaking.");
  else if (g === "Emerald") out.push("Clean with lukewarm water and a soft cloth. Do not use steam, ultrasonic cleaners or hot water, as they can remove the oil.");
  else if (SOFT.has(g)) out.push("Clean with lukewarm soapy water and a soft cloth. Avoid knocks and sudden changes of temperature.");
  else if (g) out.push(`Clean with lukewarm water, mild soap and a soft brush.${ULTRASONIC_OK.has(g) && p.treatment !== "Glass-filled" ? " Dry with a lint-free cloth." : " Avoid steam and ultrasonic cleaners."}`);
  if (p.metal === "Silver") out.push("Silver darkens with air. Store it in the pouch and use a silver cloth to bring the shine back.");
  else if (p.metal) out.push("Gold can be wiped with a soft cloth. Have claws and clasps checked once a year.");
  out.push("Store each piece on its own, so that harder stones do not scratch softer ones.");
  return out;
}
