import React from "react";
import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { PDF } from "./theme";

export type SquadGapReportData = {
  club: string; league: string;
  composite: number | null; compositePercentile: number; projectedWinRate: number | null;
  positions: { position: string; depth: number; clubAvg: number | null; leagueMedian: number; leaguePercentile: number; winImpactToMedian: number; status: string; depthRisk: boolean; targets: { name: string; club: string; rating: number | null; uplift: number }[] }[];
  brand: { teamName: string | null; logoUrl: string | null };
  pilot: { teams: number; cvR2: number };
  generated: string;
};

const SC: Record<string, string> = { strong: PDF.volt, ok: PDF.azure, weak: PDF.amber, gap: PDF.danger };
const SL: Record<string, string> = { strong: "Strong", ok: "Adequate", weak: "Below par", gap: "Gap" };

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, color: PDF.ink, fontFamily: "Helvetica" },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16, borderBottomWidth: 1, borderBottomColor: PDF.line, paddingBottom: 12 },
  logo: { width: 32, height: 32, objectFit: "contain", marginRight: 8 },
  wordmark: { fontSize: 13, fontFamily: "Helvetica-Bold", color: PDF.navy },
  volt: { color: PDF.volt },
  h1: { fontSize: 20, fontFamily: "Helvetica-Bold" },
  sub: { fontSize: 11, color: PDF.muted, marginTop: 3 },
  kpis: { flexDirection: "row", gap: 10, marginTop: 12, marginBottom: 4 },
  kpi: { backgroundColor: PDF.surface, borderRadius: 6, padding: 10, width: 150 },
  kpiNum: { fontSize: 20, fontFamily: "Helvetica-Bold" },
  kpiCap: { fontSize: 8, color: PDF.muted },
  th: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: PDF.line, paddingBottom: 5, marginTop: 16, fontFamily: "Helvetica-Bold", fontSize: 9, color: PDF.muted },
  tr: { flexDirection: "row", paddingVertical: 6, borderBottomWidth: 0.5, borderBottomColor: PDF.line, alignItems: "center" },
  cPos: { width: 120 }, cNum: { width: 48, textAlign: "right" }, cImp: { width: 60, textAlign: "right" }, cStatus: { width: 70, textAlign: "right", fontFamily: "Helvetica-Bold" },
  footer: { position: "absolute", bottom: 26, left: 40, right: 40, borderTopWidth: 1, borderTopColor: PDF.line, paddingTop: 8, fontSize: 7.5, color: PDF.muted },
});

export function SquadGapReport({ d }: { d: SquadGapReportData }) {
  const weak = d.positions.filter((p) => p.status === "weak" || p.status === "gap");
  return (
    <Document title={`${d.club} — Squad analysis`} author="VolleyRatings">
      <Page size="A4" style={s.page}>
        <View style={s.brandRow}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {d.brand.logoUrl ? <Image src={d.brand.logoUrl} style={s.logo} /> : null}
            <Text style={s.wordmark}>{d.brand.teamName ?? d.club}</Text>
          </View>
          <Text style={s.wordmark}>Volley<Text style={s.volt}>Ratings</Text></Text>
        </View>

        <Text style={s.h1}>Squad analysis</Text>
        <Text style={s.sub}>{d.club} · {d.league}</Text>

        <View style={s.kpis}>
          <View style={s.kpi}><Text style={s.kpiNum}>{d.composite ?? "–"}<Text style={{ fontSize: 11, color: PDF.muted }}> /100</Text></Text><Text style={s.kpiCap}>SQUAD SCORE · {d.compositePercentile}th PCT IN LEAGUE</Text></View>
          <View style={s.kpi}><Text style={s.kpiNum}>{d.projectedWinRate != null ? Math.round(d.projectedWinRate * 100) + "%" : "–"}</Text><Text style={s.kpiCap}>PROJECTED WIN RATE (MODEL)</Text></View>
        </View>

        <View style={s.th}>
          <Text style={s.cPos}>Position</Text>
          <Text style={s.cNum}>Depth</Text>
          <Text style={s.cNum}>Squad</Text>
          <Text style={s.cNum}>Median</Text>
          <Text style={s.cNum}>Pct</Text>
          <Text style={s.cImp}>Win +pp</Text>
          <Text style={s.cStatus}>Status</Text>
        </View>
        {d.positions.map((p) => (
          <View key={p.position} style={s.tr}>
            <Text style={s.cPos}>{p.position}{p.depthRisk ? "  (thin)" : ""}</Text>
            <Text style={s.cNum}>{p.depth}</Text>
            <Text style={s.cNum}>{p.clubAvg ?? "–"}</Text>
            <Text style={s.cNum}>{p.leagueMedian}</Text>
            <Text style={s.cNum}>{p.leaguePercentile}</Text>
            <Text style={[s.cImp, { color: p.winImpactToMedian > 0 ? PDF.volt : PDF.muted }]}>{p.winImpactToMedian > 0 ? "+" + p.winImpactToMedian : "—"}</Text>
            <Text style={[s.cStatus, { color: SC[p.status] }]}>{SL[p.status]}</Text>
          </View>
        ))}

        {weak.length > 0 && (
          <View style={{ marginTop: 16 }}>
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 12, marginBottom: 6 }}>Priority targets (by projected win-rate uplift)</Text>
            {weak.map((p) => (
              <View key={p.position} style={{ marginBottom: 8 }}>
                <Text style={{ fontFamily: "Helvetica-Bold", color: SC[p.status] }}>{p.position}</Text>
                {p.targets.length ? p.targets.map((t) => (
                  <Text key={t.name} style={{ marginBottom: 2, color: PDF.muted }}>• {t.name} ({t.club}) — {t.rating == null ? "–" : Math.round(t.rating)}{t.uplift > 0 ? `   +${t.uplift}pp` : ""}</Text>
                )) : <Text style={{ color: PDF.muted }}>No higher-rated targets available in-league.</Text>}
              </View>
            ))}
          </View>
        )}

        <Text style={s.footer}>Generated {d.generated} · Calibrated on NCAA D1 women's pilot ({d.pilot.teams} teams, out-of-sample R²={d.pilot.cvR2}). "+pp" = expected percentage-point gain in season win rate. VolleyRatings is independent; ratings are statistical estimates.</Text>
      </Page>
    </Document>
  );
}
