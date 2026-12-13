import { NextResponse } from "next/server";
import { getPlayers, getLeagues } from "@/lib/data";
import { getAccountPlan } from "@/lib/auth";
import { parseSmartQuery } from "@/lib/smart-search";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const plan = await getAccountPlan();
  if (!plan.features.aiSearch) return NextResponse.json({ error: "upgrade" }, { status: 403 });

  const { q } = await req.json().catch(() => ({ q: "" }));
  if (!q || typeof q !== "string") return NextResponse.json({ error: "empty" }, { status: 400 });

  const leagues = await getLeagues();
  const { filters, explanation } = parseSmartQuery(q, leagues);
  const { rows } = await getPlayers(filters);
  return NextResponse.json({
    explanation, filters,
    results: rows.map((p) => ({
      slug: p.slug, name: p.name, position: p.position, club: p.club.name,
      country: p.club.country, rating: p.rating, killPct: p.stats.killPct, percentile: p.percentile,
    })),
  });
}
