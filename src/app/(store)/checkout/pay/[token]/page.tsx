import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PayPanel } from "@/components/cart/pay-panel";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { razorpayEnabled, razorpayKeyId, testPaymentsEnabled } from "@/lib/payments";
import { orders } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Payment", robots: { index: false }, referrer: "no-referrer" };

export default async function Pay({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [o] = await db.select().from(orders).where(eq(orders.accessToken, token)).limit(1);
  if (!o) notFound();
  if (o.status !== "pending_payment") redirect(`/order/${o.number}?key=${o.accessToken}`);
  const s = await getSettings();
  const usable = o.paymentMethod === "razorpay" ? razorpayEnabled() && o.gatewayOrderId : testPaymentsEnabled();
  return (
    <div className="wrap max-w-2xl! py-14 md:py-20">
      <h1 className="h1">Payment</h1>
      <p className="mt-3 mb-8 text-lg text-soft">Order {o.number}, {money(o.total)}. Your pieces are held for 45 minutes.</p>
      {usable ? (
        <PayPanel token={token} amount={money(o.total)} razorpay={o.paymentMethod === "razorpay" ? { key: razorpayKeyId(), orderId: o.gatewayOrderId!, amount: o.total, brand: s.brandName, number: o.number, name: o.address.name, email: o.email, phone: o.phone } : null} />
      ) : <p>Online payment is not available for this order. Please <Link href="/contact" className="link">contact us</Link>.</p>}
      <p className="mt-8"><Link href="/cart" className="link">Back to your bag</Link></p>
    </div>
  );
}
