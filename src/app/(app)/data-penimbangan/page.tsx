"use client";
import { PilihTujuan } from "@/components/PilihTujuan";
import type { Tujuan } from "@/lib/tujuan";

import { useState, type FormEvent } from "react";
import { Alert } from "@/components/Alert";
import { Button, buttonClass } from "@/components/Button";
import { DataTable } from "@/components/DataTable";
import { Field, Input, Select, Textarea } from "@/components/Field";
import { DateFilter, FilterBar, SearchInput, SelectFilter } from "@/components/FilterBar";
import { Icon } from "@/components/Icon";
import { ConfirmDialog, Modal } from "@/components/Modal";
import { PageHeader, KopCetak } from "@/components/PageHeader";
import { Pagination } from "@/components/Pagination";
import { MiniStat } from "@/components/StatCard";
import { kolomTransaksi, type TrxList } from "@/components/TransaksiTable";
import { ApiError, apiFetch, qs, urlUnduh } from "@/lib/api";
import { formatAngka, formatBerat, formatTanggalStr, formatTon, hariIniWIB } from "@/lib/format";
import { useApi, useDebounced, type Master } from "@/lib/use-api";
import { useTimbangan } from "@/components/TimbanganProvider";
import type { ArmadaDetail } from "@/server/services/armada";

export default function DataPenimbanganPage() {
  const [q, setQ] = useState("");
  const [tanggal, setTanggal] = useState(hariIniWIB());
  const [kecamatan, setKecamatan] = useState("");
  const [kelompokId, setKelompokId] = useState("");
  const [status, setStatus] = useState("");
  const [sumber, setSumber] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const dq = useDebounced(q);
  const f = { q: dq, tanggal, kecamatan, kelompokId, status, sumber };
  const url = `/api/transaksi${qs({ ...f, page, perPage })}`;
  const { data, loading, error, reload } = useApi<TrxList>(url);
  const master = useApi<Master>("/api/master");
  const [modal, setModal] = useState(false);
  const ubah = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  return (
    <>
      <PageHeader
        judul="Data Penimbangan"
        deskripsi="Daftar transaksi penimbangan sampah harian."
        aksi={
          <>
            <Button variant="secondary" icon="print" onClick={() => window.print()}>Export PDF</Button>
            <a className={buttonClass("secondary")} href={urlUnduh(`/api/transaksi/export${qs(f)}`)}><Icon name="table_view" /><span className="font-label text-label-lg">Export Excel</span></a>
            <a className={buttonClass("secondary")} href={urlUnduh(`/api/laporan/form-harian${qs({ tanggal })}`)}><Icon name="description" /><span className="font-label text-label-lg">Form Harian</span></a>
            <Button icon="add" onClick={() => setModal(true)}>Tambah Transaksi Manual</Button>
          </>
        }
      />
      <KopCetak judul="Data Penimbangan" keterangan={`Tanggal ${formatTanggalStr(tanggal)}`} />

      <FilterBar label="Filter penimbangan">
        <SearchInput value={q} onChange={ubah(setQ)} placeholder="Cari No. Tiket, No. Polisi, atau Operator" />
        <DateFilter aria-label="Tanggal" value={tanggal} onChange={(e) => ubah(setTanggal)(e.target.value)} />
        <SelectFilter aria-label="Kecamatan" semua="Semua Kecamatan" value={kecamatan} onChange={(e) => ubah(setKecamatan)(e.target.value)} opsi={(master.data?.kecamatan ?? []).map((k) => ({ value: k.nama, label: k.nama }))} />
        <SelectFilter aria-label="Kelompok armada" semua="Semua Kelompok" value={kelompokId} onChange={(e) => ubah(setKelompokId)(e.target.value)} opsi={(master.data?.kelompok ?? []).map((k) => ({ value: k.id, label: k.nama }))} />
        <div className="grid grid-cols-2 gap-3">
          <SelectFilter aria-label="Status" semua="Semua Status" value={status} onChange={(e) => ubah(setStatus)(e.target.value)} opsi={[{ value: "TERSIMPAN", label: "Tersimpan" }, { value: "MENUNGGU_VALIDASI", label: "Menunggu Validasi" }]} />
          <SelectFilter aria-label="Sumber" semua="Semua Sumber" value={sumber} onChange={(e) => ubah(setSumber)(e.target.value)} opsi={[{ value: "TIMBANGAN", label: "Timbangan" }, { value: "MANUAL", label: "Manual" }]} />
        </div>
      </FilterBar>

      <section aria-label="Ringkasan" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MiniStat judul="Total Ritase" nilai={data ? formatAngka(data.ringkasan.totalRitase) : "—"} ikon="receipt_long" />
        <MiniStat judul="Total Berat Netto" nilai={data ? formatTon(data.ringkasan.totalNettoKg, 2) : "—"} ikon="scale" tebal />
        <MiniStat judul="Transaksi Terkoreksi" nilai={data ? formatAngka(data.ringkasan.jumlahTerkoreksi) : "—"} ikon="history_edu" nada="warning" />
      </section>

      <section className="bg-light-surface border border-light-outline-variant rounded-lg overflow-hidden">
        <DataTable kolom={kolomTransaksi()} baris={data?.items} rowKey={(r) => r.id} loading={loading} error={error?.message} onRetry={reload} />
        <Pagination page={page} perPage={perPage} total={data?.total ?? 0} onPage={setPage} onPerPage={(n) => { setPerPage(n); setPage(1); }} label="transaksi" />
      </section>

      <ModalManual buka={modal} onTutup={() => setModal(false)} onSimpan={() => { setModal(false); void reload(); }} />
    </>
  );
}

