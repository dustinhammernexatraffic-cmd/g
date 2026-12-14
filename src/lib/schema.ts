import { sql } from "drizzle-orm";
import { index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// Money is stored as integer paise everywhere. GST is included in selling prices.
const id = () => integer("id").primaryKey({ autoIncrement: true });
const createdAt = () => integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`);

export const users = sqliteTable(
  "users",
  {
    id: id(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    passwordHash: text("password_hash").notNull(),
    role: text("role", { enum: ["customer", "admin"] }).notNull().default("customer"),
    blocked: integer("blocked", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("users_email").on(t.email)],
);

export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: createdAt(),
});

export const passwordResets = sqliteTable("password_resets", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
});

export const addresses = sqliteTable("addresses", {
  id: id(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  label: text("label").notNull().default("Home"),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  line1: text("line1").notNull(),
  line2: text("line2"),
  city: text("city").notNull(),
  state: text("state").notNull(),
  pincode: text("pincode").notNull(),
  isDefault: integer("is_default", { mode: "boolean" }).notNull().default(false),
});

export const categories = sqliteTable(
  "categories",
  {
    id: id(),
    parentId: integer("parent_id"),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    localName: text("local_name"),
    kind: text("kind", { enum: ["gemstone", "spiritual", "jewellery"] }).notNull(),
    description: text("description").notNull().default(""),
    image: text("image"),
    sort: integer("sort").notNull().default(0),
    visible: integer("visible", { mode: "boolean" }).notNull().default(true),
  },
  (t) => [uniqueIndex("categories_parent_slug").on(t.parentId, t.slug)],
);

export type ProductOption = { name: string; values: { label: string; delta?: number }[] };

export const products = sqliteTable(
  "products",
  {
    id: id(),
    slug: text("slug").notNull(),
    sku: text("sku").notNull(),
    name: text("name").notNull(),
    categoryId: integer("category_id").notNull().references(() => categories.id),
    kind: text("kind", { enum: ["gemstone", "spiritual", "jewellery"] }).notNull(),
    price: integer("price").notNull(),
    comparePrice: integer("compare_price"),
    stock: integer("stock").notNull().default(1),
    status: text("status", { enum: ["active", "draft"] }).notNull().default("active"),
    summary: text("summary").notNull().default(""),
    description: text("description").notNull().default(""),
    gemstone: text("gemstone"),
    colour: text("colour"),
    shape: text("shape"),
    cut: text("cut"),
    carat: real("carat"),
    grams: real("grams"),
    dimensions: text("dimensions"),
    origin: text("origin"),
    creation: text("creation", { enum: ["Natural", "Lab-grown"] }),
    treatment: text("treatment"),
    certified: integer("certified", { mode: "boolean" }).notNull().default(false),
    certLab: text("cert_lab"),
    certNumber: text("cert_number"),
    metal: text("metal"),
    purity: text("purity"),
    jewelleryType: text("jewellery_type"),
    options: text("options", { mode: "json" }).$type<ProductOption[]>().notNull().default([]),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
    planet: text("planet"),
    birthMonth: integer("birth_month"),
    gender: text("gender", { enum: ["women", "men", "unisex"] }).notNull().default("unisex"),
    hsn: text("hsn").notNull().default("7113"),
    gstRate: real("gst_rate").notNull().default(3),
    sold: integer("sold").notNull().default(0),
    bestseller: integer("bestseller", { mode: "boolean" }).notNull().default(false),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    isSample: integer("is_sample", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("products_slug").on(t.slug), uniqueIndex("products_sku").on(t.sku), index("products_category").on(t.categoryId)],
);

export const productCategories = sqliteTable(
  "product_categories",
  {
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    categoryId: integer("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.productId, t.categoryId] }), index("pc_category").on(t.categoryId)],
);

export const productImages = sqliteTable(
  "product_images",
  {
    id: id(),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt").notNull().default(""),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("pi_product").on(t.productId)],
);

export const reviews = sqliteTable(
  "reviews",
  {
    id: id(),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    city: text("city"),
    rating: integer("rating").notNull(),
    title: text("title").notNull().default(""),
    body: text("body").notNull(),
    verified: integer("verified", { mode: "boolean" }).notNull().default(false),
    status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    isSample: integer("is_sample", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("reviews_product").on(t.productId)],
);

// Carts and wishlists belong to a visitor cookie, and are attached to the account on sign in.
export const cartItems = sqliteTable(
  "cart_items",
  {
    id: id(),
    visitorId: text("visitor_id").notNull(),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    variant: text("variant", { mode: "json" }).$type<Record<string, string>>().notNull().default({}),
    quantity: integer("quantity").notNull().default(1),
    createdAt: createdAt(),
  },
  (t) => [index("cart_visitor").on(t.visitorId)],
);

export const wishlistItems = sqliteTable(
  "wishlist_items",
  {
    visitorId: text("visitor_id").notNull(),
    productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.visitorId, t.productId] })],
);

export const coupons = sqliteTable(
  "coupons",
  {
    id: id(),
    code: text("code").notNull(),
    description: text("description").notNull().default(""),
    type: text("type", { enum: ["percent", "fixed", "shipping"] }).notNull(),
    value: integer("value").notNull().default(0), // percent, or paise when fixed
    minSubtotal: integer("min_subtotal").notNull().default(0),
    maxDiscount: integer("max_discount"),
    usageLimit: integer("usage_limit"),
    used: integer("used").notNull().default(0),
    startsAt: integer("starts_at", { mode: "timestamp" }),
    endsAt: integer("ends_at", { mode: "timestamp" }),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
  },
  (t) => [uniqueIndex("coupons_code").on(t.code)],
);

export type OrderAddress = { name: string; phone: string; line1: string; line2?: string | null; city: string; state: string; pincode: string };

export const ORDER_STATUSES = ["pending_payment", "placed", "confirmed", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const orders = sqliteTable(
  "orders",
  {
    id: id(),
    number: text("number").notNull(),
    accessToken: text("access_token").notNull(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    address: text("address", { mode: "json" }).$type<OrderAddress>().notNull(),
    gstin: text("gstin"),
    businessName: text("business_name"),
    note: text("note"),
    giftNote: text("gift_note"),
    status: text("status", { enum: ORDER_STATUSES }).notNull(),
    paymentMethod: text("payment_method", { enum: ["cod", "razorpay", "test"] }).notNull(),
    paymentStatus: text("payment_status", { enum: ["unpaid", "paid", "refunded", "part_refunded", "failed"] }).notNull().default("unpaid"),
    gatewayOrderId: text("gateway_order_id"),
    gatewayPaymentId: text("gateway_payment_id"),
    stockHeld: integer("stock_held", { mode: "boolean" }).notNull().default(true),
    subtotal: integer("subtotal").notNull(),
    discount: integer("discount").notNull().default(0),
    couponCode: text("coupon_code"),
    shipping: integer("shipping").notNull().default(0),
    codFee: integer("cod_fee").notNull().default(0),
    tax: integer("tax").notNull().default(0), // GST contained in the total
    total: integer("total").notNull(),
    invoiceNumber: text("invoice_number"),
    invoicedAt: integer("invoiced_at", { mode: "timestamp" }),
    courier: text("courier"),
    trackingNumber: text("tracking_number"),
    trackingUrl: text("tracking_url"),
    visitorId: text("visitor_id"),
    deliveredAt: integer("delivered_at", { mode: "timestamp" }),
    isSample: integer("is_sample", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("orders_number").on(t.number), index("orders_user").on(t.userId), index("orders_created").on(t.createdAt)],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: id(),
    orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    sku: text("sku").notNull(),
    image: text("image"),
    variant: text("variant", { mode: "json" }).$type<Record<string, string>>().notNull().default({}),
    quantity: integer("quantity").notNull(),
    unitPrice: integer("unit_price").notNull(),
    discount: integer("discount").notNull().default(0),
    hsn: text("hsn").notNull(),
    gstRate: real("gst_rate").notNull(),
  },
  (t) => [index("oi_order").on(t.orderId)],
);

export const orderEvents = sqliteTable(
  "order_events",
  {
    id: id(),
    orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    message: text("message").notNull(),
    isPublic: integer("is_public", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("oe_order").on(t.orderId)],
);

export const RETURN_STATUSES = ["requested", "approved", "picked_up", "refunded", "rejected"] as const;

export const returns = sqliteTable("returns", {
  id: id(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  items: text("items", { mode: "json" }).$type<{ orderItemId: number; quantity: number }[]>().notNull(),
  reason: text("reason").notNull(),
  details: text("details").notNull().default(""),
  status: text("status", { enum: RETURN_STATUSES }).notNull().default("requested"),
  refundAmount: integer("refund_amount").notNull().default(0),
  restocked: integer("restocked", { mode: "boolean" }).notNull().default(false),
  adminNote: text("admin_note"),
  createdAt: createdAt(),
});

export const requests = sqliteTable("requests", {
  id: id(),
  type: text("type", { enum: ["custom", "consultation", "contact"] }).notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  subject: text("subject").notNull().default(""),
  message: text("message").notNull(),
  details: text("details", { mode: "json" }).$type<Record<string, string>>().notNull().default({}),
  files: text("files", { mode: "json" }).$type<string[]>().notNull().default([]),
  status: text("status", { enum: ["new", "in_progress", "closed"] }).notNull().default("new"),
  createdAt: createdAt(),
});

export const certificates = sqliteTable(
  "certificates",
  {
    id: id(),
    number: text("number").notNull(),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    lab: text("lab").notNull(),
    stone: text("stone").notNull(),
    carat: real("carat"),
    shape: text("shape"),
    colour: text("colour"),
    dimensions: text("dimensions"),
    treatment: text("treatment"),
    origin: text("origin"),
    issuedOn: text("issued_on"),
    labUrl: text("lab_url"),
    isSample: integer("is_sample", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [uniqueIndex("certificates_number").on(t.number)],
);

export const banners = sqliteTable("banners", {
  id: id(),
  slot: text("slot", { enum: ["announcement", "hero", "feature"] }).notNull(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  image: text("image"),
  ctaLabel: text("cta_label"),
  ctaHref: text("cta_href"),
  sort: integer("sort").notNull().default(0),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
});

export const pages = sqliteTable(
  "pages",
  { id: id(), slug: text("slug").notNull(), title: text("title").notNull(), intro: text("intro").notNull().default(""), body: text("body").notNull(), updatedAt: createdAt() },
  (t) => [uniqueIndex("pages_slug").on(t.slug)],
);

export const posts = sqliteTable(
  "posts",
  {
    id: id(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    body: text("body").notNull(),
    image: text("image"),
    topic: text("topic").notNull().default("Guides"),
    published: integer("published", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("posts_slug").on(t.slug)],
);

export const faqs = sqliteTable("faqs", {
  id: id(),
  topic: text("topic").notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  onProduct: integer("on_product", { mode: "boolean" }).notNull().default(false),
  sort: integer("sort").notNull().default(0),
});

export const subscribers = sqliteTable("subscribers", { email: text("email").primaryKey(), createdAt: createdAt() });

export const settings = sqliteTable("settings", { key: text("key").primaryKey(), value: text("value", { mode: "json" }).notNull() });

export const emails = sqliteTable("emails", {
  id: id(),
  to: text("to").notNull(),
  subject: text("subject").notNull(),
  html: text("html").notNull(),
  status: text("status", { enum: ["sent", "logged", "failed"] }).notNull(),
  error: text("error"),
  createdAt: createdAt(),
});

export type Product = typeof products.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type User = typeof users.$inferSelect;
export type Address = typeof addresses.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
