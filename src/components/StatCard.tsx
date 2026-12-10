import type { ReactNode } from "react";
import { Icon } from "./Icon";

/** Kartu KPI besar (Dashboard). */
export function StatCard({ judul, nilai, ikon, catatan, naik, ikonNada = "primary", children }: { judul: string; nilai?: ReactNode; ikon: string; catatan?: ReactNode; naik?: boolean | null; ikonNada?: "primary" | "warning" | "success"; children?: ReactNode }) {
  const ikonKelas = ikonNada === "warning" ? "bg-warning-container text-on-warning-container" : ikonNada === "success" ? "bg-success-container text-on-success-container" : "bg-light-primary-container text-light-on-primary-container";
  return (
    <article className="h-full bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col justify-between gap-3">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="font-label text-label-md text-light-on-surface-variant">{judul}</h2>
          {nilai !== undefined && <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">{nilai}</p>}
          {children}
        </div>
        <span className={`inline-flex items-center justify-center w-10 h-10 rounded-lg ${ikonKelas}`}>
          <Icon name={ikon} className="text-[20px]" />
        </span>
      </header>
      {catatan !== undefined && (
        <div className={`flex items-center gap-1.5 ${naik === true ? "text-success" : naik === false ? "text-error" : "text-light-on-surface-variant"}`}>
          {naik !== undefined && naik !== null && <Icon name={naik ? "trending_up" : "trending_down"} className="text-[16px]" />}
          <span className="font-body text-body-sm">{catatan}</span>
        </div>
      )}
    </article>
  );
}

/** Kartu ringkasan kecil (Data Kendaraan, Kelompok, Riwayat). */
export function MiniStat({ judul, nilai, ikon, nada = "primary", tebal }: { judul: string; nilai: ReactNode; ikon: string; nada?: "primary" | "warning" | "success"; tebal?: boolean }) {
  const ikonKelas = nada === "warning" ? "bg-warning-container text-on-warning-container" : nada === "success" ? "bg-success-container text-on-success-container" : "bg-light-primary-container text-light-on-primary-container";
  return (
    <article className="bg-light-surface border border-light-outline-variant rounded-lg p-4 flex items-center justify-between gap-3">
      <div>
        <span className="font-label text-label-sm text-light-on-surface-variant">{judul}</span>
        <p className={`font-headline text-headline-md tabular-nums ${tebal ? "text-deep-forest" : "text-light-on-surface"}`}>{nilai}</p>
      </div>
      <span className={`w-10 h-10 rounded-lg inline-flex items-center justify-center ${ikonKelas}`}>
        <Icon name={ikon} className="text-[20px]" />
      </span>
    </article>
  );
}
