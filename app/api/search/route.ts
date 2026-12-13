import { NextResponse } from "next/server";
import { getPlayers } from "@/lib/data";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const pos = (url.searchParams.get("pos") ?? undefined) as any;
  if (q.length < 2) return NextResponse.json({ results: [] });
  const { rows } = await getPlayers({ q, position: pos, sort: "rating", pageSize: 8 });
  return NextResponse.json({
    results: rows.map((p) => ({
      slug: p.slug, name: p.name, club: p.club.name, country: p.club.country,
      position: p.position, rating: p.rating,
    })),
  });
}
