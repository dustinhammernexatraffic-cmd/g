"use server";

import { and, count, eq, inArray, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { endAllSessions, requireAdmin } from "@/lib/auth";
import { INDIAN_STATES } from "@/lib/constants";
import { db } from "@/lib/db";
import { emailConfigured, orderLink, simpleEmail } from "@/lib/email";
import { deletePublicImage, filesFrom, savePublicImage, UploadError } from "@/lib/files";
import { emailField, optional, parseForm, required, typedValues, type FormState } from "@/lib/form";
import { label, money, slugify } from "@/lib/format";
import { OrderError, updateOrderStatus } from "@/lib/orders";
import { refundPayment } from "@/lib/payments";
import {
  banners, categories, certificates, coupons, faqs, ORDER_STATUSES, orderEvents, orderItems, orders, pages, posts, productCategories, productImages, products,
  requests, RETURN_STATUSES, returns, reviews, users, type ProductOption,
} from "@/lib/schema";
import { saveSettings } from "@/lib/settings";

// Every action starts with requireAdmin(). The layout check alone does not protect them.

const id = z.coerce.number("Choose one.").int("Choose one.").positive("Choose one.");
const maybeId = z.union([z.literal("").transform(() => undefined), id]).optional();
const rupees = (v: string) => v.replace(/[₹,\s]/g, "");
const amount = z.string().trim().transform(rupees).pipe(z.string().regex(/^\d{1,9}(\.\d{1,2})?$/, "Enter an amount in rupees, like 12500.")).transform((v) => Math.round(Number(v) * 100));
const maybeAmount = z.union([z.literal("").transform(() => null), amount]).optional().transform((v) => v ?? null);
const maybeNumber = z.string().trim().optional().transform((v) => (v ? Number(v) : null)).refine((v) => v === null || (Number.isFinite(v) && v >= 0), "Enter a number.");
const whole = z.string().trim().regex(/^\d{1,7}$/, "Enter a whole number.").transform(Number);
const tick = z.string().optional().transform(Boolean);
const nul = (v?: string) => v || null;
const link = z.string().trim().max(500).optional().refine((v) => !v || /^(\/(?!\/)|https?:\/\/)/.test(v), "Start with / for a page on this site, or with https://").transform((v) => v || null);

const ok = (message: string): FormState => {
  revalidatePath("/", "layout");
  return { ok: true, message };
};
const bad = (message: string, form?: FormData, errors?: Record<string, string>): FormState => ({ ok: false, message, errors, values: form && typedValues(form) });
const mailNote = () => (emailConfigured() ? "The customer has been emailed." : "Email is not set up, so the customer was not told. The message is saved under Emails.");
const isUnique = (e: unknown) => /UNIQUE/i.test(`${e} ${(e as { cause?: unknown })?.cause}`);

async function upload(form: FormData, key: string): Promise<{ urls: string[]; error?: string }> {
  const urls: string[] = [];
  try {
    for (const f of filesFrom(form, key)) urls.push(await savePublicImage(f));
    return { urls };
  } catch (e) {
    for (const u of urls) await deletePublicImage(u);
    if (e instanceof UploadError) return { urls: [], error: e.message };
    throw e;
  }
}

// ---------- products

const productSchema = z.object({
  id: maybeId, name: required("A name", 160), slug: optional(90), sku: required("A SKU", 40), categoryId: id, price: amount, comparePrice: maybeAmount, stock: whole,
  status: z.enum(["active", "draft"]), summary: required("A short summary", 300), description: required("A description", 8000), gemstone: optional(60), colour: optional(40), shape: optional(40), cut: optional(60),
  carat: maybeNumber, grams: maybeNumber, dimensions: optional(80), origin: optional(80), creation: z.enum(["", "Natural", "Lab-grown"]).optional(), treatment: optional(160), certified: tick, certLab: optional(80),
  certNumber: optional(60), metal: optional(60), purity: optional(60), jewelleryType: optional(60), options: z.string().optional(), tags: optional(300), planet: optional(40), birthMonth: maybeNumber,
  gender: z.enum(["women", "men", "unisex"]), hsn: z.string().trim().regex(/^\d{4,8}$/, "Enter 4 to 8 digits."), gstRate: z.coerce.number().min(0, "Enter a rate from 0 to 40.").max(40, "Enter a rate from 0 to 40."),
  bestseller: tick, featured: tick, isSample: tick, images: z.string().optional(),
});

const optionList = z.array(z.object({ name: z.string().trim().min(1).max(40), values: z.array(z.object({ label: z.string().trim().min(1).max(60), delta: z.number().int().optional() })).min(1).max(60) })).max(5);
const imageList = z.array(z.object({ id, alt: z.string().max(200) })).max(20);
const fromJson = <T extends z.ZodType>(schema: T, raw: string | undefined): z.output<T> | null => {
  try {
    return schema.parse(JSON.parse(raw || "[]"));
  } catch {
    return null;
  }
};

export async function saveProduct(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(productSchema, form);
  if (state) return state;
  const options = fromJson(optionList, data.options) as ProductOption[] | null;
  const keep = fromJson(imageList, data.images);
  if (!options) return bad("Each choice needs a name and at least one value.", form);
  if (new Set(options.map((o) => o.name)).size !== options.length) return bad("Two choices have the same name.", form);
  if (!keep) return bad("The picture list could not be read. Reload the page and try again.", form);
  if (data.comparePrice != null && data.comparePrice <= data.price) return bad("Please check the marked fields.", form, { comparePrice: "This must be higher than the price, or empty." });
  const cats = await db.select().from(categories);
  const main = cats.find((c) => c.id === data.categoryId);
  if (!main) return bad("Please check the marked fields.", form, { categoryId: "Choose a category." });
  const up = await upload(form, "newImages");
  if (up.error) return bad(up.error, form);

  const { id: pid, images: _images, options: _options, tags, creation, isSample, birthMonth, ...rest } = data;
  const text = Object.fromEntries((["gemstone", "colour", "shape", "cut", "dimensions", "origin", "treatment", "certLab", "certNumber", "metal", "purity", "jewelleryType", "planet"] as const).map((k) => [k, nul(rest[k])]));
  const values = {
    ...rest, ...text, slug: slugify(rest.slug || rest.name), kind: main.kind, options, creation: creation || null, birthMonth: birthMonth && birthMonth <= 12 ? Math.round(birthMonth) : null,
    tags: [...new Set((tags ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))], isSample,
  };
  // A product also belongs to the parents of its categories, so it shows on the wider pages.
  const chosen = [data.categoryId, ...form.getAll("alsoIn").map(Number)].flatMap((c) => cats.find((x) => x.id === c) ?? []);
  const inCats = [...new Set(chosen.flatMap((c) => (c.parentId ? [c.id, c.parentId] : [c.id])))];

  let saved: number;
  const dropped: string[] = [];
  try {
    saved = await db.transaction(async (tx) => {
      const [row] = pid ? await tx.update(products).set(values).where(eq(products.id, pid)).returning({ id: products.id }) : await tx.insert(products).values(values).returning({ id: products.id });
      if (!row) throw new Error("Product not found");
      await tx.delete(productCategories).where(eq(productCategories.productId, row.id));
      await tx.insert(productCategories).values(inCats.map((categoryId) => ({ productId: row.id, categoryId })));
      const old = await tx.select().from(productImages).where(eq(productImages.productId, row.id));
      for (const o of old) if (!keep.some((k) => k.id === o.id)) { await tx.delete(productImages).where(eq(productImages.id, o.id)); dropped.push(o.url); }
      for (const [i, k] of keep.entries()) await tx.update(productImages).set({ alt: k.alt, sort: i }).where(and(eq(productImages.id, k.id), eq(productImages.productId, row.id)));
      if (up.urls.length) await tx.insert(productImages).values(up.urls.map((url, i) => ({ productId: row.id, url, alt: values.name, sort: keep.length + i })));
      return row.id;
    });
  } catch (e) {
    for (const u of up.urls) await deletePublicImage(u);
    if (isUnique(e)) return bad("Another product already uses this SKU or web address.", form);
    throw e;
  }
  for (const u of dropped) await deletePublicImage(u);
  revalidatePath("/", "layout");
  if (!pid) redirect(`/admin/products/${saved}?saved=1`);
  return { ok: true, message: "Product saved." };
}

export async function quickEdit(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(z.object({ id, price: amount, stock: whole }), form);
  if (state) return { ...state, message: Object.values(state.errors ?? {})[0] };
  await db.update(products).set({ price: data.price, stock: data.stock }).where(eq(products.id, data.id));
  return ok("Saved.");
}

export async function deleteProduct(productId: number) {
  await requireAdmin();
  const imgs = await db.select().from(productImages).where(eq(productImages.productId, Number(productId)));
  await db.delete(products).where(eq(products.id, Number(productId)));
  for (const i of imgs) await deletePublicImage(i.url);
  revalidatePath("/", "layout");
  redirect("/admin/products?deleted=1");
}

// ---------- categories

export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(z.object({ id: maybeId, parentId: maybeId, name: required("A name", 80), localName: optional(80), slug: optional(90), kind: z.enum(["gemstone", "spiritual", "jewellery"]).optional(), description: optional(600), sort: whole, visible: tick }), form);
  if (state) return state;
  const all = await db.select().from(categories);
  const parent = data.parentId ? all.find((c) => c.id === data.parentId && !c.parentId) : undefined;
  if (data.parentId && !parent) return bad("Choose a main category as the parent.", form);
  if (data.id && data.parentId && all.some((c) => c.parentId === data.id)) return bad("This category has sub-categories, so it must stay a main category.", form);
  const kind = parent?.kind ?? data.kind;
  if (!kind) return bad("Please check the marked fields.", form, { kind: "Choose what it holds." });
  const slug = slugify(data.slug || data.name);
  if (all.some((c) => c.slug === slug && c.id !== data.id && (c.parentId ?? null) === (data.parentId ?? null))) return bad("Another category already uses this web address.", form);
  const up = await upload(form, "image");
  if (up.error) return bad(up.error, form);
  const values = { parentId: data.parentId ?? null, name: data.name, localName: nul(data.localName), slug, kind, description: data.description ?? "", sort: data.sort, visible: data.visible, ...(up.urls[0] ? { image: up.urls[0] } : {}) };
  if (data.id) {
    await db.update(categories).set(values).where(eq(categories.id, data.id));
    await db.update(categories).set({ kind }).where(eq(categories.parentId, data.id));
  } else await db.insert(categories).values(values);
  return ok(data.id ? "Category saved." : "Category added.");
}

