"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Alert } from "@/components/Alert";
import { Button, buttonClass } from "@/components/Button";
import { DataTable, type Kolom } from "@/components/DataTable";
import { Field, Input } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { ConfirmDialog, Modal } from "@/components/Modal";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge, badgeSumber } from "@/components/StatusBadge";
import { useTimbangan } from "@/components/TimbanganProvider";
import { ApiError, apiFetch, qs } from "@/lib/api";
import { formatBerat, formatJamWIB, formatWaktuWIB, hariIniWIB, normalizeNoPol } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { ArmadaDetail } from "@/server/services/armada";

type Hasil = { id: string; noTiket: string; ritaseKe: number; beratNettoKg: number; beratBrutoKg: number | null; beratKosongRefKg: number | null; noPol: string | null; sumber: "TIMBANGAN" | "MANUAL" | "IMPOR"; waktuPerangkat: string | null; tanggal: string };
type Pratinjau = { ritaseKe: number; noTiketBerikut: string };
type ListT = { items: (Hasil & { operatorNama: string })[]; total: number };

const Info = ({ ikon, l, v }: { ikon: string; l: string; v: string | null | undefined }) => (
  <div className="flex items-start gap-2.5">
    <span className="mt-0.5 w-8 h-8 rounded-lg bg-light-surface-container text-light-on-surface-variant inline-flex items-center justify-center shrink-0"><Icon name={ikon} className="text-[18px]" /></span>
    <div className="min-w-0"><dt className="font-label text-label-sm text-light-on-surface-variant">{l}</dt><dd className="font-body text-body-md text-light-on-surface break-words">{v || "—"}</dd></div>
  </div>
);

function useSekarang() {
  const [t, setT] = useState<Date | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- jam klien (hindari mismatch hidrasi)
  useEffect(() => { setT(new Date()); const id = setInterval(() => setT(new Date()), 1000); return () => clearInterval(id); }, []);
  return t;
}

const hashKecil = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 1000; };

