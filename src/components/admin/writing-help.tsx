export function WritingHelp({ note }: { note?: string }) {
  return (
    <aside className="panel">
      <h2 className="h3">Formatting</h2>
      {note && <p className="mt-2">{note}</p>}
      <dl className="mt-4 grid gap-3">{[["## Heading", "A section heading"], ["**bold**", "Bold text"], ["- item", "A list, one item per line"], ["[text](/shop)", "A link"], ["Empty line", "A new paragraph"]].map(([k, v]) => <div key={k}><dt className="font-medium">{k}</dt><dd className="text-soft">{v}</dd></div>)}</dl>
    </aside>
  );
}
