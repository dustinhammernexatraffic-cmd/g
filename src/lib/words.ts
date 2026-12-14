const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const under100 = (n: number) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim());

function spell(n: number): string {
  const parts: string[] = [];
  for (const [size, name] of [[1e7, "crore"], [1e5, "lakh"], [1e3, "thousand"], [100, "hundred"]] as const) {
    if (n >= size) { parts.push(`${size === 1e7 ? spell(Math.floor(n / size)) : under100(Math.floor(n / size))} ${name}`); n %= size; }
  }
  if (n) parts.push(under100(n));
  return parts.join(" ");
}

// 12345600 paise becomes "One lakh twenty three thousand four hundred fifty six rupees only".
export function rupeesInWords(paise: number) {
  const rupees = Math.floor(paise / 100), rest = paise % 100;
  const text = `${spell(rupees) || "zero"} rupees${rest ? ` and ${under100(rest)} paise` : ""} only`;
  return text[0].toUpperCase() + text.slice(1);
}
