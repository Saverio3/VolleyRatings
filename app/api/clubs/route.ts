import { NextResponse } from "next/server";
import { searchClubs } from "@/lib/data";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  const clubs = await searchClubs(q);
  return NextResponse.json({ results: clubs.map((c) => ({ slug: c.slug, name: c.name, country: c.country })) });
}
