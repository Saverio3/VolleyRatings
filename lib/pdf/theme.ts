// Shared palette/metrics for generated PDF reports (print-friendly light theme).
export const PDF = {
  navy: "#141B30",
  ink: "#101628",
  volt: "#0DB35C",
  azure: "#1D68F0",
  muted: "#5C6680",
  line: "#DFE5F0",
  surface: "#F4F7FC",
  amber: "#BF7E00",
  danger: "#DD2C4A",
};

export function ratingColor(r: number | null) {
  if (r == null) return PDF.muted;
  if (r >= 85) return PDF.volt;
  if (r >= 70) return PDF.azure;
  if (r >= 55) return PDF.amber;
  return PDF.muted;
}
