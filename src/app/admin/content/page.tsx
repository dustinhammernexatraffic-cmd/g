import { asc, desc } from "drizzle-orm";
import Link from "next/link";
import { deleteFaq, saveFaq } from "@/app/admin/actions";
import { Act } from "@/components/admin/buttons";
import { Check, Head, Status } from "@/components/admin/ui";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { faqs, pages, posts } from "@/lib/schema";

export const metadata = { title: "Content" };

export default async function Content({ searchParams }: { searchParams: Promise<{ faq?: string }> }) {
  await requireAdmin();
  const { faq } = await searchParams;
  const [pageList, postList, faqList] = await Promise.all([db.select().from(pages).orderBy(asc(pages.id)), db.select().from(posts).orderBy(desc(posts.createdAt)), db.select().from(faqs).orderBy(asc(faqs.sort), asc(faqs.id))]);
  const f = faqList.find((x) => x.id === Number(faq));
  return (
    <>
      <Head title="Content" text="The words on your website: fixed pages, journal articles, and questions and answers." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section>
          <h2 className="h3 mb-3">Pages</h2>
          <div className="sheet"><table><tbody>{pageList.map((p) => <tr key={p.id}><td><Link href={`/admin/content/pages/${p.id}`} className="link font-medium">{p.title}</Link></td><td className="text-right whitespace-nowrap text-soft">Changed {formatDate(p.updatedAt)}</td></tr>)}</tbody></table></div>
        </section>
        <section>
          <div className="mb-3 flex items-baseline justify-between gap-4"><h2 className="h3">Journal</h2><Link href="/admin/content/posts/new" className="link">Write an article</Link></div>
          <div className="sheet"><table><tbody>{postList.map((p) => <tr key={p.id}><td><Link href={`/admin/content/posts/${p.id}`} className="link font-medium">{p.title}</Link></td><td className="text-right whitespace-nowrap text-soft">{p.published ? formatDate(p.createdAt) : <Status value="draft" />}</td></tr>)}</tbody></table></div>
        </section>
      </div>
      <section id="questions" className="mt-10 scroll-mt-20">
        <div className="mb-3 flex items-baseline justify-between gap-4"><h2 className="h3">Questions and answers</h2><Link href="/admin/content?faq=new#questions" className="link">Add a question</Link></div>
        {(f || faq === "new") && (
          <div className="panel mb-5">
            <ActionForm key={f?.id ?? "new"} action={saveFaq} reset={!f} className="grid gap-5 md:grid-cols-2">
              {f && <input type="hidden" name="id" value={f.id} />}
              <Field name="question" label="Question" defaultValue={f?.question} className="md:col-span-2" />
              <Field name="answer" label="Answer" as="textarea" size={4} defaultValue={f?.answer} className="md:col-span-2" />
              <Field name="topic" label="Topic" defaultValue={f?.topic} hint="Questions are grouped by topic." list="topics" />
              <datalist id="topics">{[...new Set(faqList.map((x) => x.topic))].map((t) => <option key={t} value={t} />)}</datalist>
              <Field name="sort" label="Position" inputMode="numeric" defaultValue={f?.sort ?? faqList.length} />
              <div className="md:col-span-2"><Check name="onProduct" label="Also show on product pages" on={f?.onProduct} /></div>
              <div className="flex flex-wrap items-center gap-4 md:col-span-2"><Submit busy="Saving">Save question</Submit><Link href="/admin/content#questions" className="link">Close</Link></div>
            </ActionForm>
          </div>
        )}
        <div className="sheet"><table><thead><tr><th>Question</th><th>Topic</th><th>On products</th><th /></tr></thead><tbody>{faqList.map((x) => <tr key={x.id}><td className="min-w-64"><Link href={`/admin/content?faq=${x.id}#questions`} className="link">{x.question}</Link></td><td>{x.topic}</td><td>{x.onProduct ? "Yes" : "No"}</td><td className="text-right"><Act action={deleteFaq.bind(null, x.id)} confirm="Delete this question?" className="link text-danger" busy="Deleting">Delete</Act></td></tr>)}</tbody></table></div>
      </section>
    </>
  );
}
