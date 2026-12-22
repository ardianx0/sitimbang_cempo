import { formatAngka } from "@/lib/format";

export function BatangVertikal({ data, labelFn, tinggi = 160, nilaiFn }: { data: { kg: number; k: string }[]; labelFn?: (k: string) => string; tinggi?: number; nilaiFn?: (n: number) => string }) {
  const maks = Math.max(1, ...data.map((d) => d.kg));
  return (
    <div className="flex items-end gap-2" style={{ height: tinggi, minWidth: data.length * (data.length > 12 ? 30 : 48) }}>
      {data.map((d) => (
        <div key={d.k} className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-0">
          <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">{d.kg > 0 ? (nilaiFn ? nilaiFn(d.kg) : formatAngka(Math.round(d.kg / 100) / 10)) : ""}</span>
          <div className={`w-full rounded-t ${d.kg > 0 ? "bg-brand-green" : "bg-light-surface-container"}`} style={{ height: `${Math.max(d.kg > 0 ? 4 : 2, (d.kg / maks) * 100 * 0.75)}%` }} />
          <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">{labelFn ? labelFn(d.k) : d.k}</span>
        </div>
      ))}
    </div>
  );
}
