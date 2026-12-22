"use client";
import { Analitik, Panel, PERIODE } from "@/components/Analitik";
import Link from "next/link";
import { useState } from "react";
import { useTimbangan } from "@/components/TimbanganProvider";
import { Alert } from "@/components/Alert";
import { buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader, LencanaHijau } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { urlUnduh } from "@/lib/api";
import { formatTanggalStr, formatWaktuWIB } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { DashboardData, Periode } from "@/server/services/dashboard";

const ikonAktivitas = { TIMBANG: ["scale", "bg-pale-green text-deep-forest"], MANUAL: ["edit_note", "bg-info-container text-on-info-container"], KOREKSI: ["history_edu", "bg-warning-container text-on-warning-container"] } as const;

export default function DashboardPage() {
  const tb = useTimbangan();
  const [periode, setPeriode] = useState<Periode>("hari");
  const { data: d, error, loading, reload } = useApi<DashboardData>(`/api/dashboard?periode=${periode}`);
  const k = d?.kartu;

  return (
    <>
      <PageHeader
        judul="Dashboard Operasional"
        deskripsi={d ? `Ringkasan penimbangan TPA Putri Cempo · ${formatTanggalStr(d.hari)}` : "Ringkasan penimbangan TPA Putri Cempo"}
        lencana={<LencanaHijau>Data Real-time</LencanaHijau>}
        aksi={
          <>
            <div role="group" aria-label="Periode" className="inline-flex rounded border border-light-outline-variant overflow-hidden bg-light-surface">
              {PERIODE.map((x) => (
                <button key={x.v} type="button" aria-pressed={periode === x.v} onClick={() => setPeriode(x.v)} className={`px-3.5 py-2 font-label text-label-md ${periode === x.v ? "bg-light-primary text-light-on-primary" : "text-light-on-surface hover:bg-light-surface-container-low"}`}>{x.l}</button>
              ))}
            </div>
            <a href={urlUnduh(`/api/dashboard/export?periode=${periode}`)} className={buttonClass("secondary")}>
              <Icon name="download" /><span className="font-label text-label-lg">Ekspor Laporan</span>
            </a>
          </>
        }
      />

      {error && <Alert nada="error" aksi={<button className={buttonClass("secondary")} onClick={reload}>Coba lagi</button>}>{error.message}</Alert>}

      <Analitik data={d} periode={periode} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel judul="Status Perangkat Timbangan" deskripsi="Koneksi RS232 di komputer ini">
          {k && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-label text-label-lg text-light-on-surface">{k.perangkat.nama}</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{k.perangkat.kode} · {k.perangkat.protokol}</p>
                </div>
                <StatusBadge nada={tb.status === "terhubung" ? "success" : tb.status === "galat" ? "error" : "warning"} titikStatus>
                  {tb.status === "terhubung" ? "Terhubung" : tb.status === "menghubungkan" ? "Menghubungkan…" : tb.status === "galat" ? "Galat" : tb.status === "tidak_didukung" ? "Browser tidak didukung" : "Belum terhubung"}
                </StatusBadge>
              </div>
              {tb.pengaturan.mode === "simulasi" && <Alert nada="info">Mode simulasi — bacaan berat berasal dari simulator, bukan perangkat fisik.</Alert>}
              {tb.status !== "terhubung" && <Link href="/pengaturan-akun#timbangan" className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline">Cek koneksi timbangan <Icon name="arrow_forward" className="text-[16px]" /></Link>}
            </div>
          )}
        </Panel>
        <Panel judul="Kendaraan Baru Terdaftar" deskripsi="Armada yang ditambahkan setelah data awal">
          {d && (d.kendaraanBaru.length === 0 ? <EmptyState icon="local_shipping" judul="Belum ada penambahan" deskripsi="Armada baru yang Anda tambahkan akan muncul di sini." /> : (
            <ul className="flex flex-col divide-y divide-light-outline-variant">
              {d.kendaraanBaru.map((b, i) => (
                <li key={i} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0"><p className="font-mono text-mono-md text-light-on-surface">{b.noPol ?? "Tanpa plat"}</p><p className="font-body text-body-sm text-light-on-surface-variant truncate">{b.namaRute ?? b.sopir ?? "—"}</p></div>
                  <StatusBadge nada="green" bentuk="rect">{b.kelompokNama}</StatusBadge>
                </li>
              ))}
            </ul>
          ))}
        </Panel>
        <Panel judul="Aktivitas Sistem Terbaru">
          {d && (d.aktivitas.length === 0 ? <EmptyState icon="history" judul="Belum ada aktivitas" deskripsi="Aktivitas penimbangan dan koreksi akan tampil di sini." /> : (
            <ul className="flex flex-col gap-3">
              {d.aktivitas.map((a, i) => {
                const [ikon, kelas] = ikonAktivitas[a.jenis];
                return (
                  <li key={i} className="flex items-start gap-3">
                    <span className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 ${kelas}`}><Icon name={ikon} className="text-[16px]" /></span>
                    <div className="min-w-0">
                      <p className="font-body text-body-sm text-light-on-surface">{a.jenis === "KOREKSI" ? "Koreksi netto" : a.jenis === "MANUAL" ? "Input manual" : "Penimbangan"} <span className="font-mono text-mono-md">{a.noTiket}</span></p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{a.oleh} · {formatWaktuWIB(a.waktu)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          ))}
        </Panel>
      </div>
      {loading && d && <span className="sr-only" role="status">Memperbarui…</span>}
    </>
  );
}