export async function deleteCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const cid = Number(form.get("id"));
  const [[kids], [main]] = await Promise.all([
    db.select({ n: count() }).from(categories).where(eq(categories.parentId, cid)),
    db.select({ n: count() }).from(products).where(eq(products.categoryId, cid)),
  ]);
  if (kids.n) return bad("Delete or move its sub-categories first.");
  if (main.n) return bad(`This is the main category of ${main.n} products. Move them first.`);
  await db.delete(categories).where(eq(categories.id, cid));
  return ok("Category deleted.");
}

// ---------- orders

export async function setOrderStatus(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(z.object({ id, status: z.enum(ORDER_STATUSES), message: optional(500), courier: optional(80), trackingNumber: optional(80), trackingUrl: link }), form);
  if (state) return state;
  try {
    await updateOrderStatus(data.id, data.status, { message: data.message, courier: data.courier, trackingNumber: data.trackingNumber, trackingUrl: data.trackingUrl ?? undefined });
  } catch (e) {
    if (e instanceof OrderError) return bad(e.message, form);
    throw e;
  }
  return ok(`Status is now "${label(data.status)}". ${mailNote()}`);
}

export async function addOrderNote(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(z.object({ id, note: required("A note", 800) }), form);
  if (state) return state;
  await db.insert(orderEvents).values({ orderId: data.id, status: "note", message: data.note, isPublic: false });
  return ok("Note added. Only your team can see it.");
}

