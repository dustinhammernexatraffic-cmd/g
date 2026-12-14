// Creates the database, the admin account and the sample catalogue.
//   npm run setup      first run, safe to repeat: existing data is kept
//   npm run db:reset   start again with sample data (refuses if real orders exist)
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const ENV = ".env.local";
if (!existsSync(ENV)) {
  const password = randomBytes(12).toString("base64url");
  writeFileSync(ENV, readFileSync(".env.example", "utf8").replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${password}`).replace(/^TEST_PAYMENTS=.*$/m, "TEST_PAYMENTS=true"));
  console.log(`Created ${ENV} with a random admin password.`);
}
process.loadEnvFile(ENV);

async function main() {
  const { eq, sql } = await import("drizzle-orm");
  const { migrate } = await import("drizzle-orm/libsql/migrator");
  const { db } = await import("../src/lib/db");
  const s = await import("../src/lib/schema");
  const { hashPassword } = await import("../src/lib/password");
  const { slugify } = await import("../src/lib/format");
  const { quote } = await import("../src/lib/pricing");
  const { DEFAULT_SETTINGS } = await import("../src/lib/settings-defaults");
  const { CATEGORIES } = await import("./seed/categories");
  const { PRODUCTS } = await import("./seed/products");
  const content = await import("./seed/content");

  await migrate(db, { migrationsFolder: "./drizzle" });
  // Lets people browse while an order is being written. The setting stays with the file.
  if ((process.env.DATABASE_URL || "file:").startsWith("file:")) await db.run(sql`PRAGMA journal_mode = WAL`);

  if (process.argv.includes("--reset")) {
    const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(s.orders).where(eq(s.orders.isSample, false));
    if (n > 0 && !process.argv.includes("--force")) {
      console.error(`Stopped: there are ${n} real orders in this database. Add --force if you are sure you want to delete them.`);
      process.exit(1);
    }
    for (const t of [s.orderEvents, s.orderItems, s.returns, s.orders, s.reviews, s.cartItems, s.wishlistItems, s.certificates, s.productImages, s.productCategories, s.products, s.categories, s.coupons, s.banners, s.pages, s.posts, s.faqs, s.requests, s.emails, s.settings, s.subscribers]) await db.delete(t);
    console.log("Cleared the store data. Accounts were kept.");
  }

  // ---- admin account
  const email = (process.env.ADMIN_EMAIL || "admin@store.test").toLowerCase();
  const [admin] = await db.select().from(s.users).where(eq(s.users.email, email)).limit(1);
  if (!admin) {
    if (!process.env.ADMIN_PASSWORD) throw new Error(`Set ADMIN_PASSWORD in ${ENV}.`);
    await db.insert(s.users).values({ email, name: "Store owner", role: "admin", passwordHash: await hashPassword(process.env.ADMIN_PASSWORD) });
    console.log(`Created the admin account ${email}. The password is in ${ENV}.`);
  }

  const [{ n: existing }] = await db.select({ n: sql<number>`count(*)` }).from(s.categories);
  if (existing > 0) return console.log("The store already has data, so no samples were added.");

  const ago = (days: number) => new Date(Date.now() - days * 86_400_000);

  // ---- categories
  const ids = new Map<string, number>();
  for (const [i, c] of CATEGORIES.entries()) {
    const [parent] = await db.insert(s.categories).values({ slug: c.slug, name: c.name, kind: c.kind, description: c.description, image: c.image, sort: i }).returning();
    ids.set(c.slug, parent.id);
    const subs = await db
      .insert(s.categories)
      .values(c.subs.map(([name, localName], j) => ({ parentId: parent.id, slug: slugify(name), name, localName: localName ?? null, kind: c.kind, sort: j })))
      .returning();
    for (const x of subs) ids.set(`${c.slug}/${x.slug}`, x.id);
  }

  // ---- products
  const bySlug = new Map<string, typeof s.products.$inferSelect>();
  for (const [i, p] of PRODUCTS.entries()) {
    const main = ids.get(p.subs[0]);
    if (!main) throw new Error(`Unknown category ${p.subs[0]} on ${p.slug}`);
    const kind = CATEGORIES.find((c) => p.subs[0].startsWith(`${c.slug}/`))!.kind;
    const certNumber = p.certified ? `SAMPLE-${String(1001 + i)}` : null;
    const [row] = await db
      .insert(s.products)
      .values({
        slug: p.slug, sku: `${{ gemstone: "GEM", spiritual: "SPR", jewellery: "JWL" }[kind]}-${String(1001 + i)}`, name: p.name, categoryId: main, kind,
        price: p.price * 100, comparePrice: p.was ? p.was * 100 : null, stock: p.stock, sold: p.sold ?? 0, summary: p.summary, description: p.about,
        gemstone: p.gemstone, colour: p.colour, shape: p.shape, cut: p.cut, carat: p.carat, grams: p.grams, dimensions: p.dimensions, origin: p.origin, creation: p.creation,
        treatment: p.treatment, certified: p.certified ?? false, certLab: p.certified ? "Sample laboratory" : null, certNumber, metal: p.metal, purity: p.purity, jewelleryType: p.type || null,
        options: (p.options ?? []).map((o) => ({ ...o, values: o.values.map((v) => (v.delta ? { ...v, delta: v.delta * 100 } : { label: v.label })) })),
        tags: p.tags ?? [], planet: p.planet, birthMonth: p.month, gender: p.gender ?? "unisex", hsn: p.hsn ?? "7113", gstRate: p.gst ?? 3,
        bestseller: p.best ?? false, featured: p.featured ?? false, isSample: true, createdAt: ago(p.daysOld),
      })
      .returning();
    bySlug.set(p.slug, row);
    const cats = new Set(p.subs.flatMap((x) => [ids.get(x), ids.get(x.split("/")[0])]));
    if (cats.has(undefined)) throw new Error(`Unknown category on ${p.slug}: ${p.subs.join(", ")}`);
    await db.insert(s.productCategories).values([...cats].map((categoryId) => ({ productId: row.id, categoryId: categoryId! })));
    const shots = [1, 2].filter((n) => existsSync(`public/products/${p.slug}-${n}.webp`));
    await db.insert(s.productImages).values((shots.length ? shots : [1]).map((n) => ({ productId: row.id, url: `/products/${p.slug}-${n}.webp`, alt: n === 1 ? p.name : `${p.name}, close view`, sort: n })));
    if (certNumber)
      await db.insert(s.certificates).values({ number: certNumber, productId: row.id, lab: "Sample laboratory", stone: p.gemstone ?? "Rudraksha bead", carat: p.carat, shape: p.shape, colour: p.colour, dimensions: p.dimensions, treatment: p.treatment, origin: p.origin, issuedOn: ago(p.daysOld + 12).toISOString().slice(0, 10), isSample: true });
  }

  // ---- content
  await db.insert(s.banners).values(content.BANNERS.map((b) => ({ ...b })));
  await db.insert(s.coupons).values(content.COUPONS.map((c) => ({ ...c })));
  await db.insert(s.pages).values(content.PAGES);
  await db.insert(s.posts).values(content.POSTS.map(({ daysOld, ...p }) => ({ ...p, createdAt: ago(daysOld) })));
  await db.insert(s.faqs).values(content.FAQS.map(([topic, question, answer, onProduct], i) => ({ topic, question, answer, onProduct: onProduct ?? false, sort: i })));
  await db.insert(s.reviews).values(
    content.REVIEWS.map(([slug, rating, name, city, title, body, featured], i) => ({ productId: bySlug.get(slug)!.id, rating, name, city, title, body, featured: featured ?? false, status: "approved" as const, isSample: true, createdAt: ago(4 + i * 3) })),
  );

  // ---- sample orders, so the reports have something to show
  let seed = 42;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pickOne = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const people = [["Sample Customer One", "Pune", "Maharashtra", "411001"], ["Sample Customer Two", "Jaipur", "Rajasthan", "302001"], ["Sample Customer Three", "Kochi", "Kerala", "682001"], ["Sample Customer Four", "Delhi", "Delhi", "110001"], ["Sample Customer Five", "Bengaluru", "Karnataka", "560001"]] as const;
  const affordable = PRODUCTS.filter((p) => p.price < 200000);
  for (let i = 0; i < 46; i++) {
    const days = Math.floor(rand() * 58) + rand();
    const who = pickOne(people);
    const items = Array.from({ length: rand() > 0.7 ? 2 : 1 }, () => bySlug.get(pickOne(affordable).slug)!).filter((x, j, a) => a.indexOf(x) === j);
    const lines = items.map((p) => ({ unitPrice: p.price, quantity: 1, gstRate: p.gstRate }));
    const cod = items.every((p) => p.price < 2_000_000) && rand() > 0.5;
    const q = quote(lines, DEFAULT_SETTINGS, { state: who[2], cod });
    const status = days > 9 ? (rand() > 0.07 ? "delivered" : "cancelled") : days > 5 ? "shipped" : days > 2 ? "packed" : "placed";
    const [o] = await db
      .insert(s.orders)
      .values({
        number: `SAMPLE${String(i + 1).padStart(3, "0")}`, accessToken: randomBytes(18).toString("base64url"), email: `sample${(i % 5) + 1}@example.com`, phone: "0000000000",
        address: { name: who[0], phone: "0000000000", line1: "Sample address", city: who[1], state: who[2], pincode: who[3] }, status, paymentMethod: cod ? "cod" : "test",
        paymentStatus: status === "cancelled" ? (cod ? "unpaid" : "refunded") : cod && status !== "delivered" ? "unpaid" : "paid", stockHeld: false,
        subtotal: q.subtotal, discount: 0, shipping: q.shipping, codFee: q.codFee, tax: q.tax, total: q.total, deliveredAt: status === "delivered" ? ago(days - 6) : null, isSample: true, createdAt: ago(days),
      })
      .returning();
    await db.insert(s.orderItems).values(items.map((p) => ({ orderId: o.id, productId: p.id, name: p.name, sku: p.sku, image: `/products/${p.slug}-1.webp`, quantity: 1, unitPrice: p.price, hsn: p.hsn, gstRate: p.gstRate })));
    await db.insert(s.orderEvents).values({ orderId: o.id, status: "placed", message: "Sample order.", createdAt: ago(days) });
  }
  console.log(`Added ${CATEGORIES.length} categories, ${ids.size - CATEGORIES.length} sub-categories, ${PRODUCTS.length} sample products and 46 sample orders.`);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
