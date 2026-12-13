import { flagUrl } from "@/lib/ui/scales";

/** Country flag via flagcdn; renders nothing if the code is unknown. */
export function Flag({ country, className = "" }: { country?: string | null; className?: string }) {
  const url = flagUrl(country);
  if (!url) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return (
    <img
      src={url}
      alt={country ?? ""}
      width={20}
      height={14}
      loading="lazy"
      className={`inline-block rounded-[2px] ring-1 ring-line/60 ${className}`}
      style={{ width: 20, height: 14, objectFit: "cover" }}
    />
  );
}
