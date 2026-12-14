import { desc, eq, inArray } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { Empty } from "@/components/ui/bits";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, label, money, plural } from "@/lib/format";
import { orderItems, orders } from "@/lib/schema";

export default async function Orders() {
  const user = await requireUser("/account");
  const list = await db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt), desc(orders.id));
  if (!list.length) return <Empty title="No orders yet" text="When you place an order, you can follow it here." href="/shop" cta="Browse the shop" />;
  const items = await db.select().from(orderItems).where(inArray(orderItems.orderId, list.map((o) => o.id)));
  return (
    <section>
      <h2 className="h2">Orders</h2>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {list.map((o) => {
          const mine = items.filter((i) => i.orderId === o.id);
          return (
            <li key={o.id}>
              <Link href={`/order/${o.number}`} className="group grid grid-cols-[4.5rem_1fr] items-center gap-x-5 gap-y-1 py-5 sm:grid-cols-[4.5rem_1fr_auto]">
                <span className="cut-sm relative row-span-2 aspect-square overflow-hidden bg-ivory-200 sm:row-span-1">{mine[0]?.image && <Image src={mine[0].image} alt="" fill sizes="4.5rem" className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" />}</span>
                <span className="min-w-0"><span className="block font-medium group-hover:underline">{mine[0]?.name}{mine.length > 1 && ` and ${plural(mine.length - 1, "more piece")}`}</span><span className="text-soft">{o.number}, {formatDate(o.createdAt)}</span></span>
                <span className="sm:text-right"><span className="block font-semibold">{money(o.total)}</span><span className={o.status === "cancelled" ? "text-soft" : "text-emerald"}>{label(o.status)}</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
