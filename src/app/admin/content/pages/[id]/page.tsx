import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { savePage } from "@/app/admin/actions";
import { Head } from "@/components/admin/ui";
import { WritingHelp } from "@/components/admin/writing-help";
import { ActionForm, Field, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { pages } from "@/lib/schema";

export const metadata = { title: "Page" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const [p] = await db.select().from(pages).where(eq(pages.id, Number((await params).id) || 0)).limit(1);
  if (!p) notFound();
  return (
    <>
      <p className="mb-3"><Link href="/admin/content" className="link">All content</Link></p>
      <Head title={p.title}><Link href={p.slug === "about" ? "/about" : `/policies/${p.slug}`} target="_blank" className="btn btn-line min-h-11">View page</Link></Head>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="panel"><ActionForm action={savePage}>
          <input type="hidden" name="id" value={p.id} />
          <Field name="title" label="Title" defaultValue={p.title} />
          <Field name="intro" label="Line under the title" optional defaultValue={p.intro} />
          <Field name="body" label="Text" as="textarea" size={26} defaultValue={p.body} />
          <Submit className="btn btn-primary justify-self-start" busy="Saving">Save page</Submit>
        </ActionForm></div>
        <WritingHelp note={p.slug === "about" ? "Keep the section headings. The page uses them to place the pictures." : "This text is a starting point. Ask a lawyer to read it before you open the shop."} />
      </div>
    </>
  );
}
