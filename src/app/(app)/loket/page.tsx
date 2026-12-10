"use client";
import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import { Alert } from "@/components/Alert";
import { Button, buttonClass } from "@/components/Button";
import { ConfirmDialog } from "@/components/Modal";
import { DataTable, type Kolom } from "@/components/DataTable";
import { Field, Input, Textarea } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge, badgeSumber } from "@/components/StatusBadge";
import { ApiError, apiFetch, qs } from "@/lib/api";
import { formatBerat, formatJamWIB, hariIniWIB, normalizeNoPol } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { ArmadaDetail } from "@/server/services/armada";

type Bacaan = { beratNettoKg: number; waktu: string; ritaseKe: number; token: string; noTiketBerikut: string };
type Hasil = { id: string; noTiket: string; ritaseKe: number; beratNettoKg: number; noPol: string | null; sumber: "TIMBANGAN" | "MANUAL" | "IMPOR"; waktuPerangkat: string | null; tanggal: string };
type Status = { simulasi: boolean; status: string; nama: string; kode: string; mode: string };
type ListT = { items: (Hasil & { operatorNama: string; kelompokNama: string | null })[]; total: number };

const infoRow = (l: string, v: string | null | undefined) => (
  <div className="flex flex-col gap-0.5">
    <dt className="font-label text-label-sm text-light-on-surface-variant">{l}</dt>
    <dd className="font-body text-body-md text-light-on-surface">{v || "—"}</dd>
  </div>
);

