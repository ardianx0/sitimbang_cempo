import type { ReactNode } from "react";
import { EmptyState } from "./EmptyState";
import { Alert } from "./Alert";
import { Button } from "./Button";

export type Kolom<T> = { key: string; header: string; align?: "right"; className?: string; render: (row: T, i: number) => ReactNode };

export function DataTable<T>({
  kolom, baris, rowKey, loading, error, onRetry, kosong, py = "py-3",
}: {
  kolom: Kolom<T>[]; baris: T[] | undefined; rowKey: (r: T) => string; loading?: boolean; error?: string | null; onRetry?: () => void; kosong?: ReactNode; py?: string;
}) {
  return (
    <div className="overflow-x-auto">
      {error && (
        <div className="p-4">
          <Alert nada="error" aksi={onRetry && <Button variant="secondary" onClick={onRetry}>Coba lagi</Button>}>{error}</Alert>
        </div>
      )}
      <table className="w-full text-left border-collapse">
        <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
          <tr>
            {kolom.map((k) => (
              <th key={k.key} scope="col" className={`px-3 ${py} font-label text-label-sm text-light-on-surface-variant uppercase whitespace-nowrap ${k.align === "right" ? "text-right" : ""}`}>{k.header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {loading && !baris
            ? Array.from({ length: 5 }, (_, i) => (
                <tr key={i} aria-hidden="true">
                  {kolom.map((k) => (
                    <td key={k.key} className={`px-3 ${py}`}><div className="h-4 rounded bg-light-surface-container animate-pulse" /></td>
                  ))}
                </tr>
              ))
            : baris?.map((r, i) => (
                <tr key={rowKey(r)} className={`hover:bg-light-surface-container-low ${loading ? "opacity-60" : ""}`}>
                  {kolom.map((k) => (
                    <td key={k.key} className={`px-3 ${py} ${k.align === "right" ? "text-right" : ""} ${k.className ?? "font-body text-body-sm text-light-on-surface"}`}>{k.render(r, i)}</td>
                  ))}
                </tr>
              ))}
        </tbody>
      </table>
      {!loading && !error && baris && baris.length === 0 && (kosong ?? <EmptyState judul="Belum ada data" deskripsi="Tidak ada data yang cocok dengan filter saat ini." />)}
    </div>
  );
}
