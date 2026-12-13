import { NextResponse } from "next/server";
import { getPlayers } from "@/lib/data";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ results: [] });
  const { rows } = await getPlayers({ q, sort: "rating", pageSize: 8 });
  return NextResponse.json({
    results: rows.map((p) => ({
      slug: p.slug, name: p.name, club: p.club.name, country: p.club.country,
      position: p.position, rating: p.rating,
    })),
  });
}
