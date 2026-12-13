import { NextResponse } from "next/server";
import { renderToStream } from "@react-pdf/renderer";
import React from "react";
import { getAccount } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { getPlayer, getProfile } from "@/lib/data";
import { gatePdfExport } from "@/lib/pdf/gate";
import { PlayerReport, type PlayerReportData } from "@/lib/pdf/PlayerReport";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const account = await getAccount();
  if (!account) return NextResponse.redirect(new URL("/login", _req.url));
  const gate = await gatePdfExport(account);
  if (!gate.ok) return NextResponse.redirect(new URL("/pricing", _req.url));

  const [p, prof] = await Promise.all([getPlayer(params.slug), getProfile(params.slug)]);
  if (!p) return new NextResponse("Not found", { status: 404 });

  let teamName: string | null = null, logoUrl: string | null = null;
  if (gate.branded && account.teamId) {
    const { data } = await createServerSupabase().from("teams").select("name, logo_url").eq("id", account.teamId).maybeSingle();
    teamName = (data as any)?.name ?? null;
    logoUrl = (data as any)?.logo_url ?? null;
  }

  const byMetric = (m: string) => prof?.radar.find((r) => r.metric === m)?.value ?? 0;
  const data: PlayerReportData = {
    name: p.name, position: p.position, club: p.club.name, league: p.league.name, country: p.club.country, season: p.season,
    rating: p.rating, ratingLow: p.ratingLow, ratingHigh: p.ratingHigh, percentile: p.percentile,
    stats: [
      { label: "Hitting %", value: `${(p.stats.killPct * 100).toFixed(1)}%`, pctl: byMetric("Attack") },
      { label: "Kills", value: String(p.stats.kills), pctl: byMetric("Power") },
      { label: "Blocks", value: String(p.stats.blocks), pctl: byMetric("Block") },
      { label: "Digs", value: String(p.stats.digs), pctl: byMetric("Dig") },
      { label: "Aces", value: String(p.stats.aces), pctl: byMetric("Serve") },
      { label: "Receptions", value: String(p.stats.receptions), pctl: byMetric("Receive") },
    ],
    brand: { teamName, logoUrl, mark: gate.branded ? "credit" : "full" },
    generated: new Date().toISOString().slice(0, 10),
  };

  const stream = await renderToStream(React.createElement(PlayerReport, { d: data }) as any);
  return new NextResponse(stream as any, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${p.slug}-volleyratings.pdf"`,
    },
  });
}
