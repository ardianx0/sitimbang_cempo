"use client";
import { namaTujuan } from "@/lib/tujuan";
import Link from "next/link";
import { badgeStatusTransaksi, badgeSumber, StatusBadge } from "./StatusBadge";
import type { Kolom } from "./DataTable";
import { formatBerat, formatJamWIB, formatTanggalStr } from "@/lib/format";

export type TrxRow = {
  tujuanNama: string | null;
  id: string; noTiket: string; tanggal: string; ritaseKe: number; noPol: string | null; sopir: string | null; kelompokNama: string | null;
  kecamatanNama: string | null; kelurahanAsal: string | null; beratNettoKg: number; sumber: "TIMBANGAN" | "MANUAL" | "IMPOR";
  status: "TERSIMPAN" | "MENUNGGU_VALIDASI"; waktuPerangkat: string | null; operatorNama: string; auditId: string; terkoreksi: boolean;
};
export type TrxList = { items: TrxRow[]; total: number; page: number; perPage: number; ringkasan: { totalRitase: number; totalNettoKg: number; jumlahTerkoreksi: number } };

export const badgeAudit = (t: boolean) => (t ? <StatusBadge nada="warning">Terkoreksi</StatusBadge> : <StatusBadge nada="success">Terarsip</StatusBadge>);

export function kolomTransaksi(opsi: { tampilTanggal?: boolean; aksi?: boolean } = {}): Kolom<TrxRow>[] {
  const mono = "font-mono text-mono-md text-light-on-surface whitespace-nowrap";
  return [
    { key: "tiket", header: "No. Tiket", className: mono, render: (r) => <Link href={`/data-penimbangan/${r.id}`} className="text-light-primary hover:underline">{r.noTiket}</Link> },
    { key: "wkt", header: opsi.tampilTanggal ? "Tanggal / Jam" : "Waktu (WIB)", className: "font-body text-body-sm whitespace-nowrap", render: (r) => (opsi.tampilTanggal ? `${formatTanggalStr(r.tanggal)} · ${r.waktuPerangkat ? formatJamWIB(r.waktuPerangkat) : "—"}` : r.waktuPerangkat ? formatJamWIB(r.waktuPerangkat) : "—") },
    { key: "pol", header: "No. Polisi", className: mono, render: (r) => r.noPol ?? <span className="text-light-on-surface-variant">Tanpa plat</span> },
    { key: "klp", header: "Kelompok / Wilayah", render: (r) => <div className="flex flex-col"><span>{r.kelompokNama ?? "—"}</span><span className="text-light-on-surface-variant">{[r.kecamatanNama, r.kelurahanAsal].filter(Boolean).join(" · ") || "—"}</span></div> },
    { key: "net", header: "Netto", align: "right", className: `${mono} text-right`, render: (r) => formatBerat(r.beratNettoKg) },
    { key: "tujuan", header: "Tujuan", render: (r) => namaTujuan(r.tujuanNama) },
    { key: "src", header: "Sumber", render: (r) => badgeSumber(r.sumber) },
    { key: "st", header: "Status", render: (r) => badgeStatusTransaksi(r.status) },
    { key: "au", header: "Audit", render: (r) => badgeAudit(r.terkoreksi) },
    { key: "op", header: "Operator", className: "font-body text-body-sm text-light-on-surface-variant whitespace-nowrap", render: (r) => r.operatorNama },
  ];
}