// What can still be given back on an order: its total, less returns already refunded.
async function refundable(orderId: number) {
  const [o] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!o) return null;
  const done = await db.select().from(returns).where(and(eq(returns.orderId, orderId), eq(returns.status, "refunded")));
  return { o, left: o.total - done.reduce((n, r) => n + r.refundAmount, 0) };
}

export async function refundOrder(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const found = await refundable(Number(form.get("id")));
  if (!found) return bad("Order not found.");
  const { o, left } = found;
  if (o.status !== "cancelled") return bad("Cancel the order first, or use a return for delivered pieces.");
  // Claim the refund before calling the gateway, so a double click cannot refund twice.
  const claimed = await db.update(orders).set({ paymentStatus: "refunded" }).where(and(eq(orders.id, o.id), inArray(orders.paymentStatus, ["paid", "part_refunded"]))).returning({ id: orders.id });
  if (!claimed.length) return bad("There is nothing to refund on this order.");
  try {
    if (o.paymentMethod === "razorpay") await refundPayment(o.gatewayPaymentId!, left);
  } catch (e) {
    await db.update(orders).set({ paymentStatus: o.paymentStatus }).where(eq(orders.id, o.id));
    return bad(`Razorpay did not accept the refund: ${e instanceof Error ? e.message : "unknown error"}`);
  }
  const how = o.paymentMethod === "cod" ? "We have sent your refund to your UPI ID or bank account." : "We have sent your refund to your original payment method. Banks take up to 7 working days to show it.";
  await db.insert(orderEvents).values({ orderId: o.id, status: "refunded", message: `Refund of ${money(left)} sent.` });
  await simpleEmail(o.email, `Refund for order ${o.number}`, `Your refund of ${money(left)}`, [how], { label: "View your order", href: orderLink(o) });
  return ok(`Refund of ${money(left)} recorded.`);
}

