import { desc, eq } from "drizzle-orm";
import { setRequestStatus } from "@/app/admin/actions";
import { Act } from "@/components/admin/buttons";
import { Filters, Head, Nothing, Status } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requests } from "@/lib/schema";

export const metadata = { title: "Requests" };
const TYPES = { custom: "Custom design", consultation: "Consultation", contact: "Message" } as const;
const nice = (k: string) => (k[0].toUpperCase() + k.slice(1)).replace(/([a-z])([A-Z])/g, (_, a, b) => `${a} ${b.toLowerCase()}`);

export default async function Requests({ searchParams }: { searchParams: Promise<{ type?: string; show?: string }> }) {
  await requireAdmin();
  const q = await searchParams;
  const type = q.type && Object.hasOwn(TYPES, q.type) ? (q.type as keyof typeof TYPES) : "";
  const show = q.show === "closed" ? "closed" : "open";
  const all = await db.select().from(requests).where(type ? eq(requests.type, type) : undefined).orderBy(desc(requests.createdAt), desc(requests.id)).limit(300);
  const list = all.filter((r) => (r.status === "closed") === (show === "closed"));
  return (
    <>
      <Head title="Requests" text="Custom designs, consultation bookings and messages from the contact page." />
      <div className="mb-5 flex flex-wrap justify-between gap-3">
        <Filters base="/admin/requests" name="type" value={type} keep={{ show }} options={[["", "All"], ...Object.entries(TYPES)]} />
        <Filters base="/admin/requests" name="show" value={show} keep={{ type }} options={[["open", "Open"], ["closed", "Closed"]]} />
      </div>
      {!list.length && <Nothing>{show === "open" ? "No open requests." : "No closed requests."}</Nothing>}
      <ul className="grid gap-4">
        {list.map((r) => (
          <li key={r.id} className="panel grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-3"><Status value={r.status} /><span>{TYPES[r.type]}</span><span className="text-soft">{formatDateTime(r.createdAt)}</span></p>
              {r.subject && <h2 className="h3 mt-3">{r.subject}</h2>}
              {r.message && <p className="mt-2 max-w-[70ch] whitespace-pre-line">{r.message}</p>}
              {Object.keys(r.details).length > 0 && <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">{Object.entries(r.details).map(([k, v]) => <div key={k}><dt className="text-soft">{nice(k)}</dt><dd>{v}</dd></div>)}</dl>}
              {r.files.length > 0 && <p className="mt-4 flex flex-wrap gap-5">{r.files.map((f, i) => <a key={f} href={`/admin/files/${f}`} target="_blank" className="link">{f.endsWith(".pdf") ? "Download PDF" : "Open picture"} {i + 1}</a>)}</p>}
            </div>
            <div><p className="font-medium">{r.name}</p><p><a href={`mailto:${r.email}`} className="link break-all">{r.email}</a></p>{r.phone && <p><a href={`tel:+91${r.phone}`} className="link">{r.phone}</a></p>}
              <div className="mt-4 flex flex-wrap gap-5">{r.status === "new" && <Act action={setRequestStatus.bind(null, r.id, "in_progress")}>Start</Act>}{r.status !== "closed" ? <Act action={setRequestStatus.bind(null, r.id, "closed")}>Close</Act> : <Act action={setRequestStatus.bind(null, r.id, "in_progress")}>Reopen</Act>}</div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
