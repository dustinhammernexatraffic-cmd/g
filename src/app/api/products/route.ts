import { NextResponse } from "next/server";
import { cardsByIds } from "@/lib/catalog";

// Cards for the recently viewed list, which lives in the browser.
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 12);
  return NextResponse.json(await cardsByIds(ids));
}