function ModalManual({ buka, onTutup, onSimpan }: { buka: boolean; onTutup: () => void; onSimpan: () => void }) {
  const { pengaturan } = useTimbangan();
  const [plat, setPlat] = useState("");
  const [cari, setCari] = useState<ArmadaDetail[] | null>(null);
  const [pilih, setPilih] = useState<ArmadaDetail | null>(null);
  const [versiTujuan, muatUlangTujuan] = useState(0);
  const [tujuan, setTujuan] = useState<Tujuan | null>(null);
  const [kotor, setKotor] = useState("");
  const [tara, setTara] = useState("");
  const [ket, setKet] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [fg, setFg] = useState<Record<string, string>>({});
  const [peringatan, setPeringatan] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const tutup = () => { setPlat(""); setCari(null); setPilih(null); setTujuan(null); setKotor(""); setTara(""); setKet(""); setGalat(null); setFg({}); setPeringatan(null); onTutup(); };
  const butuhTara = !!pilih && !pilih.beratKosongKg;

  async function cariPlat(e: FormEvent) {
    e.preventDefault(); setGalat(null); setPilih(null); setTujuan(null);
    try {
      const r = await apiFetch<{ hasil: ArmadaDetail[] }>(`/api/armada/cari${qs({ plat })}`);
      let h = r.hasil;
      if (h.length === 0 && plat.trim().length >= 2) h = (await apiFetch<{ hasil: ArmadaDetail[] }>(`/api/armada/cari${qs({ q: plat })}`)).hasil;
      setCari(h);
      if (h.length === 1) setPilih(h[0]);
    } catch (err) { setGalat(err instanceof ApiError ? err.message : "Pencarian gagal."); }
  }

  async function simpan(konfirmasi: boolean) {
    if (!pilih || !tujuan) return;
    setLoading(true); setGalat(null); setFg({});
    try {
      await apiFetch("/api/transaksi", { method: "POST", json: { armadaId: pilih.id, tujuan, sumber: "MANUAL", beratKotorKg: kotor, keterangan: ket || pengaturan.keteranganManual, ...(butuhTara ? { beratKosongKg: tara } : {}), konfirmasiPeringatan: konfirmasi } });
      tutup(); onSimpan();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "TUJUAN_NONAKTIF") {
          setPeringatan(null); setTujuan(null); muatUlangTujuan(v => v + 1); setGalat(err.message);
        } else if (err.code === "NETTO_TIDAK_WAJAR") setPeringatan(err.message);
        else if (err.code === "TARA_KOSONG") { setGalat(err.message); setFg({ beratKosongKg: "Wajib diisi" }); }
        else { setGalat(err.message); setFg(err.details?.fields ?? (err.details?.field ? { [err.details.field]: err.message } : {})); }
      } else setGalat("Gagal menyimpan.");
    } finally { setLoading(false); }
  }

  return (
    <>
      <Modal buka={buka} onTutup={tutup} judul="Tambah Transaksi Manual" deskripsi="Untuk keadaan timbangan bermasalah. Isi berat KOTOR dari indikator; netto dihitung otomatis (kotor − berat kosong).">
        <div className="flex flex-col gap-4">
          <form onSubmit={cariPlat} className="flex gap-2 items-end">
            <div className="flex-1"><Field label="Nomor Polisi / Rute / Sopir" htmlFor="mp"><Input id="mp" value={plat} onChange={(e) => setPlat(e.target.value.toUpperCase())} placeholder="AD 8421 XA" /></Field></div>
            <Button type="submit" variant="secondary" icon="search">Cari</Button>
          </form>
          {cari && cari.length === 0 && <Alert nada="warning">Armada tidak ditemukan.</Alert>}
          {cari && cari.length > 1 && !pilih && (
            <Select aria-label="Pilih armada" defaultValue="" onChange={(e) => setPilih(cari.find((c) => c.id === e.target.value) ?? null)}>
              <option value="">Pilih armada…</option>
              {cari.map((c) => <option key={c.id} value={c.id}>{[c.noPol ?? "Tanpa plat", c.kelompokNama, c.kelurahanAsal ?? c.namaRute, c.sopir].filter(Boolean).join(" · ")}</option>)}
            </Select>
          )}
          {pilih && <Alert nada="success"><b className="font-mono">{pilih.noPol ?? "Tanpa plat"}</b> · {pilih.kelompokNama} · {pilih.kelurahanAsal ?? pilih.namaRute ?? "—"} · berat kosong {pilih.beratKosongKg ? formatBerat(pilih.beratKosongKg) : "belum terdata"}</Alert>}
          <Field label="Berat Kotor (kg)" wajib htmlFor="mn" galat={fg.beratKotorKg}><Input id="mn" inputMode="numeric" value={kotor} onChange={(e) => setKotor(e.target.value.replace(/[^\d]/g, ""))} className="font-mono text-mono-md" /></Field>
          {butuhTara && <Field label="Berat Kosong (kg)" wajib htmlFor="mt" galat={fg.beratKosongKg} bantuan="Belum terdata — akan disimpan ke data kendaraan."><Input id="mt" inputMode="numeric" value={tara} onChange={(e) => setTara(e.target.value.replace(/[^\d]/g, ""))} className="font-mono text-mono-md" /></Field>}
          <PilihTujuan key={versiTujuan} nilai={tujuan} pilih={setTujuan} sibuk={loading || !pilih} />
          <Field label="Keterangan" wajib htmlFor="ma" galat={fg.keterangan}><Textarea id="ma" rows={2} value={ket} placeholder={pengaturan.keteranganManual} onChange={(e) => setKet(e.target.value)} /></Field>
          {galat && <Alert nada="error">{galat}</Alert>}
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={tutup}>Batal</Button>
            <Button icon="save" loading={loading} disabled={!pilih || !tujuan || !kotor || (butuhTara && !tara)} onClick={() => simpan(false)}>Simpan</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog buka={!!peringatan} onTutup={() => setPeringatan(null)} judul="Berat netto tidak biasa" labelKonfirmasi="Ya, Simpan" loading={loading} pesan={peringatan} onKonfirmasi={() => simpan(true)} />
    </>
  );
}
