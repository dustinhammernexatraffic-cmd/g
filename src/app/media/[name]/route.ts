import { readStored } from "@/lib/files";

// Pictures uploaded in the admin area.
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const file = await readStored("public", (await params).name);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), { headers: { "content-type": file.type, "cache-control": "public, max-age=31536000, immutable" } });
}
