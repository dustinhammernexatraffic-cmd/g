import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePost, savePost } from "@/app/admin/actions";
import { Act } from "@/components/admin/buttons";
import { ImageField } from "@/components/admin/image-field";
import { Check, Head } from "@/components/admin/ui";
import { WritingHelp } from "@/components/admin/writing-help";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { posts } from "@/lib/schema";

export const metadata = { title: "Article" };

export default async function EditPost({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const p = id === "new" ? undefined : (await db.select().from(posts).where(eq(posts.id, Number(id) || 0)).limit(1))[0];
  if (id !== "new" && !p) notFound();
  return (
    <>
      <p className="mb-3"><Link href="/admin/content" className="link">All content</Link></p>
      <Head title={p?.title ?? "Write an article"}>{p?.published && <Link href={`/blog/${p.slug}`} target="_blank" className="btn btn-line min-h-11">View article</Link>}</Head>
      {saved && <p role="status" className="cut-sm mb-5 bg-emerald-50 px-4 py-3 text-emerald-700">Article added.</p>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="panel"><ActionForm action={savePost} className="grid gap-5 md:grid-cols-2">
          {p && <input type="hidden" name="id" value={p.id} />}
          <Field name="title" label="Title" defaultValue={p?.title} className="md:col-span-2" />
          <Field name="topic" label="Topic" defaultValue={p?.topic ?? "Guides"} />
          <Field name="slug" label="Web address" optional defaultValue={p?.slug} hint="Made from the title if empty." />
          <Field name="excerpt" label="Short summary" defaultValue={p?.excerpt} maxLength={300} className="md:col-span-2" />
          <Field name="body" label="Text" as="textarea" size={22} defaultValue={p?.body} className="md:col-span-2" />
          <ImageField current={p?.image} />
          <div className="self-end"><Check name="published" label="Show in the journal" on={p?.published ?? true} /></div>
          <div className="md:col-span-2"><Submit busy="Saving">{p ? "Save article" : "Add article"}</Submit></div>
        </ActionForm></div>
        <WritingHelp />
      </div>
      {p && <div className="mt-10"><Act action={deletePost.bind(null, p.id)} confirm={`Delete "${p.title}"? This cannot be undone.`} className="btn btn-danger" busy="Deleting">Delete this article</Act></div>}
    </>
  );
}
