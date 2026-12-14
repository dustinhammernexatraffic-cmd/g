import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { getUser } from "./auth";
import { db } from "./db";
import { getOrderItems } from "./orders";
import { orderEvents, orders, returns } from "./schema";

// An order opens for its owner, for an admin, or with the private key from the confirmation email.
export async function openOrder(number: string, key?: string) {
  const [order] = await db.select().from(orders).where(eq(orders.number, number)).limit(1);
  if (!order) return null;
  const user = await getUser();
  if (order.accessToken !== key && !(user && (order.userId === user.id || user.role === "admin"))) return null;
  const [items, events, back] = await Promise.all([
    getOrderItems(order.id),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, order.id)).orderBy(asc(orderEvents.createdAt), asc(orderEvents.id)),
    db.select().from(returns).where(eq(returns.orderId, order.id)).orderBy(desc(returns.id)),
  ]);
  return { order, items, events: events.filter((e) => e.isPublic), returns: back };
}
