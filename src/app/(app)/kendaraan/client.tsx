"use client";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/Alert";
import { Button, buttonClass } from "@/components/Button";
import { DataTable, type Kolom } from "@/components/DataTable";
import { FormArmada } from "@/components/FormArmada";
import { FilterBar, SearchInput, SelectFilter } from "@/components/FilterBar";
import { Icon } from "@/components/Icon";
import { ConfirmDialog } from "@/components/Modal";
import { PageHeader } from "@/components/PageHeader";
import { Pagination } from "@/components/Pagination";
import { MiniStat } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { ApiError, apiFetch, qs, urlUnduh } from "@/lib/api";
import { formatAngka, formatBerat } from "@/lib/format";
import { useApi, useDebounced, type Master } from "@/lib/use-api";
import type { ArmadaDetail } from "@/server/services/armada";

type Daftar = { items: ArmadaDetail[]; total: number; ringkasan: { total: number; aktif: number; perawatan: number; perluVerifikasi: number } };

export default function KendaraanClient() {
  const sp = useSearchParams();
  const [q, setQ] = useState("");
  const [kelompokId, setKelompokId] = useState(sp.get("kelompok") ?? "");
  const [kecamatanId, setKecamatanId] = useState("");
  const [status, setStatus] = useState("");
  const [verifikasi, setVerifikasi] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const dq = useDebounced(q);
  const f = { q: dq, kelompokId, kecamatanId, status, verifikasi: verifikasi ? "1" : "" };
  const { data, loading, error, reload } = useApi<Daftar>(`/api/armada${qs({ ...f, page, perPage })}`);
  const master = useApi<Master>("/api/master");
  const [edit, setEdit] = useState<ArmadaDetail | "baru" | null>(null);
  const [hapus, setHapus] = useState<ArmadaDetail | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [prosesHapus, setProsesHapus] = useState(false);
  const set = (fn: (v: string) => void) => (v: string) => { fn(v); setPage(1); };
  const r = data?.ringkasan;

  const kolom: Kolom<ArmadaDetail>[] = [
    { key: "pol", header: "No. Polisi", className: "font-mono text-mono-md whitespace-nowrap", render: (a) => <div className="flex items-center gap-1.5">{a.noPol ?? <span className="text-light-on-surface-variant">Tanpa plat</span>}{a.perluVerifikasi && <span title={a.catatanVerifikasi?.join("; ")} aria-label="Perlu verifikasi"><Icon name="warning" className="text-[16px] text-warning" /></span>}</div> },
    { key: "jns", header: "Jenis", render: (a) => a.jenisNama ?? "—" },
    { key: "klp", header: "Kelompok / Wilayah", render: (a) => <div className="flex flex-col"><span>{a.kelompokNama}</span><span className="text-light-on-surface-variant">{[a.kecamatanNama, a.kelurahanAsal ?? a.namaRute].filter(Boolean).join(" · ") || "—"}</span></div> },
    { key: "sop", header: "Sopir", render: (a) => a.sopir ?? "—" },
    { key: "bk", header: "Berat Kosong", align: "right", className: "font-mono text-mono-md text-right whitespace-nowrap", render: (a) => (a.beratKosongKg ? formatBerat(a.beratKosongKg) : "—") },
    { key: "st", header: "Status", render: (a) => (a.status === "AKTIF" ? <StatusBadge nada="success" titikStatus>Aktif</StatusBadge> : <StatusBadge nada="warning" titikStatus>Perawatan</StatusBadge>) },
    { key: "aksi", header: "Aksi", align: "right", render: (a) => (
      <div className="flex justify-end gap-1 no-print">
        <button type="button" aria-label={`Ubah ${a.noPol ?? "armada"}`} onClick={() => setEdit(a)} className="p-1.5 rounded hover:bg-light-surface-container text-light-on-surface-variant"><Icon name="edit" /></button>
        <button type="button" aria-label={`Hapus ${a.noPol ?? "armada"}`} onClick={() => setHapus(a)} className="p-1.5 rounded hover:bg-error-container text-error"><Icon name="delete" /></button>
      </div>
    ) },
  ];

  async function konfirmasiHapus() {
    if (!hapus) return;
    setProsesHapus(true);
    try {
      const h = await apiFetch<{ mode: string }>(`/api/armada/${hapus.id}`, { method: "DELETE" });
      setPesan(h.mode === "DINONAKTIFKAN" ? "Armada sudah memiliki riwayat transaksi sehingga dinonaktifkan (status Perawatan), bukan dihapus." : "Armada dihapus.");
      setHapus(null); await reload();
    } catch (e) { setPesan(e instanceof ApiError ? e.message : "Gagal menghapus."); setHapus(null); }
    finally { setProsesHapus(false); }
  }

  return (
    <>
      <PageHeader judul="Data Kendaraan" deskripsi="Master data armada pengangkut sampah ke TPA Putri Cempo."
        aksi={<>
          <a className={buttonClass("secondary")} href={urlUnduh(`/api/armada/export${qs(f)}`)}><Icon name="table_view" /><span className="font-label text-label-lg">Export Excel</span></a>
          <Button icon="add" onClick={() => setEdit("baru")}>Tambah Kendaraan</Button>
        </>} />
      <section aria-label="Ringkasan" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStat judul="Total Kendaraan Terdaftar" nilai={r ? formatAngka(r.total) : "—"} ikon="local_shipping" />
        <MiniStat judul="Armada Aktif" nilai={r ? formatAngka(r.aktif) : "—"} ikon="check_circle" nada="success" />
        <MiniStat judul="Dalam Perawatan" nilai={r ? formatAngka(r.perawatan) : "—"} ikon="build" nada="warning" />
        <MiniStat judul="Perlu Verifikasi Data" nilai={r ? formatAngka(r.perluVerifikasi) : "—"} ikon="rule" nada="warning" />
      </section>
      <FilterBar label="Filter kendaraan">
        <SearchInput value={q} onChange={set(setQ)} placeholder="Cari No. Polisi, sopir, atau rute" />
        <SelectFilter aria-label="Kelompok armada" semua="Semua Kelompok" value={kelompokId} onChange={(e) => set(setKelompokId)(e.target.value)} opsi={(master.data?.kelompok ?? []).map((k) => ({ value: k.id, label: k.nama }))} />
        <SelectFilter aria-label="Kecamatan" semua="Semua Kecamatan" value={kecamatanId} onChange={(e) => set(setKecamatanId)(e.target.value)} opsi={(master.data?.kecamatan ?? []).map((k) => ({ value: k.id, label: k.nama }))} />
        <SelectFilter aria-label="Status" semua="Semua Status" value={status} onChange={(e) => set(setStatus)(e.target.value)} opsi={[{ value: "AKTIF", label: "Aktif" }, { value: "PERAWATAN", label: "Perawatan" }]} />
        <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={verifikasi} onChange={(e) => { setVerifikasi(e.target.checked); setPage(1); }} className="w-4 h-4 accent-light-secondary" /><span className="font-body text-body-sm">Perlu verifikasi saja</span></label>
      </FilterBar>
      {pesan && <Alert nada="info" aksi={<button className="underline font-label text-label-sm" onClick={() => setPesan(null)}>Tutup</button>}>{pesan}</Alert>}
      <section className="bg-light-surface border border-light-outline-variant rounded-lg overflow-hidden">
        <DataTable kolom={kolom} baris={data?.items} rowKey={(a) => a.id} loading={loading} error={error?.message} onRetry={reload} />
        <Pagination page={page} perPage={perPage} total={data?.total ?? 0} onPage={setPage} onPerPage={(n) => { setPerPage(n); setPage(1); }} label="kendaraan" />
      </section>
      {edit && <FormArmada key={edit === "baru" ? "baru" : edit.id} awal={edit === "baru" ? null : edit} master={master.data} onTutup={() => setEdit(null)} onSimpan={() => { setEdit(null); void reload(); }} />}
      <ConfirmDialog buka={!!hapus} onTutup={() => setHapus(null)} onKonfirmasi={konfirmasiHapus} loading={prosesHapus} bahaya judul="Hapus kendaraan?" labelKonfirmasi="Hapus"
        pesan={<p>Armada <b className="font-mono">{hapus?.noPol ?? "tanpa plat"}</b> akan dihapus. Jika sudah punya riwayat penimbangan, armada hanya dinonaktifkan agar riwayat tetap utuh.</p>} />
    </>
  );
}
