import { count, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { sendTestEmail } from "@/app/admin/actions";
import { Head, Nothing, Status } from "@/components/admin/ui";
import { ActionForm, Submit } from "@/components/ui/form";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { emailConfigured } from "@/lib/email";
import { formatDateTime, plural } from "@/lib/format";
import { emails, subscribers } from "@/lib/schema";

export const metadata = { title: "Emails" };

export default async function Emails({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  await requireAdmin();
  const { open } = await searchParams;
  const [list, [one], [subs]] = await Promise.all([
    db.select({ id: emails.id, to: emails.to, subject: emails.subject, status: emails.status, error: emails.error, createdAt: emails.createdAt }).from(emails).orderBy(desc(emails.id)).limit(100),
    db.select().from(emails).where(eq(emails.id, Number(open) || 0)).limit(1),
    db.select({ n: count() }).from(subscribers),
  ]);
  return (
    <>
      <Head title="Emails" text={emailConfigured() ? "The last 100 messages your shop sent." : "Email sending is not set up, so messages are only saved here. Add your SMTP details to the .env.local file to send them."}><a href="/admin/export/subscribers" className="btn btn-line min-h-11">Newsletter list ({plural(subs.n, "person", "people")})</a></Head>
      <ActionForm action={sendTestEmail} className="mb-6 grid justify-items-start gap-3"><Submit className="btn btn-line" busy="Sending">Send me a test email</Submit></ActionForm>
      {one && <section className="panel mb-6"><div className="mb-4 flex justify-between gap-4"><div><h2 className="h3">{one.subject}</h2><p className="text-soft">To {one.to}</p></div><Link href="/admin/emails" className="link">Close</Link></div><iframe title={one.subject} srcDoc={one.html} sandbox="" className="h-[36rem] w-full border border-line" /></section>}
      {list.length ? <div className="sheet"><table><thead><tr><th>Subject</th><th>To</th><th>When</th><th>Status</th></tr></thead><tbody>{list.map((e) => <tr key={e.id}><td><Link href={`/admin/emails?open=${e.id}`} className="link">{e.subject}</Link></td><td>{e.to}</td><td className="whitespace-nowrap">{formatDateTime(e.createdAt)}</td><td><Status value={e.status} />{e.error && <span className="block text-danger">{e.error}</span>}</td></tr>)}</tbody></table></div> : <Nothing>No emails yet.</Nothing>}
    </>
  );
}
