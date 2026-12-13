import { NextResponse } from "next/server";
import { renderToStream } from "@react-pdf/renderer";
import React from "react";
import { getAccount, getAccountPlan } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { getSquadGap } from "@/lib/analysis";
import { gatePdfExport } from "@/lib/pdf/gate";
import { SquadGapReport, type SquadGapReportData } from "@/lib/pdf/SquadGapReport";

export const runtime = "nodejs";

export async function GET(req: Request, { params }: { params: { clubSlug: string } }) {
  const account = await getAccount();
  if (!account) return NextResponse.redirect(new URL("/login", req.url));
  const plan = await getAccountPlan();
  if (!plan.features.squadGapAnalysis) return NextResponse.redirect(new URL("/pricing", req.url));
  const gate = await gatePdfExport(account);
  if (!gate.ok) return NextResponse.redirect(new URL("/pricing", req.url));

  const gap = await getSquadGap(params.clubSlug);
  if (!gap.club) return new NextResponse("Not found", { status: 404 });

  let teamName: string | null = null, logoUrl: string | null = null;
  if (gate.branded && account.teamId) {
    const { data } = await createServerSupabase().from("teams").select("name, logo_url").eq("id", account.teamId).maybeSingle();
    teamName = (data as any)?.name ?? null;
    logoUrl = (data as any)?.logo_url ?? null;
  }

  const data: SquadGapReportData = {
    club: gap.club.name, league: gap.league?.name ?? "", squadAvg: gap.squadAvg, leagueAvg: gap.leagueAvg,
    positions: gap.positions.map((p) => ({
      position: p.position, depth: p.depth, clubAvg: p.clubAvg, benchmark: p.benchmark, gap: p.gap, status: p.status,
      targets: p.targets.map((t) => ({ name: t.name, club: t.club.name, rating: t.rating })),
    })),
    brand: { teamName, logoUrl },
    generated: new Date().toISOString().slice(0, 10),
  };

  const stream = await renderToStream(React.createElement(SquadGapReport, { d: data }) as any);
  return new NextResponse(stream as any, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${gap.club.slug}-squad-gap.pdf"` },
  });
}