export default function LoketPage() {
  const tb = useTimbangan();
  const { setTargetSimulasi } = tb;
  const modeTimbangan = tb.pengaturan.mode;
  const platRef = useRef<HTMLInputElement>(null);
  const brutoRef = useRef<HTMLInputElement>(null);
  const sekarang = useSekarang();

  const [plat, setPlat] = useState("");
  const [mencari, setMencari] = useState(false);
  const [kandidat, setKandidat] = useState<ArmadaDetail[] | null>(null);
  const [alt, setAlt] = useState("");
  const [armada, setArmada] = useState<ArmadaDetail | null>(null);
  const [pratinjau, setPratinjau] = useState<Pratinjau | null>(null);
  const [paksaManual, setPaksaManual] = useState(false);
  const [brutoManual, setBrutoManual] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [fg, setFg] = useState<Record<string, string>>({});
  const [menyimpan, setMenyimpan] = useState(false);
  const [peringatan, setPeringatan] = useState<string | null>(null);
  const [taraModal, setTaraModal] = useState(false);
  const [taraInput, setTaraInput] = useState("");
  const [simpanTara, setSimpanTara] = useState(true);
  const [tersimpan, setTersimpan] = useState<Hasil | null>(null);

  const hariIni = useApi<ListT>(`/api/transaksi${qs({ tanggal: hariIniWIB(), perPage: 10 })}`);

  const otomatis = tb.status === "terhubung" && !paksaManual;
  const tara = armada?.beratKosongKg ?? (taraInput ? Number(taraInput.replace(/\./g, "")) : null);
  const bruto = otomatis ? (tb.bacaan?.kg ?? null) : brutoManual ? Number(brutoManual.replace(/\./g, "")) : null;
  const netto = bruto !== null && tara ? bruto - tara : null;
  const stabil = otomatis ? !!tb.bacaan?.stabil && tb.segar : true;
  const bisaSimpan = !!armada && bruto !== null && bruto > 0 && stabil && (otomatis || keterangan.trim().length >= 3) && (netto === null || netto > 0);

  const keterangan0 = tb.pengaturan.keteranganManual;
  // Isi ulang keterangan bawaan setiap kendaraan baru dipilih.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setKeterangan(keterangan0); }, [keterangan0, armada?.id]);
  useEffect(() => { platRef.current?.focus(); }, []);

  // Simulator: tiru truk di jembatan timbang (berat kotor = berat kosong + muatan acuan).
  useEffect(() => {
    if (modeTimbangan !== "simulasi") return;
    if (!armada) { setTargetSimulasi(null); return; }
    const t0 = armada.beratKosongKg ?? 1500;
    setTargetSimulasi(t0 + Math.round((t0 * (0.6 + hashKecil(armada.id) / 1000)) / 10) * 10);
  }, [armada, modeTimbangan, setTargetSimulasi]);

  const reset = useCallback(() => {
    setPlat(""); setKandidat(null); setAlt(""); setArmada(null); setPratinjau(null); setPaksaManual(false); setBrutoManual("");
    setGalat(null); setFg({}); setPeringatan(null); setTaraModal(false); setTaraInput(""); setTersimpan(null);
    setTimeout(() => platRef.current?.focus(), 50);
  }, []);

  async function pilih(a: ArmadaDetail) {
    setArmada(a); setKandidat(null); setGalat(null); setPaksaManual(false); setBrutoManual("");
    try { setPratinjau(await apiFetch<Pratinjau>(`/api/timbangan/pratinjau${qs({ armadaId: a.id })}`)); } catch { setPratinjau(null); }
    setTimeout(() => brutoRef.current?.focus(), 80);
  }

  async function cari(e?: FormEvent) {
    e?.preventDefault();
    setGalat(null); setArmada(null); setKandidat(null);
    if (!normalizeNoPol(plat)) { setGalat("Masukkan nomor polisi terlebih dahulu."); return; }
    setMencari(true);
    try {
      const r = await apiFetch<{ hasil: ArmadaDetail[] }>(`/api/armada/cari${qs({ plat })}`);
      const h = r.hasil;
      if (h.length === 0) { setKandidat([]); return; }
      setKandidat(h);
      if (h.length === 1) await pilih(h[0]);
    } catch (err) { setGalat(err instanceof ApiError ? err.message : "Gagal memuat data kendaraan."); }
    finally { setMencari(false); }
  }

  async function cariAlt(e: FormEvent) {
    e.preventDefault();
    if (alt.trim().length < 2) return;
    try { setKandidat((await apiFetch<{ hasil: ArmadaDetail[] }>(`/api/armada/cari${qs({ q: alt })}`)).hasil); }
    catch (err) { setGalat(err instanceof ApiError ? err.message : "Pencarian gagal."); }
  }

  async function simpan(opsi: { konfirmasi?: boolean; taraBaru?: number } = {}) {
    if (!armada || bruto === null) return;
    setMenyimpan(true); setGalat(null); setFg({});
    try {
      const t = await apiFetch<Hasil>("/api/transaksi", {
        method: "POST",
        json: {
          armadaId: armada.id, sumber: otomatis ? "TIMBANGAN" : "MANUAL", beratKotorKg: bruto,
          ...(otomatis ? {} : { keterangan }),
          ...(opsi.taraBaru ? { beratKosongKg: opsi.taraBaru, simpanBeratKosong: simpanTara } : {}),
          konfirmasiPeringatan: !!opsi.konfirmasi,
        },
      });
      setTaraModal(false); setPeringatan(null); setTersimpan(t);
      void hariIni.reload();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "TARA_KOSONG") setTaraModal(true);
        else if (err.code === "NETTO_TIDAK_WAJAR") setPeringatan(err.message);
        else { setGalat(err.message); setFg(err.details?.fields ?? (err.details?.field ? { [err.details.field]: err.message } : {})); setTaraModal(false); }
      } else setGalat("Gagal menyimpan transaksi.");
    } finally { setMenyimpan(false); }
  }

  const kolom: Kolom<ListT["items"][number]>[] = [
    { key: "tiket", header: "No. Tiket", className: "font-mono text-mono-md text-light-on-surface", render: (r) => <Link href={`/data-penimbangan/${r.id}`} className="text-light-primary hover:underline">{r.noTiket}</Link> },
    { key: "pol", header: "No. Polisi", className: "font-mono text-mono-md", render: (r) => r.noPol ?? "—" },
    { key: "r", header: "Ritase", render: (r) => `Ke-${r.ritaseKe}` },
    { key: "b", header: "Kotor", align: "right", className: "font-mono text-mono-md text-right", render: (r) => (r.beratBrutoKg ? formatBerat(r.beratBrutoKg) : "—") },
    { key: "n", header: "Netto", align: "right", className: "font-mono text-mono-md text-right", render: (r) => formatBerat(r.beratNettoKg) },
    { key: "s", header: "Sumber", render: (r) => badgeSumber(r.sumber) },
    { key: "j", header: "Jam", render: (r) => (r.waktuPerangkat ? formatJamWIB(r.waktuPerangkat) : "—") },
  ];

  const statusLencana = tb.status === "terhubung"
    ? <StatusBadge nada="success" titikStatus>{tb.pengaturan.mode === "simulasi" ? "Timbangan: Simulasi" : "Timbangan Terhubung"}</StatusBadge>
    : tb.status === "menghubungkan" ? <StatusBadge nada="info" titikStatus>Menghubungkan…</StatusBadge>
    : <StatusBadge nada="warning" titikStatus>Timbangan Belum Terhubung · Input Manual</StatusBadge>;

  return (
    <>
      <PageHeader
        judul="Loket Penimbangan"
        deskripsi="Masukkan nomor polisi, periksa data kendaraan, lalu simpan berat."
        aksi={<Link href="/pengaturan-akun#timbangan" title="Cek koneksi timbangan" className="inline-flex">{statusLencana}</Link>}
      />

      {/* Langkah */}
      <ol className="flex flex-wrap items-center gap-2 no-print" aria-label="Langkah penimbangan">
        {[["1", "Nomor polisi", !armada], ["2", "Periksa data kendaraan", false], ["3", "Berat & simpan", !!armada]].map(([n, t, on]) => (
          <li key={n as string} className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full inline-flex items-center justify-center font-label text-label-sm ${on ? "bg-light-primary text-light-on-primary" : "bg-light-surface-container text-light-on-surface-variant"}`}>{n}</span>
            <span className={`font-label text-label-md ${on ? "text-light-on-surface" : "text-light-on-surface-variant"}`}>{t}</span>
            {n !== "3" && <Icon name="chevron_right" className="text-[16px] text-light-outline" />}
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 flex flex-col gap-4">
          <section className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4" aria-label="Nomor polisi">
            <h2 className="font-title text-title-md text-light-on-surface">Nomor Polisi Kendaraan</h2>
            <form onSubmit={cari} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Field label="Ketik nomor polisi" htmlFor="plat" bantuan="Spasi dan huruf besar/kecil diabaikan. Tekan Enter untuk mencari.">
                  <input ref={platRef} id="plat" value={plat} onChange={(e) => setPlat(e.target.value.toUpperCase())} placeholder="AD 8421 XA" autoComplete="off" disabled={!!armada}
                    className="w-full px-4 py-3 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-mono text-[22px] tracking-wider placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary disabled:bg-light-surface-container" />
                </Field>
              </div>
              <div className="sm:pt-6">
                {armada ? <Button variant="secondary" icon="swap_horiz" onClick={reset} className="h-[52px]">Ganti Kendaraan</Button>
                  : <Button type="submit" icon="search" loading={mencari} className="h-[52px]">Cari Kendaraan</Button>}
              </div>
            </form>
            {galat && !armada && <Alert nada="error">{galat}</Alert>}

            {kandidat && kandidat.length === 0 && (
              <div className="flex flex-col gap-3">
                <Alert nada="warning">Nomor polisi <b className="font-mono">{normalizeNoPol(plat)}</b> tidak ditemukan. Periksa pengetikan, atau cari berdasarkan nama rute / sopir / kelurahan (mis. armada tanpa plat).</Alert>
                <form onSubmit={cariAlt} className="flex gap-2">
                  <Input aria-label="Cari nama rute atau sopir" placeholder="Nama rute / sopir / kelurahan" value={alt} onChange={(e) => setAlt(e.target.value)} />
                  <Button type="submit" variant="secondary" icon="search">Cari</Button>
                </form>
              </div>
            )}
            {kandidat && kandidat.length > 0 && !armada && (
              <div className="flex flex-col gap-2">
                {kandidat.length > 1 && <Alert nada="info">Ada {kandidat.length} kendaraan yang cocok. Pilih yang sesuai.</Alert>}
                <ul className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded-lg overflow-hidden">
                  {kandidat.map((a) => (
                    <li key={a.id}>
                      <button type="button" onClick={() => pilih(a)} className="w-full text-left px-3.5 py-2.5 hover:bg-light-surface-container-low flex items-center justify-between gap-3">
                        <div className="min-w-0"><p className="font-mono text-mono-md">{a.noPol ?? "Tanpa plat"}</p><p className="font-body text-body-sm text-light-on-surface-variant truncate">{[a.kelompokNama, a.kecamatanNama, a.kelurahanAsal ?? a.namaRute, a.sopir].filter(Boolean).join(" · ")}</p></div>
                        <Icon name="chevron_right" className="text-[18px] text-light-on-surface-variant" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {armada && (
            <section className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4" aria-label="Data kendaraan">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-title text-title-md text-light-on-surface">Data Kendaraan</h2>
                  <span className="font-mono text-mono-lg text-deep-forest">{armada.noPol ?? "Tanpa plat"}</span>
                </div>
                <div className="flex gap-2">
                  {armada.status === "PERAWATAN" && <StatusBadge nada="warning">Perawatan</StatusBadge>}
                  {armada.perluVerifikasi && <StatusBadge nada="warning">Perlu verifikasi</StatusBadge>}
                </div>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                <Info ikon="location_on" l="Asal" v={[armada.kelurahanAsal ?? armada.namaRute, armada.kecamatanNama].filter(Boolean).join(", ")} />
                <Info ikon="schedule" l="Waktu Masuk" v={sekarang ? formatWaktuWIB(sekarang) : ""} />
                <Info ikon="person" l="Nama Sopir" v={armada.sopir} />
                <Info ikon="scale" l="Berat Kosong (tara)" v={armada.beratKosongKg ? formatBerat(armada.beratKosongKg) : "Belum terdata"} />
                <Info ikon="local_shipping" l="Jenis Kendaraan" v={armada.jenisNama} />
                <Info ikon="groups" l="Kelompok Armada" v={armada.kelompokNama} />
                <Info ikon="repeat" l="Ritase Hari Ini" v={pratinjau ? `Ke-${pratinjau.ritaseKe}` : null} />
                <Info ikon="confirmation_number" l="Nomor Tiket" v={pratinjau?.noTiketBerikut} />
              </dl>
              {!armada.beratKosongKg && <Alert nada="warning">Berat kosong kendaraan ini belum terdata. Anda akan diminta mengisinya saat menyimpan.</Alert>}
              {armada.perluVerifikasi && armada.catatanVerifikasi?.length ? <Alert nada="warning">Catatan verifikasi data: {armada.catatanVerifikasi.join("; ")}</Alert> : null}
            </section>
          )}
        </div>

        <div className="lg:col-span-5">
          <section className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4 lg:sticky lg:top-20" aria-label="Penimbangan">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-title text-title-md text-light-on-surface">Berat</h2>
              {armada && (otomatis
                ? <StatusBadge nada={!tb.segar ? "warning" : tb.bacaan?.stabil ? "success" : "info"} titikStatus>{!tb.segar ? "Menunggu data…" : tb.bacaan?.stabil ? "Stabil" : "Belum stabil"}</StatusBadge>
                : <StatusBadge nada="warning">Input Manual</StatusBadge>)}
            </div>

            {!armada ? (
              <div className="rounded-lg border border-dashed border-light-outline p-6 text-center">
                <Icon name="monitor_weight" className="text-[32px] text-light-outline" />
                <p className="font-body text-body-sm text-light-on-surface-variant mt-2">Cari kendaraan terlebih dahulu. {tb.status === "terhubung" ? "Berat akan terbaca otomatis dari timbangan." : "Timbangan belum terhubung — berat diisi manual oleh operator."}</p>
              </div>
            ) : (
              <>
                {!otomatis && (
                  <Alert nada="warning" aksi={tb.status !== "terhubung" ? <Link href="/pengaturan-akun#timbangan" className="underline font-label text-label-sm whitespace-nowrap">Cek koneksi</Link> : <button type="button" className="underline font-label text-label-sm" onClick={() => setPaksaManual(false)}>Pakai timbangan</button>}>
                    {tb.status === "terhubung" ? "Mode input manual dipilih." : tb.status === "tidak_didukung" ? "Browser tidak mendukung RS232 (gunakan Chrome/Edge). Berat diisi manual." : "Timbangan belum terhubung. Isi berat kotor dari indikator secara manual."}
                  </Alert>
                )}

                <div className="rounded-lg bg-pale-green border border-light-green p-5 flex flex-col items-center gap-1" aria-live="polite">
                  <span className="font-label text-label-sm text-light-on-surface-variant">Berat Kotor (bruto)</span>
                  {otomatis ? (
                    <span className="font-display text-display-lg text-deep-forest tabular-nums">{tb.bacaan ? formatBerat(tb.bacaan.kg) : "— kg"}</span>
                  ) : (
                    <div className="flex items-baseline gap-2 w-full max-w-[260px]">
                      <input ref={brutoRef} id="bruto" aria-label="Berat kotor (kg)" inputMode="numeric" value={brutoManual} onChange={(e) => setBrutoManual(e.target.value.replace(/[^\d]/g, ""))}
                        onKeyDown={(e) => e.key === "Enter" && bisaSimpan && simpan()} placeholder="0"
                        className="w-full text-center font-display text-display-lg text-deep-forest tabular-nums bg-pure-white border border-light-outline-variant rounded px-2 py-1 focus:border-light-primary focus:ring-1 focus:ring-light-primary" />
                      <span className="font-title text-title-md text-light-on-surface-variant">kg</span>
                    </div>
                  )}
                </div>

                <dl className="grid grid-cols-[1fr_auto] gap-y-2 font-body text-body-md">
                  <dt className="text-light-on-surface-variant">Berat Kotor</dt><dd className="font-mono text-mono-md text-right tabular-nums">{bruto !== null ? formatBerat(bruto) : "—"}</dd>
                  <dt className="text-light-on-surface-variant">− Berat Kosong</dt><dd className="font-mono text-mono-md text-right tabular-nums">{tara ? formatBerat(tara) : "belum terdata"}</dd>
                  <dt className="font-title text-title-md text-light-on-surface border-t border-light-outline-variant pt-2">= Berat Netto</dt>
                  <dd className={`font-headline text-headline-md text-right tabular-nums border-t border-light-outline-variant pt-2 ${netto !== null && netto <= 0 ? "text-error" : "text-deep-forest"}`}>{netto !== null ? formatBerat(netto) : "—"}</dd>
                </dl>
                {netto !== null && netto <= 0 && <Alert nada="error">Berat kotor harus lebih besar dari berat kosong.</Alert>}

                {!otomatis && (
                  <Field label="Keterangan" wajib htmlFor="ket" galat={fg.keterangan} bantuan="Bawaan dari Pengaturan Akun; dapat diubah per transaksi.">
                    <Input id="ket" value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
                  </Field>
                )}
                {galat && <Alert nada="error">{galat}</Alert>}

                <div className="flex flex-col gap-2">
                  <Button icon="save" onClick={() => simpan()} loading={menyimpan} disabled={!bisaSimpan} className="h-11">Simpan Transaksi</Button>
                  {otomatis && !tb.segar && <p className="font-body text-body-sm text-warning">Menunggu data dari timbangan…</p>}
                  {otomatis && tb.segar && !tb.bacaan?.stabil && <p className="font-body text-body-sm text-light-on-surface-variant">Tunggu angka stabil sebelum menyimpan.</p>}
                  {otomatis && <button type="button" onClick={() => setPaksaManual(true)} className="self-start font-label text-label-sm text-light-on-surface-variant underline">Input berat secara manual</button>}
                </div>
              </>
            )}
          </section>
        </div>
      </div>

      <section className="bg-light-surface border border-light-outline-variant rounded-lg overflow-hidden" aria-label="Transaksi hari ini">
        <header className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between">
          <h2 className="font-title text-title-md text-light-on-surface">Transaksi Hari Ini</h2>
          <span className="font-label text-label-sm text-light-on-surface-variant">{hariIni.data ? `${hariIni.data.total} ritase` : ""}</span>
        </header>
        <DataTable kolom={kolom} baris={hariIni.data?.items} rowKey={(r) => r.id} loading={hariIni.loading} error={hariIni.error?.message} onRetry={hariIni.reload} />
      </section>

      {/* Popup: data tersimpan → kembali ke input nomor polisi */}
      <Modal buka={!!tersimpan} onTutup={reset} judul="Data Tersimpan" lebar="max-w-md">
        {tersimpan && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center"><Icon name="check_circle" className="text-[28px]" /></span>
              <div><p className="font-title text-title-md text-light-on-surface">Transaksi berhasil disimpan</p><p className="font-mono text-mono-md text-light-on-surface-variant">{tersimpan.noTiket}</p></div>
            </div>
            <dl className="grid grid-cols-2 gap-3 bg-light-surface-container-low rounded-lg p-4 font-body text-body-sm">
              <dt className="text-light-on-surface-variant">No. Polisi</dt><dd className="text-right font-mono text-mono-md">{tersimpan.noPol ?? "Tanpa plat"}</dd>
              <dt className="text-light-on-surface-variant">Berat Kotor</dt><dd className="text-right font-mono text-mono-md">{tersimpan.beratBrutoKg ? formatBerat(tersimpan.beratBrutoKg) : "—"}</dd>
              <dt className="text-light-on-surface-variant">Berat Kosong</dt><dd className="text-right font-mono text-mono-md">{tersimpan.beratKosongRefKg ? formatBerat(tersimpan.beratKosongRefKg) : "—"}</dd>
              <dt className="font-label text-label-lg text-light-on-surface">Berat Netto</dt><dd className="text-right font-headline text-headline-md text-deep-forest">{formatBerat(tersimpan.beratNettoKg)}</dd>
            </dl>
            <div className="flex flex-wrap justify-end gap-2.5">
              <Link href={`/data-penimbangan/${tersimpan.id}`} className={buttonClass("secondary")}><Icon name="receipt_long" /><span className="font-label text-label-lg">Detail & Cetak</span></Link>
              <Button icon="add" onClick={reset}>Timbang Berikutnya</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Popup: berat kosong belum terdata */}
      <Modal buka={taraModal} onTutup={() => setTaraModal(false)} judul="Berat kosong belum terdata" deskripsi="Berat netto dihitung dari berat kotor dikurangi berat kosong kendaraan." lebar="max-w-md">
        <div className="flex flex-col gap-4">
          <Alert nada="warning">Kendaraan <b className="font-mono">{armada?.noPol ?? "tanpa plat"}</b> belum memiliki data berat kosong. Masukkan berat kosong (kg) untuk melanjutkan.</Alert>
          <Field label="Berat Kosong (kg)" wajib htmlFor="tara" galat={fg.beratKosongKg}><Input id="tara" inputMode="numeric" autoFocus value={taraInput} onChange={(e) => setTaraInput(e.target.value.replace(/[^\d]/g, ""))} className="font-mono text-mono-md" /></Field>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={simpanTara} onChange={(e) => setSimpanTara(e.target.checked)} className="w-4 h-4 accent-light-secondary" /><span className="font-body text-body-sm">Simpan ke data kendaraan (berlaku untuk penimbangan berikutnya)</span></label>
          {galat && <Alert nada="error">{galat}</Alert>}
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setTaraModal(false)}>Batal</Button>
            <Button icon="save" loading={menyimpan} disabled={!taraInput || Number(taraInput) <= 0} onClick={() => simpan({ taraBaru: Number(taraInput) })}>Lanjutkan Simpan</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog buka={!!peringatan} onTutup={() => setPeringatan(null)} judul="Berat netto tidak biasa" labelKonfirmasi="Ya, Simpan" loading={menyimpan}
        pesan={<div className="flex flex-col gap-2"><p>{peringatan}</p><p className="text-light-on-surface-variant">Pastikan angka sudah benar. Lanjutkan menyimpan?</p></div>}
        onKonfirmasi={() => simpan({ konfirmasi: true, taraBaru: !armada?.beratKosongKg && taraInput ? Number(taraInput) : undefined })} />
    </>
  );
}
