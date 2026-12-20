"use client";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Legend } from "recharts";

/** Squad position strength vs league median — the shape of a roster at a glance. */
export function SquadRadar({ data }: { data: { position: string; squad: number; median: number }[] }) {
  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="rgb(var(--line))" />
          <PolarAngleAxis dataKey="position" tick={{ fill: "rgb(var(--muted))", fontSize: 12, fontWeight: 700 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar name="League median" dataKey="median" stroke="rgb(var(--muted))" fill="rgb(var(--muted))" fillOpacity={0.1} strokeWidth={1.5} />
          <Radar name="Squad" dataKey="squad" stroke="rgb(var(--volt))" fill="rgb(var(--volt))" fillOpacity={0.3} strokeWidth={2} />
          <Legend wrapperStyle={{ fontSize: 13 }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
