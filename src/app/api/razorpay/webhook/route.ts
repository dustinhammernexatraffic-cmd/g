import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { markPaid } from "@/lib/orders";
import { verifyWebhook } from "@/lib/payments";
import { orders } from "@/lib/schema";

// Razorpay calls this when a payment lands, even if the customer closed the browser.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-razorpay-signature") ?? "")) return NextResponse.json({ ok: false }, { status: 400 });
  const event = JSON.parse(raw);
  const payment = event?.payload?.payment?.entity;
  if (["payment.captured", "order.paid"].includes(event?.event) && payment?.order_id) {
    const [o] = await db.select().from(orders).where(eq(orders.gatewayOrderId, payment.order_id)).limit(1);
    if (o && payment.amount === o.total) await markPaid(o.id, payment.id);
    else if (o) console.error(`Payment ${payment.id} does not match the total of order ${o.number}.`);
  }
  return NextResponse.json({ ok: true });
}
