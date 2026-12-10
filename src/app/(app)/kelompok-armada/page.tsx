"use client";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { Field, Input, Select, Textarea } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { PageHeader } from "@/components/PageHeader";
import { MiniStat } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { ApiError, apiFetch } from "@/lib/api";
import { formatAngka, formatTon } from "@/lib/format";
import { useApi } from "@/lib/use-api";

type K = { id: number; kode: string; nama: string; keterangan: string | null; tipe: "KELURAHAN" | "INSTANSI" | "UMUM"; aktif: boolean; jumlahArmada: number; tonaseBulanIniKg: number };
type Data = { items: K[]; ringkasan: { totalKelompok: number; totalUnit: number; totalTonaseKg: number } };
const TIPE = { KELURAHAN: "Kelurahan", INSTANSI: "Instansi", UMUM: "Umum" } as const;

export default function KelompokPage() {
  const { data, loading, error, reload } = useApi<Data>("/api/kelompok");
  const [edit, setEdit] = useState<K | "baru" | null>(null);
  const r = data?.ringkasan;
  return (
    <>
      <PageHeader judul="Kelompok Armada" deskripsi="Pengelompokan armada berdasarkan kelurahan, instansi, dan umum." aksi={<Button icon="add" onClick={() => setEdit("baru")}>Tambah Kelompok</Button>} />
      <section aria-label="Ringkasan" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MiniStat judul="Total Kelompok" nilai={r ? formatAngka(r.totalKelompok) : "—"} ikon="groups" />
        <MiniStat judul="Total Unit Tergabung" nilai={r ? formatAngka(r.totalUnit) : "—"} ikon="local_shipping" />
        <MiniStat judul="Tonase Bulan Ini" nilai={r ? formatTon(r.totalTonaseKg, 1) : "—"} ikon="scale" nada="success" tebal />
      </section>
      {error && <Alert nada="error" aksi={<Button variant="secondary" onClick={reload}>Coba lagi</Button>}>{error.message}</Alert>}
      {loading && !data && <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-44 rounded-lg bg-light-surface-container animate-pulse" />)}</div>}
      {data && data.items.length === 0 && <EmptyState icon="groups" judul="Belum ada kelompok" deskripsi="Tambahkan kelompok armada pertama." />}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {data?.items.map((k) => (
          <article key={k.id} className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="font-mono text-mono-md text-light-on-surface-variant">{k.kode}</span>
                <h2 className="font-title text-title-md text-light-on-surface">{k.nama}</h2>
                {k.keterangan && <p className="font-body text-body-sm text-light-on-surface-variant">{k.keterangan}</p>}
              </div>
              <div className="flex flex-col items-end gap-1.5"><StatusBadge nada="green" bentuk="rect">{TIPE[k.tipe]}</StatusBadge>{!k.aktif && <StatusBadge nada="neutral">Nonaktif</StatusBadge>}</div>
            </header>
            <dl className="grid grid-cols-2 gap-3">
              <div><dt className="font-label text-label-sm text-light-on-surface-variant">Jumlah Armada</dt><dd className="font-headline text-headline-md tabular-nums">{formatAngka(k.jumlahArmada)}</dd></div>
              <div><dt className="font-label text-label-sm text-light-on-surface-variant">Tonase Bulan Ini</dt><dd className="font-headline text-headline-md text-deep-forest tabular-nums">{formatTon(k.tonaseBulanIniKg, 1)}</dd></div>
            </dl>
            <footer className="flex items-center justify-between gap-2 pt-3 border-t border-light-outline-variant">
              <Link href={`/kendaraan?kelompok=${k.id}`} className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline">Lihat Armada <Icon name="arrow_forward" className="text-[16px]" /></Link>
              <button type="button" onClick={() => setEdit(k)} aria-label={`Ubah ${k.nama}`} className="p-1.5 rounded hover:bg-light-surface-container text-light-on-surface-variant"><Icon name="edit" /></button>
            </footer>
          </article>
        ))}
      </section>
      {edit && <FormKelompok key={edit === "baru" ? "baru" : edit.id} awal={edit === "baru" ? null : edit} onTutup={() => setEdit(null)} onSimpan={() => { setEdit(null); void reload(); }} />}
    </>
  );
}

function FormKelompok({ awal, onTutup, onSimpan }: { awal: K | null; onTutup: () => void; onSimpan: () => void }) {
  const [v, setV] = useState({ nama: awal?.nama ?? "", keterangan: awal?.keterangan ?? "", tipe: awal?.tipe ?? "INSTANSI", aktif: awal?.aktif ?? true });
  const [galat, setGalat] = useState<string | null>(null);
  const [fg, setFg] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  async function simpan() {
    setLoading(true); setGalat(null); setFg({});
    try { await apiFetch(awal ? `/api/kelompok/${awal.id}` : "/api/kelompok", { method: awal ? "PATCH" : "POST", json: v }); onSimpan(); }
    catch (e) { if (e instanceof ApiError) { setGalat(e.message); setFg(e.details?.fields ?? {}); } else setGalat("Gagal menyimpan."); setLoading(false); }
  }
  return (
    <Modal buka onTutup={onTutup} judul={awal ? "Ubah Kelompok Armada" : "Tambah Kelompok Armada"}>
      <div className="flex flex-col gap-4">
        <Field label="Nama Kelompok" wajib htmlFor="kn" galat={fg.nama}><Input id="kn" value={v.nama} onChange={(e) => setV({ ...v, nama: e.target.value })} /></Field>
        <Field label="Tipe" htmlFor="kt"><Select id="kt" value={v.tipe} onChange={(e) => setV({ ...v, tipe: e.target.value as K["tipe"] })}><option value="KELURAHAN">Kelurahan</option><option value="INSTANSI">Instansi</option><option value="UMUM">Umum</option></Select></Field>
        <Field label="Keterangan" htmlFor="kk"><Textarea id="kk" rows={2} value={v.keterangan} onChange={(e) => setV({ ...v, keterangan: e.target.value })} /></Field>
        <label className="flex items-center gap-2"><input type="checkbox" checked={v.aktif} onChange={(e) => setV({ ...v, aktif: e.target.checked })} className="w-4 h-4 accent-light-secondary" /><span className="font-body text-body-sm">Kelompok aktif</span></label>
        {galat && <Alert nada="error">{galat}</Alert>}
        <div className="flex justify-end gap-2.5"><Button variant="secondary" onClick={onTutup}>Batal</Button><Button icon="save" loading={loading} onClick={simpan}>Simpan</Button></div>
      </div>
    </Modal>
  );
}