export default function LoketPage() {
  const [plat, setPlat] = useState("");
  const [mencari, setMencari] = useState(false);
  const [hasil, setHasil] = useState<ArmadaDetail[] | null>(null);
  const [alt, setAlt] = useState("");
  const [altHasil, setAltHasil] = useState<ArmadaDetail[] | null>(null);
  const [pilih, setPilih] = useState<ArmadaDetail | null>(null);
  const [bacaan, setBacaan] = useState<Bacaan | null>(null);
  const [membaca, setMembaca] = useState(false);
  const [manual, setManual] = useState(false);
  const [nettoManual, setNettoManual] = useState("");
  const [alasan, setAlasan] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [fieldGalat, setFieldGalat] = useState<Record<string, string>>({});
  const [peringatan, setPeringatan] = useState<string | null>(null);
  const [tersimpan, setTersimpan] = useState<Hasil | null>(null);

  const status = useApi<Status>("/api/timbangan/status");
  const hariIni = useApi<ListT>(`/api/transaksi${qs({ tanggal: hariIniWIB(), perPage: 10 })}`);
  const timbanganMati = status.data?.mode === "disabled";

  const reset = useCallback(() => {
    setPlat(""); setHasil(null); setAlt(""); setAltHasil(null); setPilih(null); setBacaan(null); setManual(false);
    setNettoManual(""); setAlasan(""); setGalat(null); setFieldGalat({}); setPeringatan(null); setTersimpan(null);
  }, []);

  async function muat(e?: FormEvent) {
    e?.preventDefault();
    setGalat(null); setPilih(null); setBacaan(null); setTersimpan(null); setAltHasil(null);
    if (!normalizeNoPol(plat)) { setGalat("Masukkan nomor polisi terlebih dahulu."); return; }
    setMencari(true);
    try {
      const r = await apiFetch<{ hasil: ArmadaDetail[] }>(`/api/armada/cari${qs({ plat })}`);
      setHasil(r.hasil);
      if (r.hasil.length === 1) setPilih(r.hasil[0]);
    } catch (err) { setGalat(err instanceof ApiError ? err.message : "Gagal memuat data kendaraan."); }
    finally { setMencari(false); }
  }

  async function cariAlt(e: FormEvent) {
    e.preventDefault();
    if (alt.trim().length < 2) return;
    try { setAltHasil((await apiFetch<{ hasil: ArmadaDetail[] }>(`/api/armada/cari${qs({ q: alt })}`)).hasil); }
    catch (err) { setGalat(err instanceof ApiError ? err.message : "Pencarian gagal."); }
  }

  function pilihArmada(a: ArmadaDetail) { setPilih(a); setBacaan(null); setGalat(null); setManual(false); }

  async function bacaTimbangan() {
    if (!pilih) return;
    setMembaca(true); setGalat(null);
    try { setBacaan(await apiFetch<Bacaan>("/api/timbangan/baca", { method: "POST", json: { armadaId: pilih.id } })); }
    catch (err) { setGalat(err instanceof ApiError ? err.message : "Gagal membaca timbangan."); }
    finally { setMembaca(false); }
  }

  async function simpan(konfirmasi = false) {
    if (!pilih) return;
    setMenyimpan(true); setGalat(null); setFieldGalat({});
    try {
      const body = manual
        ? { armadaId: pilih.id, sumber: "MANUAL", beratNettoKg: nettoManual, alasanManual: alasan, konfirmasiPeringatan: konfirmasi }
        : { armadaId: pilih.id, sumber: "TIMBANGAN", bacaanToken: bacaan?.token, konfirmasiPeringatan: konfirmasi };
      const t = await apiFetch<Hasil>("/api/transaksi", { method: "POST", json: body });
      setTersimpan(t); setPeringatan(null);
      void hariIni.reload();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "NETTO_TIDAK_WAJAR") setPeringatan(err.message);
        else { setGalat(err.message); setFieldGalat(err.details?.fields ?? (err.details?.field ? { [err.details.field]: err.message } : {})); if (err.code === "BACAAN_KEDALUWARSA") setBacaan(null); }
      } else setGalat("Gagal menyimpan transaksi.");
    } finally { setMenyimpan(false); }
  }

  const kolom: Kolom<ListT["items"][number]>[] = [
    { key: "tiket", header: "No. Tiket", className: "font-mono text-mono-md text-light-on-surface", render: (r) => <Link href={`/data-penimbangan/${r.id}`} className="text-light-primary hover:underline">{r.noTiket}</Link> },
    { key: "pol", header: "No. Polisi", className: "font-mono text-mono-md", render: (r) => r.noPol ?? "—" },
    { key: "r", header: "Ritase", render: (r) => `Ke-${r.ritaseKe}` },
    { key: "n", header: "Netto", align: "right", className: "font-mono text-mono-md text-right", render: (r) => formatBerat(r.beratNettoKg) },
    { key: "s", header: "Sumber", render: (r) => badgeSumber(r.sumber) },
    { key: "j", header: "Jam", render: (r) => (r.waktuPerangkat ? formatJamWIB(r.waktuPerangkat) : "—") },
  ];

  const siapSimpan = !!pilih && (manual ? !!nettoManual && alasan.trim().length >= 3 : !!bacaan);

  return (
    <>
      <PageHeader
        judul="Loket Penimbangan"
        deskripsi="Catat berat netto kendaraan pengangkut sampah yang masuk TPA Putri Cempo."
        aksi={status.data && (
          <StatusBadge nada={timbanganMati ? "warning" : "success"} titikStatus>
            {timbanganMati ? "Timbangan: Menunggu Konfigurasi" : status.data.simulasi ? "Timbangan Terhubung · Simulasi Data Aktif" : "Timbangan Terhubung"}
          </StatusBadge>
        )}
      />

      {tersimpan ? (
        <section aria-live="polite" className="bg-light-surface border border-light-outline-variant rounded-lg p-6 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="w-12 h-12 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center"><Icon name="check_circle" className="text-[28px]" /></span>
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">Data Diterima</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">Transaksi penimbangan berhasil disimpan.</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-light-surface-container-low rounded-lg p-4">
            {infoRow("No. Tiket", tersimpan.noTiket)}
            {infoRow("No. Polisi", tersimpan.noPol ?? "Tanpa plat")}
            {infoRow("Ritase", `Ke-${tersimpan.ritaseKe} hari ini`)}
            <div className="flex flex-col gap-0.5"><dt className="font-label text-label-sm text-light-on-surface-variant">Berat Netto</dt><dd className="font-headline text-headline-md text-deep-forest tabular-nums">{formatBerat(tersimpan.beratNettoKg)}</dd></div>
          </dl>
          <div className="flex flex-wrap gap-2.5">
            <Button icon="add" onClick={reset}>Penimbangan Baru</Button>
            <Link href={`/data-penimbangan/${tersimpan.id}`} className={buttonClass("secondary")}><Icon name="receipt_long" /><span className="font-label text-label-lg">Lihat Detail & Cetak Tiket</span></Link>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <section className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4">
              <h2 className="font-title text-title-md text-light-on-surface">1. Identifikasi Kendaraan</h2>
              <form onSubmit={muat} className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <Field label="Nomor Polisi" htmlFor="plat" bantuan="Spasi dan huruf besar/kecil diabaikan, mis. “ad 8421 xa”.">
                    <Input id="plat" value={plat} onChange={(e) => setPlat(e.target.value.toUpperCase())} placeholder="AD 8421 XA" autoComplete="off" className="font-mono text-mono-md" />
                  </Field>
                </div>
                <div className="sm:pt-6"><Button type="submit" icon="search" loading={mencari}>Muat Data Kendaraan</Button></div>
              </form>
              {galat && !pilih && <Alert nada="error">{galat}</Alert>}

              {hasil && hasil.length === 0 && (
                <div className="flex flex-col gap-3">
                  <Alert nada="warning">Nomor polisi <b className="font-mono">{normalizeNoPol(plat)}</b> tidak ditemukan di data kendaraan. Cari berdasarkan nama rute, sopir, atau kelurahan (mis. untuk armada tanpa plat).</Alert>
                  <form onSubmit={cariAlt} className="flex gap-2">
                    <Input aria-label="Cari nama rute atau sopir" placeholder="Nama rute / sopir / kelurahan" value={alt} onChange={(e) => setAlt(e.target.value)} />
                    <Button type="submit" variant="secondary" icon="search">Cari</Button>
                  </form>
                  {altHasil && (altHasil.length === 0 ? <p className="font-body text-body-sm text-light-on-surface-variant">Tidak ada armada yang cocok. Anda dapat menambahkannya di menu Data Kendaraan.</p> : <PilihanArmada daftar={altHasil} onPilih={pilihArmada} />)}
                </div>
              )}
              {hasil && hasil.length > 1 && !pilih && (
                <div className="flex flex-col gap-2">
                  <Alert nada="info">Ada {hasil.length} armada dengan nomor polisi ini. Pilih yang sesuai.</Alert>
                  <PilihanArmada daftar={hasil} onPilih={pilihArmada} />
                </div>
              )}
            </section>

            {pilih && (
              <section className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4" aria-label="Data kendaraan">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-title text-title-md text-light-on-surface">Data Kendaraan</h2>
                  <div className="flex gap-2">
                    {pilih.status === "PERAWATAN" && <StatusBadge nada="warning">Perawatan</StatusBadge>}
                    {pilih.perluVerifikasi && <StatusBadge nada="warning">Perlu verifikasi</StatusBadge>}
                  </div>
                </div>
                <dl className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {infoRow("No. Polisi", pilih.noPol ?? "Tanpa plat")}
                  {infoRow("Jenis Kendaraan", pilih.jenisNama)}
                  {infoRow("Berat Kosong (acuan)", pilih.beratKosongKg ? formatBerat(pilih.beratKosongKg) : null)}
                  {infoRow("Kelompok Armada", pilih.kelompokNama)}
                  {infoRow("Kecamatan", pilih.kecamatanNama)}
                  {infoRow("Kelurahan / Rute", pilih.kelurahanAsal ?? pilih.namaRute)}
                  {infoRow("Sopir", pilih.sopir)}
                </dl>
                {pilih.perluVerifikasi && pilih.catatanVerifikasi?.length ? <Alert nada="warning">Catatan verifikasi data: {pilih.catatanVerifikasi.join("; ")}</Alert> : null}
              </section>
            )}
          </div>

          <div className="lg:col-span-5">
            <section className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4 sticky top-20" aria-label="Penimbangan">
              <h2 className="font-title text-title-md text-light-on-surface">2. Berat Netto</h2>
              {!pilih ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">Muat data kendaraan terlebih dahulu untuk memulai penimbangan.</p>
              ) : (
                <>
                  {!manual && (
                    <div className="rounded-lg bg-pale-green border border-light-green p-5 text-center flex flex-col gap-1" aria-live="polite">
                      <span className="font-label text-label-sm text-light-on-surface-variant">Berat Netto Terbaca</span>
                      <span className="font-display text-display-lg text-deep-forest tabular-nums">{bacaan ? formatBerat(bacaan.beratNettoKg) : "— kg"}</span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">{bacaan ? `Ritase ke-${bacaan.ritaseKe} hari ini · ${bacaan.noTiketBerikut}` : "Belum ada bacaan"}</span>
                    </div>
                  )}
                  {!manual && (
                    <Button variant="secondary" icon="scale" onClick={bacaTimbangan} loading={membaca} disabled={timbanganMati}>{bacaan ? "Baca Ulang" : "Baca Timbangan"}</Button>
                  )}
                  {timbanganMati && <Alert nada="warning">Perangkat timbangan menunggu konfigurasi. Gunakan input manual.</Alert>}

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={manual} onChange={(e) => { setManual(e.target.checked); setGalat(null); }} className="w-4 h-4 accent-light-secondary" />
                    <span className="font-body text-body-sm text-light-on-surface">Input manual (timbangan bermasalah)</span>
                  </label>
                  {manual && (
                    <div className="flex flex-col gap-3">
                      <Field label="Berat Netto (kg)" wajib htmlFor="nm" galat={fieldGalat.beratNettoKg}>
                        <Input id="nm" inputMode="numeric" value={nettoManual} onChange={(e) => setNettoManual(e.target.value.replace(/[^\d.]/g, ""))} placeholder="mis. 4.280" className="font-mono text-mono-md" />
                      </Field>
                      <Field label="Alasan Input Manual" wajib htmlFor="am" galat={fieldGalat.alasanManual}>
                        <Textarea id="am" rows={2} value={alasan} onChange={(e) => setAlasan(e.target.value)} placeholder="mis. Indikator timbangan error" />
                      </Field>
                    </div>
                  )}
                  {galat && <Alert nada="error">{galat}</Alert>}
                  <Button icon="save" onClick={() => simpan(false)} loading={menyimpan} disabled={!siapSimpan}>Simpan Transaksi</Button>
                </>
              )}
            </section>
          </div>
        </div>
      )}

      <section className="bg-light-surface border border-light-outline-variant rounded-lg overflow-hidden" aria-label="Transaksi hari ini">
        <header className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between">
          <h2 className="font-title text-title-md text-light-on-surface">Transaksi Hari Ini</h2>
          <span className="font-label text-label-sm text-light-on-surface-variant">{hariIni.data ? `${hariIni.data.total} ritase` : ""}</span>
        </header>
        <DataTable kolom={kolom} baris={hariIni.data?.items} rowKey={(r) => r.id} loading={hariIni.loading} error={hariIni.error?.message} onRetry={hariIni.reload} />
      </section>

      <ConfirmDialog
        buka={!!peringatan} onTutup={() => setPeringatan(null)} judul="Berat netto tidak biasa" labelKonfirmasi="Ya, Simpan" loading={menyimpan}
        pesan={<div className="flex flex-col gap-2"><p>{peringatan}</p><p className="text-light-on-surface-variant">Pastikan angka sudah benar. Lanjutkan menyimpan?</p></div>}
        onKonfirmasi={() => simpan(true)}
      />
    </>
  );
}

function PilihanArmada({ daftar, onPilih }: { daftar: ArmadaDetail[]; onPilih: (a: ArmadaDetail) => void }) {
  return (
    <ul className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded-lg overflow-hidden">
      {daftar.map((a) => (
        <li key={a.id}>
          <button type="button" onClick={() => onPilih(a)} className="w-full text-left px-3.5 py-2.5 hover:bg-light-surface-container-low flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-mono-md text-light-on-surface">{a.noPol ?? "Tanpa plat"}</p>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">{[a.kelompokNama, a.kecamatanNama, a.kelurahanAsal ?? a.namaRute, a.sopir].filter(Boolean).join(" · ")}</p>
            </div>
            <Icon name="chevron_right" className="text-[18px] text-light-on-surface-variant" />
          </button>
        </li>
      ))}
    </ul>
  );
}
