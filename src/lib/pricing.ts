import { REMOTE_STATES } from "./constants";
import type { Coupon, ProductOption } from "./schema";
import type { StoreSettings } from "./settings-defaults";

export type PriceLine = { unitPrice: number; quantity: number; gstRate: number };
export type CouponLike = Pick<Coupon, "code" | "type" | "value" | "minSubtotal" | "maxDiscount" | "usageLimit" | "used" | "startsAt" | "endsAt" | "active">;
export type Quote = {
  subtotal: number;
  discount: number;
  lineDiscounts: number[];
  shipping: number;
  codFee: number;
  tax: number;
  total: number;
  couponCode: string | null;
};

export function variantPrice(base: number, options: ProductOption[], variant: Record<string, string>) {
  return options.reduce((sum, o) => sum + (o.values.find((v) => v.label === variant[o.name])?.delta ?? 0), base);
}

export function couponProblem(c: CouponLike | null | undefined, subtotal: number, now = new Date()): string | null {
  if (!c || !c.active) return "This code is not valid.";
  if (c.startsAt && c.startsAt > now) return "This code is not active yet.";
  if (c.endsAt && c.endsAt < now) return "This code has expired.";
  if (c.usageLimit != null && c.used >= c.usageLimit) return "This code has been fully used.";
  if (subtotal < c.minSubtotal) return `This code needs a subtotal of ₹${(c.minSubtotal / 100).toLocaleString("en-IN")} or more.`;
  return null;
}

// GST already contained in an inclusive amount.
export const gstWithin = (amount: number, rate: number) => Math.round((amount * rate) / (100 + rate));

export function quote(
  lines: PriceLine[],
  s: Pick<StoreSettings, "freeShippingOver" | "shippingStandard" | "shippingRemote" | "codFee">,
  { coupon = null, state, cod = false }: { coupon?: CouponLike | null; state?: string; cod?: boolean } = {},
): Quote {
  const totals = lines.map((l) => l.unitPrice * l.quantity);
  const subtotal = totals.reduce((a, b) => a + b, 0);
  const valid = coupon && !couponProblem(coupon, subtotal) ? coupon : null;

  let discount = 0;
  if (valid?.type === "percent") discount = Math.round((subtotal * valid.value) / 100);
  if (valid?.type === "fixed") discount = valid.value;
  if (valid?.maxDiscount != null && valid.type !== "shipping") discount = Math.min(discount, valid.maxDiscount);
  discount = Math.max(0, Math.min(discount, subtotal));

  // Share the discount across lines so each line carries the right GST. The last line absorbs rounding.
  let left = discount;
  const lineDiscounts = totals.map((t, i) => {
    const d = i === totals.length - 1 ? left : Math.min(left, subtotal ? Math.round((discount * t) / subtotal) : 0);
    left -= d;
    return d;
  });

  const goods = subtotal - discount;
  const base = state && REMOTE_STATES.has(state) ? s.shippingRemote : s.shippingStandard;
  const shipping = !lines.length || goods >= s.freeShippingOver || valid?.type === "shipping" ? 0 : base;
  const codFee = cod && lines.length ? s.codFee : 0;

  const topRate = Math.max(0, ...lines.map((l) => l.gstRate));
  const tax = lines.reduce((sum, l, i) => sum + gstWithin(totals[i] - lineDiscounts[i], l.gstRate), 0) + gstWithin(shipping + codFee, topRate);
  return { subtotal, discount, lineDiscounts, shipping, codFee, tax, total: goods + shipping + codFee, couponCode: valid?.code ?? null };
}
