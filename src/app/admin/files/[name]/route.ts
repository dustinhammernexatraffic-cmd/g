import { getUser } from "@/lib/auth";
import { readStored } from "@/lib/files";

// Files that customers attach to a request. Only the store team can open them.
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  if ((await getUser())?.role !== "admin") return new Response("Not found", { status: 404 });
  const { name } = await params;
  const file = await readStored("private", name);
  if (!file) return new Response("Not found", { status: 404 });
  const way = file.type === "application/pdf" ? "attachment" : "inline";
  return new Response(new Uint8Array(file.data), { headers: { "content-type": file.type, "content-disposition": `${way}; filename="${name}"`, "cache-control": "private, no-store" } });
}
