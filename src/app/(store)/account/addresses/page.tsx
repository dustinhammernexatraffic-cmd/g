import { desc, eq } from "drizzle-orm";
import { AddressBook } from "@/components/address-book";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addresses } from "@/lib/schema";

export default async function Addresses() {
  const user = await requireUser("/account/addresses");
  const list = await db.select().from(addresses).where(eq(addresses.userId, user.id)).orderBy(desc(addresses.isDefault), addresses.id);
  return <AddressBook list={list} name={user.name} phone={user.phone ?? ""} />;
}
