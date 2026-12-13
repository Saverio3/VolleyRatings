import React from "react";
import { Document, Page, View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { PDF, ratingColor } from "./theme";

export type PlayerReportData = {
  name: string; position: string; club: string; league: string; country: string; season: string;
  rating: number | null; ratingLow: number | null; ratingHigh: number | null; percentile: number | null;
  stats: { label: string; value: string; pctl: number }[];
  brand: { teamName: string | null; logoUrl: string | null; mark: "full" | "credit" };
  generated: string;
};

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, color: PDF.ink, fontFamily: "Helvetica" },
  row: { flexDirection: "row" },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18, borderBottomWidth: 1, borderBottomColor: PDF.line, paddingBottom: 12 },
  logo: { width: 34, height: 34, objectFit: "contain" },
  wordmark: { fontSize: 14, fontFamily: "Helvetica-Bold", color: PDF.navy },
  volt: { color: PDF.volt },
  name: { fontSize: 24, fontFamily: "Helvetica-Bold", color: PDF.ink },
  sub: { fontSize: 11, color: PDF.muted, marginTop: 3 },
  ratingBox: { alignItems: "center", justifyContent: "center", width: 84, height: 84, borderRadius: 8, backgroundColor: PDF.surface },
  ratingNum: { fontSize: 34, fontFamily: "Helvetica-Bold" },
  ratingCap: { fontSize: 8, color: PDF.muted, marginTop: 2 },
  sectionTitle: { fontSize: 12, fontFamily: "Helvetica-Bold", marginTop: 22, marginBottom: 8 },
  statRow: { flexDirection: "row", alignItems: "center", marginBottom: 7 },
  statLabel: { width: 120, color: PDF.muted },
  barTrack: { flex: 1, height: 7, backgroundColor: PDF.surface, borderRadius: 4, marginHorizontal: 8 },
  statVal: { width: 54, textAlign: "right", fontFamily: "Helvetica-Bold" },
  footer: { position: "absolute", bottom: 28, left: 40, right: 40, borderTopWidth: 1, borderTopColor: PDF.line, paddingTop: 8, fontSize: 7.5, color: PDF.muted },
});

export function PlayerReport({ d }: { d: PlayerReportData }) {
  const color = ratingColor(d.rating);
  return (
    <Document title={`${d.name} — VolleyRatings report`} author="VolleyRatings">
      <Page size="A4" style={s.page}>
        <View style={s.brandRow}>
          <View style={s.row}>
            {d.brand.logoUrl ? <Image src={d.brand.logoUrl} style={s.logo} /> : null}
            {d.brand.teamName ? <Text style={[s.wordmark, { marginLeft: d.brand.logoUrl ? 8 : 0 }]}>{d.brand.teamName}</Text> : null}
          </View>
          <Text style={s.wordmark}>Volley<Text style={s.volt}>Ratings</Text></Text>
        </View>

        <View style={s.between}>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{d.name}</Text>
            <Text style={s.sub}>{d.position} · {d.club} · {d.league} · {d.season}</Text>
            {d.percentile != null ? <Text style={[s.sub, { color }]}>Top {100 - d.percentile}% at position</Text> : null}
          </View>
          <View style={s.ratingBox}>
            <Text style={[s.ratingNum, { color }]}>{d.rating == null ? "–" : Math.round(d.rating)}</Text>
            <Text style={s.ratingCap}>VR RATING</Text>
            {d.ratingLow != null && d.ratingHigh != null ? <Text style={s.ratingCap}>{Math.round(d.ratingLow)}–{Math.round(d.ratingHigh)}</Text> : null}
          </View>
        </View>

        <Text style={s.sectionTitle}>Season profile (percentile within position)</Text>
        {d.stats.map((st) => (
          <View key={st.label} style={s.statRow}>
            <Text style={s.statLabel}>{st.label}</Text>
            <View style={s.barTrack}><View style={{ width: `${Math.max(2, st.pctl)}%`, height: 7, borderRadius: 4, backgroundColor: st.pctl >= 70 ? PDF.volt : st.pctl >= 45 ? PDF.azure : PDF.amber }} /></View>
            <Text style={s.statVal}>{st.value}</Text>
          </View>
        ))}

        <Text style={s.sectionTitle}>Method</Text>
        <Text style={{ color: PDF.muted, lineHeight: 1.5 }}>
          The VolleyRatings score is an opponent-adjusted hitting model with empirical-Bayes small-sample shrinkage, scaled 0–100 within position. It rewards efficiency against strong opposition and discounts output against weak defences. Ratings are statistical estimates shown with a confidence range.
        </Text>

        <Text style={s.footer}>
          Generated {d.generated} · VolleyRatings is independent and not affiliated with any league or federation. Ratings are estimates, not verdicts.
          {d.brand.mark === "credit" ? " · Powered by VolleyRatings" : ""}
        </Text>
      </Page>
    </Document>
  );
}
