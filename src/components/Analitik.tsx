import { GrafikTujuan } from "./GrafikTujuan";
import type { ReactNode } from "react";
import { BatangVertikal } from "./BatangVertikal";
import { EmptyState } from "./EmptyState";
import { StatCard } from "./StatCard";
import { formatAngka, formatPersen, formatTanggalStr, formatTon, namaBulan } from "@/lib/format";
import type { getAnalitik, getRingkasan, getGrafik, getDistribusi, Periode } from "@/server/services/dashboard";

export const PERIODE: { v: Periode; l: string; judul: string }[] = [
  { v: "hari", l: "Hari Ini", judul: "Hari Ini" },
  { v: "7hari", l: "7 Hari", judul: "7 Hari Terakhir" },
  { v: "bulan", l: "Bulan Ini", judul: "Bulan Ini" },
];

export function Panel({ judul, deskripsi, children, className = "" }: { judul: string; deskripsi?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`bg-light-surface border border-light-outline-variant rounded-lg min-w-0 overflow-x-auto p-5 flex flex-col gap-4 ${className}`}>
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

type Data = Awaited<ReturnType<typeof getAnalitik>>;

export function Analitik({ data: d, periode }: { data?: Data | null; periode: Periode }) {
  return <><Ringkasan data={d} periode={periode} /><Grafik data={d} periode={periode} /></>;
}

export function Ringkasan({ data: d, periode }: { data?: Awaited<ReturnType<typeof getRingkasan>> | null; periode: Periode }) {
  const k = d?.kartu;
  const p = PERIODE.find((x) => x.v === periode)!;
  return (
    <>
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
      <Panel judul="Tujuan sampah" deskripsi={`Berat netto dan ritase · ${p.judul}`}>
        {d ? <GrafikTujuan data={d.perTujuan} /> : (
          <div aria-hidden="true" className="h-48 sm:h-28 rounded bg-light-surface-container animate-pulse" />
        )}
      </Panel>
    </>
  );
}

type DataGrafik = Awaited<ReturnType<typeof getGrafik>> & Awaited<ReturnType<typeof getDistribusi>>;

export function Grafik({ data: d, periode }: { data?: DataGrafik | null; periode: Periode }) {
  const p = PERIODE.find((x) => x.v === periode)!;
  return (
    <>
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
    </>
  );
}
