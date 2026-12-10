"use client";
import { useState } from "react";
import { Button, buttonClass } from "@/components/Button";
import { DataTable } from "@/components/DataTable";
import { DateFilter, FilterBar, SearchInput, SelectFilter } from "@/components/FilterBar";
import { Icon } from "@/components/Icon";
import { KopCetak, PageHeader } from "@/components/PageHeader";
import { Pagination } from "@/components/Pagination";
import { MiniStat } from "@/components/StatCard";
import { kolomTransaksi, type TrxList } from "@/components/TransaksiTable";
import { qs, urlUnduh } from "@/lib/api";
import { formatAngka, formatTon } from "@/lib/format";
import { useApi, useDebounced, type Master } from "@/lib/use-api";

export default function RiwayatPage() {
  const [q, setQ] = useState("");
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [kecamatan, setKecamatan] = useState("");
  const [kelompokId, setKelompokId] = useState("");
  const [sumber, setSumber] = useState("");
  const [catatan, setCatatan] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const dq = useDebounced(q);
  const f = { q: dq, dari, sampai, kecamatan, kelompokId, sumber, catatan };
  const { data, loading, error, reload } = useApi<TrxList>(`/api/transaksi${qs({ ...f, page, perPage })}`);
  const master = useApi<Master>("/api/master");
  const set = (fn: (v: string) => void) => (v: string) => { fn(v); setPage(1); };
  const rentangSalah = !!dari && !!sampai && dari > sampai;

  return (
    <>
      <PageHeader
        judul="Riwayat Penimbangan"
        deskripsi="Arsip seluruh transaksi penimbangan lintas tanggal."
        aksi={
          <>
            <Button variant="secondary" icon="print" onClick={() => window.print()}>Export PDF</Button>
            <a className={buttonClass("secondary")} href={urlUnduh(`/api/transaksi/export${qs(f)}`)}><Icon name="table_view" /><span className="font-label text-label-lg">Export Excel</span></a>
          </>
        }
      />
      <KopCetak judul="Riwayat Penimbangan" keterangan={dari || sampai ? `Periode ${dari || "…"} s.d. ${sampai || "…"}` : "Semua tanggal"} />
      <FilterBar label="Filter riwayat">
        <SearchInput value={q} onChange={set(setQ)} placeholder="Cari No. Tiket, No. Polisi, atau Operator" />
        <DateFilter aria-label="Dari tanggal" value={dari} max={sampai || undefined} onChange={(e) => set(setDari)(e.target.value)} />
        <DateFilter aria-label="Sampai tanggal" value={sampai} min={dari || undefined} onChange={(e) => set(setSampai)(e.target.value)} />
        <SelectFilter aria-label="Kecamatan" semua="Semua Kecamatan" value={kecamatan} onChange={(e) => set(setKecamatan)(e.target.value)} opsi={(master.data?.kecamatan ?? []).map((k) => ({ value: k.nama, label: k.nama }))} />
        <SelectFilter aria-label="Kelompok armada" semua="Semua Kelompok" value={kelompokId} onChange={(e) => set(setKelompokId)(e.target.value)} opsi={(master.data?.kelompok ?? []).map((k) => ({ value: k.id, label: k.nama }))} />
        <div className="grid grid-cols-2 gap-3 lg:col-span-6 sm:col-span-2">
          <SelectFilter aria-label="Sumber" semua="Semua Sumber" value={sumber} onChange={(e) => set(setSumber)(e.target.value)} opsi={[{ value: "TIMBANGAN", label: "Timbangan" }, { value: "MANUAL", label: "Manual" }, { value: "IMPOR", label: "Impor" }]} />
          <SelectFilter aria-label="Catatan audit" semua="Semua Catatan" value={catatan} onChange={(e) => set(setCatatan)(e.target.value)} opsi={[{ value: "ASLI", label: "Data asli" }, { value: "KOREKSI", label: "Ada koreksi" }]} />
        </div>
      </FilterBar>
      {rentangSalah && <p role="alert" className="font-body text-body-sm text-error">Tanggal awal tidak boleh melebihi tanggal akhir.</p>}
      <section aria-label="Ringkasan" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MiniStat judul="Total Ritase" nilai={data ? formatAngka(data.ringkasan.totalRitase) : "—"} ikon="receipt_long" />
        <MiniStat judul="Total Berat Netto" nilai={data ? formatTon(data.ringkasan.totalNettoKg, 2) : "—"} ikon="scale" tebal />
        <MiniStat judul="Transaksi Terkoreksi" nilai={data ? formatAngka(data.ringkasan.jumlahTerkoreksi) : "—"} ikon="history_edu" nada="warning" />
      </section>
      <section className="bg-light-surface border border-light-outline-variant rounded-lg overflow-hidden">
        <DataTable kolom={kolomTransaksi({ tampilTanggal: true })} baris={rentangSalah ? [] : data?.items} rowKey={(r) => r.id} loading={loading} error={error?.message} onRetry={reload} />
        <Pagination page={page} perPage={perPage} total={rentangSalah ? 0 : (data?.total ?? 0)} onPage={setPage} onPerPage={(n) => { setPerPage(n); setPage(1); }} label="transaksi" />
      </section>
    </>
  );
}
