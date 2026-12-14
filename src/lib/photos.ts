// Lifestyle photos from Unsplash, free to use. Swap them for your own in this file or in Admin.
const U = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1800&q=80`;
export const PHOTO = {
  emeraldSatin: U("1793867146972-bd971cc599d4"),
  sapphireSatin: U("1793867146887-f47a20ff26a1"),
  ringOnBlue: U("1723522938754-8e795c10ee6d"),
  sketchGold: U("1777126413571-8ec9bf884245"),
  sketchRuby: U("1777126413547-10124c595c84"),
  benchSaw: U("1786840320410-a7bec09c393c"),
  benchSetting: U("1599071338288-49173359e0fd"),
  sareeGreen: U("1688382654723-a7366006519b"),
  sareeTeal: U("1679006831648-7c9ea12e5807"),
  bride: U("1756483560049-e7b2208f99a0"),
  bangles: U("1762162089047-97e09435984d"),
  ringsNavy: U("1599708978061-501091150ec9"),
  earring: U("1721206625539-42e1f345a468"),
  blueStones: U("1613843351058-1dd06fda7c02"),
  emeraldCluster: U("1721561709651-8f5f6688b50d"),
  garnetTweezers: U("1705575567619-c9774a05852d"),
};

// The product picture that stands for each stone in the finders and on the homepage.
const STONE: Record<string, string> = {
  garnet: "garnet-round-290", amethyst: "amethyst-cushion-640", aquamarine: "aquamarine-octagon-450", diamond: "diamond-round-070", emerald: "emerald-octagon-340",
  pearl: "natural-pearl-round-620", ruby: "ruby-oval-205", peridot: "peridot-oval-320", sapphire: "blue-sapphire-cushion-310", opal: "opal-oval-330", citrine: "citrine-oval-580",
  tanzanite: "tanzanite-pear-280", catseye: "cats-eye-oval-420", ysapphire: "yellow-sapphire-oval-405", hessonite: "hessonite-oval-510", coral: "red-coral-oval-650",
};
const LIGHT_SECOND = new Set(["diamond", "pearl", "opal"]); // these are shot on navy first
export const stoneImage = (key: string, on: "navy" | "ivory" = "ivory") => `/products/${STONE[key]}-${LIGHT_SECOND.has(key) === (on === "navy") ? 1 : 2}.webp`;
