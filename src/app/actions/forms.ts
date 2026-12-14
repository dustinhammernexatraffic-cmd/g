"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { simpleEmail } from "@/lib/email";
import { filesFrom, saveCustomerFile, UploadError } from "@/lib/files";
import { emailField, optional, parseForm, phoneField, required, typedValues, type FormState } from "@/lib/form";
import { allow } from "@/lib/rate-limit";
import { orderItems, orders, products, requests, reviews, subscribers } from "@/lib/schema";
import { getSettings } from "@/lib/settings";

const tooMany: FormState = { ok: false, message: "Too many messages in a short time. Please try again later." };
// A hidden field that people never see. Bots fill it in.
const isBot = (form: FormData) => Boolean(form.get("website"));
const filled = (o: Record<string, string | undefined>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v)) as Record<string, string>;

async function notifyStore(subject: string, lines: string[]) {
  const s = await getSettings();
  if (s.email) await simpleEmail(s.email, subject, subject, lines.filter(Boolean));
}

export async function subscribe(_: FormState, form: FormData): Promise<FormState> {
  const thanks = { ok: true, message: "Thank you. You are on the list." };
  if (isBot(form)) return thanks;
  const { data, state } = parseForm(z.object({ email: emailField }), form);
  if (state) return { ...state, message: state.errors?.email };
  if (!(await allow("subscribe", 6, 60))) return tooMany;
  await db.insert(subscribers).values({ email: data.email }).onConflictDoNothing();
  return thanks;
}

const person = { name: required("Your name"), email: emailField };
const maybePhone = z.union([z.literal(""), phoneField]).optional();

export async function sendContact(_: FormState, form: FormData): Promise<FormState> {
  const thanks = { ok: true, message: "Thank you. We have your message and will reply within one working day." };
  if (isBot(form)) return thanks;
  const { data, state } = parseForm(z.object({ ...person, phone: maybePhone, subject: required("A subject", 140), message: required("A message", 3000) }), form);
  if (state) return state;
  if (!(await allow("contact", 6, 60))) return tooMany;
  await db.insert(requests).values({ type: "contact", name: data.name, email: data.email, phone: data.phone || null, subject: data.subject, message: data.message });
  await notifyStore(`New message: ${data.subject}`, [`From ${data.name}, ${data.email}`, data.message]);
  return thanks;
}

export async function requestConsultation(_: FormState, form: FormData): Promise<FormState> {
  const thanks = { ok: true, message: "Thank you. We will contact you to confirm a time." };
  if (isBot(form)) return thanks;
  const { data, state } = parseForm(
    z.object({ ...person, phone: phoneField, purpose: required("A purpose"), budget: optional(60), channel: required("How to reach you"), day: optional(40), slot: optional(40), message: optional(2000) }),
    form,
  );
  if (state) return state;
  if (!(await allow("consult", 6, 60))) return tooMany;
  const details = filled({ Purpose: data.purpose, Budget: data.budget, "Contact by": data.channel, Day: data.day, Time: data.slot });
  await db.insert(requests).values({ type: "consultation", name: data.name, email: data.email, phone: data.phone, subject: data.purpose, message: data.message ?? "", details });
  await notifyStore("New consultation request", [`From ${data.name}, ${data.phone}`, ...Object.entries(details).map(([k, v]) => `${k}: ${v}`), data.message ?? ""]);
  return thanks;
}

export async function requestCustom(_: FormState, form: FormData): Promise<FormState> {
  const thanks = { ok: true, message: "Thank you. We will study your idea and send a first reply within two working days." };
  if (isBot(form)) return thanks;
  const { data, state } = parseForm(
    z.object({ ...person, phone: maybePhone, piece: required("The type of piece"), metal: optional(60), stone: optional(60), size: optional(40), budget: optional(60), occasion: optional(80), message: required("A short description", 3000) }),
    form,
  );
  if (state) return state;
  if (!(await allow("custom", 6, 60))) return tooMany;
  const badFile = (message: string): FormState => ({ ok: false, message: "Please check the marked fields.", errors: { files: message }, values: typedValues(form) });
  const uploads = filesFrom(form, "files");
  if (uploads.length > 4) return badFile("You can attach up to 4 files.");
  let files: string[];
  try {
    files = await Promise.all(uploads.map(saveCustomerFile));
  } catch (e) {
    return badFile(e instanceof UploadError ? e.message : "We could not read that file. Please try another.");
  }
  const details = filled({ Piece: data.piece, Metal: data.metal, Stone: data.stone, Size: data.size, Budget: data.budget, Occasion: data.occasion });
  await db.insert(requests).values({ type: "custom", name: data.name, email: data.email, phone: data.phone || null, subject: `Custom ${data.piece.toLowerCase()}`, message: data.message, details, files });
  await notifyStore("New custom design request", [`From ${data.name}, ${data.email}`, ...Object.entries(details).map(([k, v]) => `${k}: ${v}`), data.message, `Files attached: ${files.length}. See Admin > Requests.`]);
  return thanks;
}

export async function submitReview(_: FormState, form: FormData): Promise<FormState> {
  const thanks = { ok: true, message: "Thank you. Your review will appear once we have checked it." };
  if (isBot(form)) return thanks;
  const { data, state } = parseForm(
    z.object({
      productId: z.coerce.number().int(), rating: z.coerce.number("Choose a rating.").int().min(1, "Choose a rating.").max(5),
      name: required("Your name", 60), city: optional(60), title: required("A title", 100), body: required("Your review", 2000),
    }),
    form,
  );
  if (state) return state;
  if (!(await allow("review", 6, 60))) return tooMany;
  const [p] = await db.select({ id: products.id, slug: products.slug }).from(products).where(eq(products.id, data.productId)).limit(1);
  if (!p) return { ok: false, message: "This piece is no longer available." };
  const user = await getUser();
  const bought = user
    ? await db.select({ id: orders.id }).from(orders).innerJoin(orderItems, eq(orderItems.orderId, orders.id)).where(and(eq(orders.userId, user.id), eq(orderItems.productId, p.id), eq(orders.status, "delivered"))).limit(1)
    : [];
  await db.insert(reviews).values({ ...data, city: data.city ?? null, userId: user?.id ?? null, verified: bought.length > 0 });
  revalidatePath("/admin", "layout");
  return thanks;
}

export async function findOrder(_: FormState, form: FormData): Promise<FormState> {
  const { data, state } = parseForm(z.object({ number: required("Order number", 20), email: emailField }), form);
  if (state) return state;
  if (!(await allow("track", 15, 15))) return tooMany;
  const [o] = await db.select().from(orders).where(and(eq(orders.number, data.number.toUpperCase()), eq(orders.email, data.email))).limit(1);
  if (!o) return { ok: false, message: "We could not find an order with that number and email.", values: data };
  redirect(`/order/${o.number}?key=${o.accessToken}`);
}
