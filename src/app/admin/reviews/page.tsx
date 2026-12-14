import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { setReview } from "@/app/admin/actions";
import { Act } from "@/components/admin/buttons";
import { Filters, Head, Nothing } from "@/components/admin/ui";
import { Stars } from "@/components/ui/bits";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { products, reviews } from "@/lib/schema";

export const metadata = { title: "Reviews" };

export default async function Reviews({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  await requireAdmin();
  const { show } = await searchParams;
  const tab = show === "approved" || show === "rejected" ? show : "pending";
  const list = await db.select({ r: reviews, p: { name: products.name, slug: products.slug } }).from(reviews).innerJoin(products, eq(products.id, reviews.productId)).where(eq(reviews.status, tab)).orderBy(desc(reviews.createdAt)).limit(100);
  return (
    <>
      <Head title="Reviews" text="A review shows in the shop only after you approve it. Featured reviews also show on the homepage." />
      <div className="mb-5"><Filters base="/admin/reviews" name="show" value={tab} options={[["pending", "Waiting"], ["approved", "Approved"], ["rejected", "Rejected"]]} /></div>
      {!list.length && <Nothing>{tab === "pending" ? "No reviews are waiting." : "Nothing here."}</Nothing>}
      <ul className="grid gap-4 lg:grid-cols-2">
        {list.map(({ r, p }) => (
          <li key={r.id} className="panel flex flex-col">
            <p className="flex flex-wrap items-center gap-x-3"><Stars value={r.rating} /><Link href={`/product/${p.slug}`} target="_blank" className="link">{p.name}</Link></p>
            {r.title && <p className="mt-3 font-medium">{r.title}</p>}
            <p className="mt-1 grow">{r.body}</p>
            <p className="mt-3 text-soft">{r.name}{r.city && `, ${r.city}`}, {formatDate(r.createdAt)}{r.verified && ", bought this piece"}{r.isSample && ", sample"}{r.featured && ", on the homepage"}</p>
            <div className="mt-4 flex flex-wrap gap-5">
              {r.status !== "approved" && <Act action={setReview.bind(null, r.id, "approved")}>Approve</Act>}
              {r.status !== "rejected" && <Act action={setReview.bind(null, r.id, "rejected")}>Reject</Act>}
              {r.status === "approved" && <Act action={setReview.bind(null, r.id, r.featured ? "unfeature" : "feature")}>{r.featured ? "Take off homepage" : "Show on homepage"}</Act>}
              <Act action={setReview.bind(null, r.id, "delete")} confirm="Delete this review? This cannot be undone." className="link text-danger" busy="Deleting">Delete</Act>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
