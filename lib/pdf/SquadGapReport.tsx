import React from "react";
import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { PDF } from "./theme";

export type SquadGapReportData = {
  club: string; league: string; squadAvg: number | null; leagueAvg: number;
  positions: { position: string; depth: number; clubAvg: number | null; benchmark: number; gap: number | null; status: string; targets: { name: string; club: string; rating: number | null }[] }[];
  brand: { teamName: string | null; logoUrl: string | null };
  generated: string;
};

const STATUS_COLOR: Record<string, string> = { strong: PDF.volt, ok: PDF.azure, weak: PDF.amber, gap: PDF.danger };
const STATUS_LABEL: Record<string, string> = { strong: "Strong", ok: "Adequate", weak: "Below par", gap: "Gap" };

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, color: PDF.ink, fontFamily: "Helvetica" },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16, borderBottomWidth: 1, borderBottomColor: PDF.line, paddingBottom: 12 },
  logo: { width: 32, height: 32, objectFit: "contain", marginRight: 8 },
  wordmark: { fontSize: 13, fontFamily: "Helvetica-Bold", color: PDF.navy },
  volt: { color: PDF.volt },
  h1: { fontSize: 20, fontFamily: "Helvetica-Bold" },
  sub: { fontSize: 11, color: PDF.muted, marginTop: 3 },
  kpis: { flexDirection: "row", gap: 10, marginTop: 12, marginBottom: 8 },
  kpi: { backgroundColor: PDF.surface, borderRadius: 6, padding: 10, width: 120 },
  kpiNum: { fontSize: 20, fontFamily: "Helvetica-Bold" },
  kpiCap: { fontSize: 8, color: PDF.muted },
  th: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: PDF.line, paddingBottom: 5, marginTop: 14, fontFamily: "Helvetica-Bold", fontSize: 9, color: PDF.muted },
  tr: { flexDirection: "row", paddingVertical: 6, borderBottomWidth: 0.5, borderBottomColor: PDF.line, alignItems: "center" },
  cPos: { width: 120 }, cNum: { width: 55, textAlign: "right" }, cStatus: { width: 80, textAlign: "right", fontFamily: "Helvetica-Bold" },
  targets: { marginTop: 16 },
  tLine: { marginBottom: 3, color: PDF.muted },
  footer: { position: "absolute", bottom: 28, left: 40, right: 40, borderTopWidth: 1, borderTopColor: PDF.line, paddingTop: 8, fontSize: 7.5, color: PDF.muted },
});

export function SquadGapReport({ d }: { d: SquadGapReportData }) {
  const weak = d.positions.filter((p) => p.status === "weak" || p.status === "gap");
  return (
    <Document title={`${d.club} — Squad gap analysis`} author="VolleyRatings">
      <Page size="A4" style={s.page}>
        <View style={s.brandRow}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            {d.brand.logoUrl ? <Image src={d.brand.logoUrl} style={s.logo} /> : null}
            <Text style={s.wordmark}>{d.brand.teamName ?? d.club}</Text>
          </View>
          <Text style={s.wordmark}>Volley<Text style={s.volt}>Ratings</Text></Text>
        </View>

        <Text style={s.h1}>Squad gap analysis</Text>
        <Text style={s.sub}>{d.club} · {d.league}</Text>

        <View style={s.kpis}>
          <View style={s.kpi}><Text style={s.kpiNum}>{d.squadAvg ?? "–"}</Text><Text style={s.kpiCap}>SQUAD AVG RATING</Text></View>
          <View style={s.kpi}><Text style={s.kpiNum}>{d.leagueAvg}</Text><Text style={s.kpiCap}>LEAGUE AVG RATING</Text></View>
        </View>

        <View style={s.th}>
          <Text style={s.cPos}>Position</Text>
          <Text style={s.cNum}>Depth</Text>
          <Text style={s.cNum}>Squad</Text>
          <Text style={s.cNum}>League</Text>
          <Text style={s.cNum}>Gap</Text>
          <Text style={s.cStatus}>Status</Text>
        </View>
        {d.positions.map((p) => (
          <View key={p.position} style={s.tr}>
            <Text style={s.cPos}>{p.position}</Text>
            <Text style={s.cNum}>{p.depth}</Text>
            <Text style={s.cNum}>{p.clubAvg ?? "–"}</Text>
            <Text style={s.cNum}>{p.benchmark}</Text>
            <Text style={s.cNum}>{p.gap == null ? "–" : (p.gap >= 0 ? "+" : "") + p.gap}</Text>
            <Text style={[s.cStatus, { color: STATUS_COLOR[p.status] }]}>{STATUS_LABEL[p.status]}</Text>
          </View>
        ))}

        {weak.length > 0 && (
          <View style={s.targets}>
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 12, marginBottom: 6 }}>Priority targets</Text>
            {weak.map((p) => (
              <View key={p.position} style={{ marginBottom: 8 }}>
                <Text style={{ fontFamily: "Helvetica-Bold", color: STATUS_COLOR[p.status] }}>{p.position}</Text>
                {p.targets.length ? p.targets.map((t) => (
                  <Text key={t.name} style={s.tLine}>• {t.name} ({t.club}) — {t.rating == null ? "–" : Math.round(t.rating)}</Text>
                )) : <Text style={s.tLine}>No higher-rated targets available in-league.</Text>}
              </View>
            ))}
          </View>
        )}

        <Text style={s.footer}>Generated {d.generated} · Benchmarks are league median by position. VolleyRatings is independent; ratings are statistical estimates.</Text>
      </Page>
    </Document>
  );
}
