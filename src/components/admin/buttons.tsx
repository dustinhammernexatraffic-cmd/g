"use client";

import { Submit } from "../ui/form";

// A one-button form for small actions such as delete. The server action arrives with its values already bound.
export function Act({ action, children, confirm, className = "link", busy = "Saving" }: { action: () => Promise<unknown>; children: React.ReactNode; confirm?: string; className?: string; busy?: string }) {
  return <form action={async () => { await action(); }} className="inline-flex"><Submit confirm={confirm} className={className} busy={busy}>{children}</Submit></form>;
}
