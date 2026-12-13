"use client";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, PolarRadiusAxis } from "recharts";

export type RadarDatum = { metric: string; value: number };

/** Percentile-within-position profile. Values are 0–100 (cohort percentile), computed server-side. */
export function ProfileRadar({ data }: { data: RadarDatum[] }) {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="rgb(var(--line))" />
          <PolarAngleAxis
            dataKey="metric"
            tick={{ fill: "rgb(var(--muted))", fontSize: 12, fontWeight: 600 }}
          />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            dataKey="value"
            stroke="rgb(var(--volt))"
            fill="rgb(var(--volt))"
            fillOpacity={0.28}
            strokeWidth={2}
            dot
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
