import Link from "next/link";
import { label } from "@/lib/format";

export function Head({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div><h1 className="h2">{title}</h1>{text && <p className="mt-1.5 max-w-[68ch] text-soft">{text}</p>}</div>
      {children && <div className="flex max-w-full flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}

const TONE: Record<string, string> = {
  good: "bg-emerald-50 text-emerald-700", wait: "bg-champagne-50 text-[#6b4f16]", bad: "bg-danger-50 text-danger", calm: "bg-ivory-200 text-ink",
};
const STATUS_TONE: Record<string, string> = {
  delivered: "good", paid: "good", approved: "good", active: "good", sent: "good", closed: "calm", refunded: "calm", draft: "calm", pending_payment: "wait", placed: "wait", unpaid: "wait", requested: "wait", pending: "wait", new: "wait",
  cancelled: "bad", failed: "bad", rejected: "bad", part_refunded: "calm", logged: "wait",
};
const MORE: Record<string, string> = { active: "Active", draft: "Draft", pending: "Waiting", new: "New", in_progress: "In progress", closed: "Closed", sent: "Sent", logged: "Saved, not sent" };
export const Status = ({ value }: { value: string }) => <span className={`cut-sm inline-block px-2.5 py-0.5 text-[0.9rem] font-medium whitespace-nowrap ${TONE[STATUS_TONE[value] ?? "calm"]}`}>{MORE[value] ?? label(value)}</span>;

export function Filters({ base, name, value, options, keep = {} }: { base: string; name: string; value: string; options: [string, string][]; keep?: Record<string, string | undefined> }) {
  return (
    <nav aria-label="Filter" className="no-bar -mx-5 flex gap-1 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
      {options.map(([v, text]) => {
        const q = new URLSearchParams(Object.entries({ ...keep, [name]: v }).filter((e): e is [string, string] => Boolean(e[1])));
        return <Link key={v} href={`${base}${q.size ? `?${q}` : ""}`} aria-current={v === value ? "page" : undefined} className={`cut-sm px-3.5 py-2 whitespace-nowrap ${v === value ? "bg-navy text-white" : "bg-white hover:bg-ivory-200"}`}>{text}</Link>;
      })}
    </nav>
  );
}

export function SearchBox({ placeholder, value, keep = {} }: { placeholder: string; value?: string; keep?: Record<string, string | undefined> }) {
  return (
    <form role="search" className="flex w-full gap-2 sm:w-auto">
      {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <input name="q" type="search" defaultValue={value} aria-label={placeholder} placeholder={placeholder} className="input min-h-11 sm:w-72" />
      <button type="submit" className="btn btn-line min-h-11">Search</button>
    </form>
  );
}

export function Pager({ page, pages, base, keep }: { page: number; pages: number; base: string; keep: Record<string, string | undefined> }) {
  if (pages < 2) return null;
  const to = (n: number) => `${base}?${new URLSearchParams(Object.entries({ ...keep, page: String(n) }).filter((e): e is [string, string] => Boolean(e[1])))}`;
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-4">
      {page > 1 ? <Link href={to(page - 1)} className="btn btn-line btn-sm">Previous</Link> : <span />}
      <span className="text-soft">Page {page} of {pages}</span>
      {page < pages ? <Link href={to(page + 1)} className="btn btn-line btn-sm">Next</Link> : <span />}
    </nav>
  );
}

export const Nothing = ({ children }: { children: React.ReactNode }) => <p className="panel text-soft">{children}</p>;
export const Check = ({ name, label: text, on, hint }: { name: string; label: string; on?: boolean; hint?: string }) => (
  <label className="flex items-start gap-2.5"><input type="checkbox" name={name} value="1" defaultChecked={on} className="check" /><span>{text}{hint && <span className="hint block">{hint}</span>}</span></label>
);
