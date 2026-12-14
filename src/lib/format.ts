const inr0 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inr2 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

export const money = (paise: number) => (paise % 100 === 0 ? inr0.format(paise / 100) : inr2.format(paise / 100));
export const money2 = (paise: number) => inr2.format(paise / 100);
export const discountPct = (price: number, compare?: number | null) =>
  compare && compare > price ? Math.round(((compare - price) / compare) * 100) : 0;

const TZ = "Asia/Kolkata";
export const formatDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
export const formatDateTime = (d: Date) =>
  d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ });

// Keeps "2.05 ct" on one line.
export const pieceName = (s: string) => s.replace(/ ct$/, "\u00a0ct");
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90);

export const STATUS_LABEL: Record<string, string> = {
  pending_payment: "Awaiting payment",
  placed: "Order placed",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  unpaid: "Unpaid",
  paid: "Paid",
  refunded: "Refunded",
  part_refunded: "Partly refunded",
  failed: "Failed",
  requested: "Requested",
  approved: "Approved",
  picked_up: "Picked up",
  rejected: "Rejected",
  cod: "Cash on delivery",
  razorpay: "Razorpay",
  test: "Test payment",
};
export const label = (s: string) => STATUS_LABEL[s] ?? s;