// ---------- returns

const RETURN_TEXT: Record<string, string> = {
  approved: "Your return is approved. We will arrange an insured pickup.",
  picked_up: "We have your return and are checking it.",
  refunded: "Your refund is on its way.",
  rejected: "We could not accept this return.",
};

export async function updateReturn(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(z.object({ id, status: z.enum(RETURN_STATUSES), refundAmount: amount, restock: tick, adminNote: optional(600) }), form);
  if (state) return state;
  const [r] = await db.select().from(returns).where(eq(returns.id, data.id)).limit(1);
  if (!r) return bad("Return not found.");
  if (r.status === "refunded" || r.status === "rejected") return bad("This return is already closed.");
  const found = (await refundable(r.orderId))!;
  if (data.refundAmount > found.left) return bad("Please check the marked fields.", form, { refundAmount: `The most you can refund is ${money(found.left)}.` });

  const claimed = await db.update(returns).set({ status: data.status, refundAmount: data.refundAmount, adminNote: nul(data.adminNote) }).where(and(eq(returns.id, r.id), eq(returns.status, r.status))).returning({ id: returns.id });
  if (!claimed.length) return bad("This return has just been changed. Reload the page.");
  if (data.status === "refunded") {
    try {
      if (found.o.paymentMethod === "razorpay" && data.refundAmount > 0) await refundPayment(found.o.gatewayPaymentId!, data.refundAmount);
    } catch (e) {
      await db.update(returns).set({ status: r.status }).where(eq(returns.id, r.id));
      return bad(`Razorpay did not accept the refund: ${e instanceof Error ? e.message : "unknown error"}`, form);
    }
    await db.update(orders).set({ paymentStatus: data.refundAmount >= found.left ? "refunded" : "part_refunded" }).where(eq(orders.id, r.orderId));
  }
  if (data.restock && !r.restocked && data.status !== "rejected") {
    const items = await db.select().from(orderItems).where(inArray(orderItems.id, r.items.map((i) => i.orderItemId)));
    for (const i of items) if (i.productId) await db.update(products).set({ stock: sql`${products.stock} + ${r.items.find((x) => x.orderItemId === i.id)!.quantity}` }).where(eq(products.id, i.productId));
    await db.update(returns).set({ restocked: true }).where(eq(returns.id, r.id));
  }
  if (data.status !== r.status) {
    const text = [RETURN_TEXT[data.status], data.status === "refunded" && `Amount: ${money(data.refundAmount)}.`, data.adminNote].filter(Boolean).join(" ");
    await db.insert(orderEvents).values({ orderId: r.orderId, status: `return_${data.status}`, message: text });
    await simpleEmail(found.o.email, `Return for order ${found.o.number}`, `Return ${label(data.status).toLowerCase()}`, [text], { label: "View your order", href: orderLink(found.o) });
  }
  return ok(`Return updated. ${mailNote()}`);
}

