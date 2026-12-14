"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { endAllSessions, getUser, requireUser, startSession } from "@/lib/auth";
import { INDIAN_STATES } from "@/lib/constants";
import { db } from "@/lib/db";
import { addressSchema, optional, parseForm, passwordField, phoneField, required, typedValues, type FormState } from "@/lib/form";
import { cancelOrder, getOrderItems } from "@/lib/orders";
import { hashPassword, verifyPassword } from "@/lib/password";
import { allow } from "@/lib/rate-limit";
import { addresses, orderEvents, orders, returns, users } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

export async function saveAddress(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, state } = parseForm(addressSchema.extend({ id: z.coerce.number().int().optional(), label: required("Label", 30), isDefault: z.string().optional() }), form);
  if (state) return state;
  if (!(INDIAN_STATES as readonly string[]).includes(data.state)) return { ok: false, message: "Please check the marked fields.", errors: { state: "Choose a state from the list." }, values: typedValues(form) };
  const { id, isDefault, ...rest } = data;
  const values = { ...rest, line2: rest.line2 ?? null };
  const own = eq(addresses.userId, user.id);
  const existing = await db.select().from(addresses).where(own);
  if (!id && existing.length >= 20) return { ok: false, message: "You can save up to 20 addresses." };
  const makeDefault = Boolean(isDefault) || existing.length === 0;
  if (makeDefault) await db.update(addresses).set({ isDefault: false }).where(own);
  if (id) await db.update(addresses).set({ ...values, ...(makeDefault ? { isDefault: true } : {}) }).where(and(own, eq(addresses.id, id)));
  else await db.insert(addresses).values({ ...values, userId: user.id, isDefault: makeDefault });
  revalidatePath("/account", "layout");
  return { ok: true, message: "Address saved." };
}

export async function deleteAddress(id: number) {
  const user = await requireUser();
  await db.delete(addresses).where(and(eq(addresses.userId, user.id), eq(addresses.id, Number(id) || 0)));
  revalidatePath("/account", "layout");
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, state } = parseForm(z.object({ name: required("Your name"), phone: z.union([z.literal(""), phoneField]).optional() }), form);
  if (state) return state;
  await db.update(users).set({ name: data.name, phone: data.phone || null }).where(eq(users.id, user.id));
  revalidatePath("/account", "layout");
  return { ok: true, message: "Your details are saved." };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data, state } = parseForm(z.object({ currentPassword: z.string().min(1, "Enter your current password."), password: passwordField }), form);
  if (state) return state;
  if (!(await allow("password", 8, 30))) return { ok: false, message: "Too many attempts. Please wait and try again." };
  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!(await verifyPassword(data.currentPassword, row.passwordHash))) return { ok: false, message: "Please check the marked fields.", errors: { currentPassword: "That is not your current password." } };
  await db.update(users).set({ passwordHash: await hashPassword(data.password) }).where(eq(users.id, user.id));
  await endAllSessions(user.id);
  await startSession(user.id);
  return { ok: true, message: "Password changed. Other devices have been signed out." };
}

// An order can be opened by its owner, or with the private key from the confirmation email.
async function findOwnOrder(form: FormData) {
  const [o] = await db.select().from(orders).where(eq(orders.number, String(form.get("number") ?? ""))).limit(1);
  if (!o) return null;
  const user = await getUser();
  return o.accessToken === String(form.get("key") ?? "") || (user && o.userId === user.id) ? o : null;
}

export async function cancelMyOrder(_: FormState, form: FormData): Promise<FormState> {
  const o = await findOwnOrder(form);
  if (!o) return { ok: false, message: "We could not find that order." };
  if (!["pending_payment", "placed", "confirmed"].includes(o.status)) return { ok: false, message: "This order can no longer be cancelled online. Please contact us." };
  await cancelOrder(o.id, o.paymentStatus === "paid" ? "You cancelled this order. We will refund your payment." : "You cancelled this order.");
  revalidatePath(`/order/${o.number}`);
  return { ok: true, message: "Your order has been cancelled." };
}

export async function requestReturn(_: FormState, form: FormData): Promise<FormState> {
  const o = await findOwnOrder(form);
  if (!o) return { ok: false, message: "We could not find that order." };
  const s = await getSettings();
  const open = o.status === "delivered" && o.deliveredAt && Date.now() - o.deliveredAt.getTime() < s.returnDays * 86_400_000;
  if (!open) return { ok: false, message: `Returns are open for ${s.returnDays} days after delivery.` };
  const { data, state } = parseForm(z.object({ reason: required("A reason"), details: optional(1500) }), form);
  if (state) return state;
  const items = await getOrderItems(o.id);
  const earlier = (await db.select().from(returns).where(eq(returns.orderId, o.id))).filter((r) => r.status !== "rejected").flatMap((r) => r.items.map((i) => i.orderItemId));
  const chosen = form.getAll("item").map(Number);
  const picked = items.filter((i) => chosen.includes(i.id) && !earlier.includes(i.id));
  if (!picked.length) return { ok: false, message: "Choose at least one piece to return.", values: { reason: data.reason, details: data.details ?? "" } };
  await db.insert(returns).values({
    orderId: o.id,
    reason: data.reason,
    details: data.details ?? "",
    items: picked.map((i) => ({ orderItemId: i.id, quantity: i.quantity })),
    refundAmount: picked.reduce((n, i) => n + i.unitPrice * i.quantity - i.discount, 0),
  });
  await db.insert(orderEvents).values({ orderId: o.id, status: "return_requested", message: `Return requested for ${picked.map((i) => i.name).join(", ")}.` });
  revalidatePath(`/order/${o.number}`);
  return { ok: true, message: "We have your request and will reply within two working days." };
}
