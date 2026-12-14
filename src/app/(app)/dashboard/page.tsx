"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useTimbangan } from "@/components/TimbanganProvider";
import { Alert } from "@/components/Alert";
import { buttonClass } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Icon } from "@/components/Icon";
import { PageHeader, LencanaHijau } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { urlUnduh } from "@/lib/api";
import { formatAngka, formatPersen, formatTanggalStr, formatTon, formatWaktuWIB, namaBulan } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { DashboardData, Periode } from "@/server/services/dashboard";

const PERIODE: { v: Periode; l: string; judul: string }[] = [
  { v: "hari", l: "Hari Ini", judul: "Hari Ini" },
  { v: "7hari", l: "7 Hari", judul: "7 Hari Terakhir" },
  { v: "bulan", l: "Bulan Ini", judul: "Bulan Ini" },
];

function Panel({ judul, deskripsi, children, className = "" }: { judul: string; deskripsi?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4 ${className}`}>
      <header className="flex flex-col gap-0.5">
        <h2 className="font-title text-title-md text-light-on-surface">{judul}</h2>
        {deskripsi && <p className="font-body text-body-sm text-light-on-surface-variant">{deskripsi}</p>}
      </header>
      {children}
    </section>
  );
}

function BatangHorizontal({ data }: { data: { nama: string; kg: number }[] }) {
  const total = data.reduce((s, x) => s + x.kg, 0);
  if (!total) return <EmptyState icon="bar_chart" judul="Belum ada data" deskripsi="Belum ada penimbangan pada periode ini." />;
  return (
    <ul className="flex flex-col gap-3">
      {data.map((x) => (
        <li key={x.nama} className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-3">
            <span className="font-body text-body-sm text-light-on-surface truncate">{x.nama}</span>
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">{formatTon(x.kg)} · {formatPersen((x.kg / total) * 100)}</span>
          </div>
          <div className="h-2 rounded-full bg-light-surface-container overflow-hidden" role="img" aria-label={`${x.nama} ${formatPersen((x.kg / total) * 100)}`}>
            <div className="h-full rounded-full bg-brand-green" style={{ width: `${(x.kg / total) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function BatangVertikal({ data, labelFn, tinggi = 160, nilaiFn }: { data: { kg: number; k: string }[]; labelFn?: (k: string) => string; tinggi?: number; nilaiFn?: (n: number) => string }) {
  const maks = Math.max(1, ...data.map((d) => d.kg));
  return (
    <div className="flex items-end gap-2" style={{ height: tinggi }}>
      {data.map((d) => (
        <div key={d.k} className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-0">
          <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">{d.kg > 0 ? (nilaiFn ? nilaiFn(d.kg) : formatAngka(Math.round(d.kg / 100) / 10)) : ""}</span>
          <div className={`w-full rounded-t ${d.kg > 0 ? "bg-brand-green" : "bg-light-surface-container"}`} style={{ height: `${Math.max(d.kg > 0 ? 4 : 2, (d.kg / maks) * 100 * 0.75)}%` }} />
          <span className="font-label text-label-sm text-light-on-surface-variant truncate">{labelFn ? labelFn(d.k) : d.k}</span>
        </div>
      ))}
    </div>
  );
}

const ikonAktivitas = { TIMBANG: ["scale", "bg-pale-green text-deep-forest"], MANUAL: ["edit_note", "bg-info-container text-on-info-container"], KOREKSI: ["history_edu", "bg-warning-container text-on-warning-container"] } as const;

export default function DashboardPage() {
  const tb = useTimbangan();
  const [periode, setPeriode] = useState<Periode>("hari");
  const { data: d, error, loading, reload } = useApi<DashboardData>(`/api/dashboard?periode=${periode}`);
  const p = PERIODE.find((x) => x.v === periode)!;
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

      <section aria-label="Ringkasan" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {!k ? (
          Array.from({ length: 4 }, (_, i) => <div key={i} className="h-36 rounded-lg bg-light-surface-container animate-pulse" />)
        ) : (
          <>
            <StatCard judul={`Total Berat Netto ${p.judul}`} nilai={formatTon(k.nettoKg, 2)} ikon="scale" naik={k.nettoPerubahanPersen === null ? undefined : k.nettoPerubahanPersen >= 0}
              catatan={k.nettoPerubahanPersen === null ? "Belum ada pembanding periode sebelumnya" : `${k.nettoPerubahanPersen >= 0 ? "+" : ""}${formatPersen(k.nettoPerubahanPersen)} dibanding ${periode === "hari" ? "kemarin" : "periode sebelumnya"}`} />
            <StatCard judul={`Total Data Penimbangan`} nilai={`${formatAngka(k.ritase)} ritase`} ikon="receipt_long" catatan={`${formatAngka(k.kendaraanBertransaksi)} kendaraan · rata-rata ${k.rataRitasePerKendaraan.toFixed(1).replace(".", ",")} ritase/kendaraan`} />
            <StatCard judul="Total Armada Terdaftar" nilai={`${formatAngka(k.totalArmada)} unit`} ikon="local_shipping" catatan={`${k.totalKelompok} kelompok armada`} />
            <StatCard judul={`Total Sampah ${namaBulan(Number(d!.hari.slice(5, 7)))} ${d!.hari.slice(0, 4)}`} nilai={formatTon(k.bulanIniKg, 1)} ikon="calendar_month" ikonNada="success" naik={k.bulanPerubahanPersen === null ? undefined : k.bulanPerubahanPersen >= 0}
              catatan={k.bulanPerubahanPersen === null ? "Belum ada pembanding bulan lalu" : `${k.bulanPerubahanPersen >= 0 ? "+" : ""}${formatPersen(k.bulanPerubahanPersen)} dibanding periode sama bulan lalu`} />
          </>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel className="lg:col-span-7" judul="Tren Berat Netto 7 Hari Terakhir" deskripsi={d ? `Rata-rata ${formatTon(d.rata7Kg, 1)} per hari (ton)` : undefined}>
          {d ? <BatangVertikal data={d.tren7.map((x) => ({ kg: x.kg, k: x.tanggal }))} labelFn={(t) => formatTanggalStr(t).slice(0, -5)} /> : <div className="h-40 rounded bg-light-surface-container animate-pulse" />}
        </Panel>
        <Panel className="lg:col-span-5" judul="Volume Bulanan Tahun Berjalan" deskripsi="Total berat netto per bulan (ton)">
          {d ? <BatangVertikal data={d.volumeBulanan.map((x) => ({ kg: x.kg, k: String(x.bulan) }))} labelFn={(b) => namaBulan(Number(b)).slice(0, 3)} nilaiFn={(n) => formatAngka(Math.round(n / 1000))} /> : <div className="h-40 rounded bg-light-surface-container animate-pulse" />}
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Panel judul="Volume per Kelompok Armada" deskripsi={p.judul}>{d ? <BatangHorizontal data={d.perKelompok} /> : null}</Panel>
        <Panel judul="Volume per Kecamatan" deskripsi={p.judul}>{d ? <BatangHorizontal data={d.perKecamatan} /> : null}</Panel>
        <Panel judul="Aktivitas per Jam" deskripsi={d?.puncakJam != null ? `Puncak kedatangan: ${String(d.puncakJam).padStart(2, "0")}:00 – ${String(d.puncakJam + 2).padStart(2, "0")}:00 WIB` : "Jumlah ritase per 2 jam (WIB)"}>
          {d ? (d.perJam.some((x) => x.n > 0) ? <BatangVertikal data={d.perJam.map((x) => ({ kg: x.n, k: String(x.jam) }))} labelFn={(j) => j.padStart(2, "0")} nilaiFn={(n) => String(n)} tinggi={140} /> : <EmptyState icon="schedule" judul="Belum ada data" deskripsi="Belum ada penimbangan pada periode ini." />) : null}
        </Panel>
      </div>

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