// ---------- customers and reviews

export async function setBlocked(userId: number, blocked: boolean) {
  await requireAdmin();
  await db.update(users).set({ blocked: Boolean(blocked) }).where(and(eq(users.id, Number(userId)), ne(users.role, "admin")));
  if (blocked) await endAllSessions(Number(userId));
  revalidatePath("/admin/customers");
}

export async function setReview(reviewId: number, change: "approved" | "rejected" | "feature" | "unfeature" | "delete") {
  await requireAdmin();
  const where = eq(reviews.id, Number(reviewId));
  if (change === "delete") await db.delete(reviews).where(where);
  else if (change === "approved" || change === "rejected") await db.update(reviews).set({ status: change }).where(where);
  else await db.update(reviews).set({ featured: change === "feature" }).where(where);
  revalidatePath("/", "layout");
}

// ---------- coupons

const day = (end: boolean) => z.string().optional().transform((v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T${end ? "23:59:59" : "00:00:00"}+05:30`) : null));

export async function saveCoupon(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(
    z.object({
      id: maybeId, code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,24}$/, "Use 3 to 24 letters and numbers."), description: optional(160), type: z.enum(["percent", "fixed", "shipping"], "Choose a type."),
      value: z.string().trim().optional(), minSubtotal: maybeAmount, maxDiscount: maybeAmount, usageLimit: maybeNumber, startsAt: day(false), endsAt: day(true), active: tick,
    }),
    form,
  );
  if (state) return state;
  const n = Number(rupees(data.value ?? ""));
  if (data.type === "percent" && !(n >= 1 && n <= 90)) return bad("Please check the marked fields.", form, { value: "Enter a percentage from 1 to 90." });
  if (data.type === "fixed" && !(n > 0)) return bad("Please check the marked fields.", form, { value: "Enter an amount in rupees." });
  const { id: cid, value: _value, ...rest } = data;
  const values = { ...rest, description: rest.description ?? "", value: data.type === "percent" ? Math.round(n) : data.type === "fixed" ? Math.round(n * 100) : 0, minSubtotal: rest.minSubtotal ?? 0, usageLimit: rest.usageLimit ? Math.round(rest.usageLimit) : null };
  try {
    if (cid) await db.update(coupons).set(values).where(eq(coupons.id, cid));
    else await db.insert(coupons).values(values);
  } catch (e) {
    if (isUnique(e)) return bad("Please check the marked fields.", form, { code: "This code already exists." });
    throw e;
  }
  return ok(cid ? "Coupon saved." : "Coupon added.");
}

export async function deleteCoupon(couponId: number) {
  await requireAdmin();
  await db.delete(coupons).where(eq(coupons.id, Number(couponId)));
  revalidatePath("/", "layout");
}

// ---------- homepage banners

export async function saveBanner(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(z.object({ id: maybeId, slot: z.enum(["announcement", "hero", "feature"], "Choose a place."), title: required("A title", 160), body: optional(300), ctaLabel: optional(40), ctaHref: link, sort: whole, active: tick, removeImage: tick }), form);
  if (state) return state;
  const up = await upload(form, "image");
  if (up.error) return bad(up.error, form);
  const { id: bid, removeImage, ...rest } = data;
  const values = { ...rest, body: rest.body ?? "", ctaLabel: nul(rest.ctaLabel), ...(up.urls[0] ? { image: up.urls[0] } : removeImage ? { image: null } : {}) };
  if (bid) await db.update(banners).set(values).where(eq(banners.id, bid));
  else await db.insert(banners).values(values);
  return ok(bid ? "Banner saved." : "Banner added.");
}

export async function deleteBanner(bannerId: number) {
  await requireAdmin();
  const [b] = await db.delete(banners).where(eq(banners.id, Number(bannerId))).returning();
  if (b?.image) await deletePublicImage(b.image);
  revalidatePath("/", "layout");
}

// ---------- pages, journal, questions

export async function savePage(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(z.object({ id, title: required("A title", 160), intro: optional(400), body: required("Page text", 40000) }), form);
  if (state) return state;
  await db.update(pages).set({ title: data.title, intro: data.intro ?? "", body: data.body, updatedAt: new Date() }).where(eq(pages.id, data.id));
  return ok("Page saved.");
}

export async function savePost(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(z.object({ id: maybeId, title: required("A title", 160), slug: optional(90), topic: required("A topic", 40), excerpt: required("A short summary", 300), body: required("Article text", 60000), published: tick }), form);
  if (state) return state;
  const up = await upload(form, "image");
  if (up.error) return bad(up.error, form);
  const { id: pid, ...rest } = data;
  const values = { ...rest, slug: slugify(rest.slug || rest.title), ...(up.urls[0] ? { image: up.urls[0] } : {}) };
  let saved = pid;
  try {
    if (pid) await db.update(posts).set(values).where(eq(posts.id, pid));
    else saved = (await db.insert(posts).values(values).returning({ id: posts.id }))[0].id;
  } catch (e) {
    if (isUnique(e)) return bad("Please check the marked fields.", form, { slug: "Another article uses this web address." });
    throw e;
  }
  revalidatePath("/", "layout");
  if (!pid) redirect(`/admin/content/posts/${saved}?saved=1`);
  return { ok: true, message: "Article saved." };
}

export async function deletePost(postId: number) {
  await requireAdmin();
  const [p] = await db.delete(posts).where(eq(posts.id, Number(postId))).returning();
  if (p?.image) await deletePublicImage(p.image);
  revalidatePath("/", "layout");
  redirect("/admin/content");
}

export async function saveFaq(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(z.object({ id: maybeId, topic: required("A topic", 40), question: required("A question", 200), answer: required("An answer", 3000), sort: whole, onProduct: tick }), form);
  if (state) return state;
  const { id: fid, ...values } = data;
  if (fid) await db.update(faqs).set(values).where(eq(faqs.id, fid));
  else await db.insert(faqs).values(values);
  return ok(fid ? "Question saved." : "Question added.");
}

export async function deleteFaq(faqId: number) {
  await requireAdmin();
  await db.delete(faqs).where(eq(faqs.id, Number(faqId)));
  revalidatePath("/", "layout");
}

// ---------- customer requests and certificates

export async function setRequestStatus(requestId: number, status: "new" | "in_progress" | "closed") {
  await requireAdmin();
  if (!["new", "in_progress", "closed"].includes(status)) return;
  await db.update(requests).set({ status }).where(eq(requests.id, Number(requestId)));
  revalidatePath("/admin", "layout");
}

export async function saveCertificate(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(
    z.object({ id: maybeId, number: required("A report number", 60), lab: required("A laboratory", 80), stone: required("A stone", 80), sku: optional(40), carat: maybeNumber, shape: optional(40), colour: optional(40), dimensions: optional(80), treatment: optional(160), origin: optional(80), issuedOn: optional(10), labUrl: link }),
    form,
  );
  if (state) return state;
  const { id: cid, sku, ...rest } = data;
  let productId: number | null = null;
  if (sku) {
    const [p] = await db.select({ id: products.id }).from(products).where(eq(products.sku, sku)).limit(1);
    if (!p) return bad("Please check the marked fields.", form, { sku: "No product has this SKU." });
    productId = p.id;
  }
  const values = { ...rest, number: rest.number.toUpperCase(), productId, shape: nul(rest.shape), colour: nul(rest.colour), dimensions: nul(rest.dimensions), treatment: nul(rest.treatment), origin: nul(rest.origin), issuedOn: nul(rest.issuedOn) };
  try {
    if (cid) await db.update(certificates).set(values).where(eq(certificates.id, cid));
    else await db.insert(certificates).values(values);
  } catch (e) {
    if (isUnique(e)) return bad("Please check the marked fields.", form, { number: "This report number already exists." });
    throw e;
  }
  return ok(cid ? "Certificate saved." : "Certificate added.");
}

export async function deleteCertificate(certificateId: number) {
  await requireAdmin();
  await db.delete(certificates).where(eq(certificates.id, Number(certificateId)));
  revalidatePath("/", "layout");
}

// ---------- settings

const site = z.string().trim().max(300).optional().refine((v) => !v || /^https:\/\//.test(v), "Start with https://").transform((v) => v ?? "");
const line = (max = 200) => z.string().trim().max(max).optional().transform((v) => v ?? "");

export async function saveStoreSettings(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const { data, state } = parseForm(
    z.object({
      brandName: required("A brand name", 60), tagline: line(), legalName: line(), gstin: z.string().trim().toUpperCase().refine((v) => !v || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v), "Enter a 15-character GSTIN."),
      email: z.union([z.literal(""), emailField]), phone: line(20), whatsapp: z.string().trim().transform((v) => v.replace(/\D/g, "")).refine((v) => !v || (v.length >= 10 && v.length <= 15), "Use the full number with country code, like 919876543210."),
      address: line(400), storeState: z.enum(INDIAN_STATES, "Choose a state."), hours: line(), instagram: site, facebook: site, pinterest: site, youtube: site,
      freeShippingOver: amount, shippingStandard: amount, shippingRemote: amount, codEnabled: tick, codFee: amount, codLimit: amount, returnDays: whole, dispatchDays: required("Dispatch time", 60), sampleNotice: tick,
    }),
    form,
  );
  if (state) return state;
  await saveSettings(data);
  return ok("Settings saved.");
}

export async function sendTestEmail(_: FormState, _form: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  await simpleEmail(admin.email, "Test email from your store", "Email is working", ["If you can read this in your inbox, order emails will reach your customers too."]);
  return ok(`Test email made for ${admin.email}. Its status is in the email log.`);
}

export async function removeSampleData(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  if (String(form.get("confirm")).trim().toUpperCase() !== "REMOVE") return bad("Please check the marked fields.", form, { confirm: "Type REMOVE to confirm." });
  await db.transaction(async (tx) => {
    await tx.delete(orders).where(eq(orders.isSample, true));
    await tx.delete(reviews).where(eq(reviews.isSample, true));
    await tx.delete(certificates).where(eq(certificates.isSample, true));
    await tx.delete(products).where(eq(products.isSample, true));
  });
  await saveSettings({ sampleNotice: false });
  return ok("Sample products, reviews, certificates and orders are gone. Categories, pages and settings were kept.");
}
