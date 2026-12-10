import type { ReactNode } from "react";

export type Nada = "success" | "warning" | "error" | "info" | "neutral" | "green";
const kelas: Record<Nada, string> = {
  success: "bg-success-container text-on-success-container",
  warning: "bg-warning-container text-on-warning-container",
  error: "bg-error-container text-on-error-container",
  info: "bg-info-container text-on-info-container",
  neutral: "bg-light-surface-container text-light-on-surface",
  green: "bg-pale-green text-deep-forest",
};
const titik: Record<Nada, string> = { success: "bg-success", warning: "bg-warning", error: "bg-error", info: "bg-info", neutral: "bg-light-on-surface-variant", green: "bg-brand-green" };

export function StatusBadge({ nada = "neutral", children, titikStatus, bentuk = "pill" }: { nada?: Nada; children: ReactNode; titikStatus?: boolean; bentuk?: "pill" | "rect" }) {
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 ${bentuk === "pill" ? "rounded-full" : "rounded"} font-label text-label-sm ${kelas[nada]}`}
    >
      {titikStatus && <span className={`w-2 h-2 rounded-full ${titik[nada]}`} aria-hidden="true" />}
      {children}
    </span>
  );
}

export const badgeSumber = (s: "TIMBANGAN" | "MANUAL" | "IMPOR") =>
  s === "TIMBANGAN" ? <span className="px-2 py-0.5 rounded bg-pale-green text-deep-forest font-label text-label-sm">Timbangan</span>
  : s === "MANUAL" ? <span className="px-2 py-0.5 rounded bg-info-container text-on-info-container font-label text-label-sm">Manual</span>
  : <span className="px-2 py-0.5 rounded bg-light-surface-container text-light-on-surface font-label text-label-sm">Impor</span>;

export const badgeStatusTransaksi = (s: "TERSIMPAN" | "MENUNGGU_VALIDASI") =>
  s === "TERSIMPAN" ? <StatusBadge nada="success">Tersimpan</StatusBadge> : <StatusBadge nada="warning">Menunggu Validasi</StatusBadge>;
