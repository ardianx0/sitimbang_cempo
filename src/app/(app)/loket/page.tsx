"use client";
import { FormArmada } from "@/components/FormArmada";
import { PilihTujuan } from "@/components/PilihTujuan";
import { namaTujuan, type Tujuan } from "@/lib/tujuan";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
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
import { useApi, type Master } from "@/lib/use-api";
import type { ArmadaDetail } from "@/server/services/armada";

type Hasil = { tujuanNama: string | null; id: string; noTiket: string; ritaseKe: number; beratNettoKg: number; beratBrutoKg: number | null; beratKosongRefKg: number | null; noPol: string | null; sumber: "TIMBANGAN" | "MANUAL" | "IMPOR"; waktuPerangkat: string | null; tanggal: string };
type Pratinjau = { ritaseKe: number; noTiketBerikut: string };
type ListT = { items: (Hasil & { operatorNama: string })[]; total: number };

const Info = ({ ikon, l, v }: { ikon: string; l: string; v: string | null | undefined }) => (
  <div className="flex items-start gap-2.5">
    <span className="mt-0.5 w-8 h-8 rounded-lg bg-pale-green text-deep-forest inline-flex items-center justify-center shrink-0"><Icon name={ikon} className="text-[18px]" /></span>
    <div className="min-w-0"><dt className="font-label text-label-sm text-light-on-surface-variant">{l}</dt><dd className="font-body text-body-md text-light-on-surface break-words">{v || "—"}</dd></div>
  </div>
);

function PratinjauTiket({ armadaId }: { armadaId: string }) {
  const { data, error, reload } = useApi<Pratinjau>(`/api/timbangan/pratinjau${qs({ armadaId })}`);
  if (error) {
    return (
      <div className="sm:col-span-2">
        <Alert nada="warning" aksi={<button type="button" onClick={reload} className="underline">Coba lagi</button>}>
          Pratinjau ritase dan tiket belum tersedia.
        </Alert>
      </div>
    );
  }
  return (
    <>
      <Info ikon="repeat" l="Ritase Hari Ini" v={data ? `Ke-${data.ritaseKe}` : "Memuat…"} />
      <Info ikon="confirmation_number" l="Nomor Tiket" v={data?.noTiketBerikut ?? "Memuat…"} />
    </>
  );
}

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
  const [tambah, setTambah] = useState(false);
  const tutupTambah = useCallback(() => setTambah(false), []);
  const master = useApi<Master>(tambah ? "/api/master" : null);
  const jeda = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const permintaan = useRef<AbortController | null>(null);
  const [armada, setArmada] = useState<ArmadaDetail | null>(null);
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
  const [versiTujuan, muatUlangTujuan] = useState(0);
  const [tujuan, setTujuan] = useState<Tujuan | null>(null);
  const [tersimpan, setTersimpan] = useState<Hasil | null>(null);

  const hariIni = useApi<ListT>(`/api/transaksi${qs({ tanggal: hariIniWIB(), perPage: 10 })}`);

  const otomatis = tb.status === "terhubung" && !paksaManual;
  const tara = armada?.beratKosongKg ?? (taraInput ? Number(taraInput.replace(/\./g, "")) : null);
  const bruto = otomatis ? (tb.bacaan?.kg ?? null) : brutoManual ? Number(brutoManual.replace(/\./g, "")) : null;
  const netto = bruto !== null && tara ? bruto - tara : null;
  const stabil = otomatis ? !!tb.bacaan?.stabil && tb.segar : true;
  function alasanBelumSiap() {
    if (!armada) return "Pilih kendaraan terlebih dahulu.";
    if (otomatis && !tb.segar) return "Menunggu data dari timbangan…";
    if (otomatis && !stabil) return "Tunggu hingga berat stabil.";
    if (bruto === null || bruto <= 0) return otomatis ? "Menunggu beban di timbangan." : "Masukkan berat kotor dalam kilogram.";
    if (netto !== null && netto <= 0) return "Berat kotor harus lebih besar dari berat kosong.";
    if (!otomatis && keterangan.trim().length < 3) return "Isi keterangan minimal tiga karakter.";
    if (!tujuan) return "Pilih tujuan sampah sebelum menyimpan.";
    return null;
  }
  const petunjuk = alasanBelumSiap();
  const bisaSimpan = !petunjuk;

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

  const batalkanCari = useCallback(() => {
    clearTimeout(jeda.current);
    permintaan.current?.abort();
    permintaan.current = null;
  }, []);
  useEffect(() => batalkanCari, [batalkanCari]);

  function bersihkan() {
    batalkanCari();
    setTambah(false);
    setMencari(false); setKandidat(null); setArmada(null); setPaksaManual(false); setBrutoManual("");
    setGalat(null); setFg({}); setPeringatan(null); setTaraModal(false); setTaraInput(""); setSimpanTara(true); setTersimpan(null); setTujuan(null);
  }

  function reset() {
    bersihkan();
    setPlat("");
    requestAnimationFrame(() => platRef.current?.focus());
  }

  function pilih(a: ArmadaDetail, fokusBerat = true) {
    if (fokusBerat) setPlat(a.noPol ?? "");
    setTujuan(null);
    setArmada(a);
    setKandidat(null);
    setGalat(null);
    setPaksaManual(false);
    setBrutoManual("");
    if (fokusBerat && window.matchMedia("(min-width: 1024px)").matches) {
      requestAnimationFrame(() => brutoRef.current?.focus({ preventScroll: true }));
    }
  }

  async function cari(nomor: string, langsung: boolean) {
    batalkanCari();
    if (!normalizeNoPol(nomor)) { setGalat("Masukkan nomor polisi terlebih dahulu."); return; }
    const controller = new AbortController();
    permintaan.current = controller;
    setGalat(null);
    setKandidat(null);
    setMencari(true);
    try {
      const { hasil } = await apiFetch<{ hasil: ArmadaDetail[] }>(
        `/api/armada/cari${qs({ plat: nomor })}`, { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      if (hasil.length === 1) pilih(hasil[0], langsung);
      else setKandidat(hasil);
    } catch (err) {
      if (!controller.signal.aborted)
        setGalat(err instanceof ApiError ? err.message : "Gagal memuat data kendaraan. Tekan Enter untuk mencoba lagi.");
    } finally {
      if (permintaan.current === controller) {
        permintaan.current = null;
        setMencari(false);
      }
    }
  }

  // Draf hanya tersedia melalui jembatan desktop. Berat lama tidak boleh dipakai otomatis.
  type Draf = { plat: string; bruto: number | null; tujuan: string | null };
  const [draf, setDraf] = useState<Draf | null | undefined>();
  useEffect(() => {
    if (process.env.SITIMBANG_DESKTOP !== "true") return;
    const bridge = (window as Window & { loket?: { command(name: string): Promise<Draf | null> } }).loket;
    void bridge?.command("draft").then(setDraf);
  }, []);
  useEffect(() => {
    if (draf !== null || menyimpan) return;
    window.dispatchEvent(new CustomEvent("loket-draft", { detail: plat ? { plat, bruto, tujuan } : null }));
  }, [draf, plat, bruto, tujuan, menyimpan]);

  function ketik(nomor: string) {
    bersihkan();
    setPlat(nomor);
    if (normalizeNoPol(nomor)) jeda.current = setTimeout(() => void cari(nomor, false), 500);
  }

  function batalTara() {
    setTaraModal(false);
    setTaraInput("");
  }

  async function simpan(opsi: { konfirmasi?: boolean; taraBaru?: number } = {}) {
    if (!armada || !tujuan || bruto === null || menyimpan || !bisaSimpan) return;
    setMenyimpan(true); setGalat(null); setFg({});
    try {
      const t = await apiFetch<Hasil>("/api/transaksi", {
        method: "POST",
        json: {
          ...(process.env.SITIMBANG_DESKTOP === "true" ? { tinjauan: { plat: armada.noPol, tara: armada.beratKosongKg } } : {}),
          armadaId: armada.id, tujuan, sumber: otomatis ? "TIMBANGAN" : "MANUAL", beratKotorKg: bruto,
          ...(otomatis ? {} : { keterangan }),
          ...(opsi.taraBaru ? { beratKosongKg: opsi.taraBaru, simpanBeratKosong: simpanTara } : {}),
          konfirmasiPeringatan: !!opsi.konfirmasi,
        },
      });
      reset();
      setTersimpan(t);
      void hariIni.reload();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "TUJUAN_NONAKTIF") {
          setPeringatan(null); setTaraModal(false); setTujuan(null); muatUlangTujuan(v => v + 1); setGalat(err.message);
        } else if (err.code === "TARA_KOSONG") setTaraModal(true);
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
    { key: "tujuan", header: "Tujuan", render: (r) => namaTujuan(r.tujuanNama) },
    { key: "s", header: "Sumber", render: (r) => badgeSumber(r.sumber) },
    { key: "j", header: "Jam", render: (r) => (r.waktuPerangkat ? formatJamWIB(r.waktuPerangkat) : "—") },
  ];

  const statusLencana = tb.status === "terhubung"
    ? <StatusBadge nada="success" titikStatus>{tb.pengaturan.mode === "simulasi" ? "Timbangan: Simulasi" : "Timbangan Terhubung"}</StatusBadge>
    : tb.status === "menghubungkan" ? <StatusBadge nada="info" titikStatus>Menghubungkan…</StatusBadge>
    : <StatusBadge nada="warning" titikStatus>Timbangan Belum Terhubung</StatusBadge>;

  return (
    <>
      <PageHeader
        judul="Loket Penimbangan"
        deskripsi="Ketik nomor polisi, periksa berat, lalu pilih tujuan sampah."
        aksi={<Link href="/pengaturan-akun#timbangan" title="Cek koneksi timbangan" className="inline-flex items-center gap-2 rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2 hover:bg-pale-green">{statusLencana}<Icon name="settings" className="text-[18px]" /></Link>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 min-w-0 flex flex-col gap-4">
          <section className="bg-light-surface border border-light-outline-variant rounded-2xl p-4 sm:p-6 flex flex-col gap-5 shadow-sm" aria-label="Nomor polisi">
            <div>
              <label htmlFor="plat" className="block font-title text-title-md mb-3">Ketik nomor polisi</label>
              <div className="relative">
                <input ref={platRef} id="plat" value={plat} maxLength={20} disabled={menyimpan}
                  onChange={e => ketik(e.target.value.toUpperCase())}
                  onKeyDown={e => {
                    if (e.key !== "Enter" || e.repeat || e.nativeEvent.isComposing) return;
                    e.preventDefault();
                    if (armada) brutoRef.current?.focus();
                    else if (!mencari) void cari(plat, true);
                  }}
                  placeholder="AD 8421 XA" autoComplete="off" enterKeyHint="search" aria-describedby="bantuan-cari"
                  className="w-full h-14 pl-4 pr-12 rounded-xl border border-light-outline-variant bg-light-surface placeholder:text-light-outline focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 font-mono text-[22px] tracking-wider" />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-light-secondary pointer-events-none">
                  <Icon name={mencari ? "progress_activity" : armada ? "check_circle" : "search"} className={mencari ? "motion-safe:animate-spin" : "text-[24px]"} />
                </span>
              </div>
              <p id="bantuan-cari" role="status" className="text-body-sm text-light-on-surface-variant mt-2">
                {mencari ? "Mencari kendaraan…" : armada ? "Kendaraan ditemukan." : "Boleh tanpa spasi. Pencarian otomatis, atau tekan Enter untuk langsung mencari."}
              </p>
            </div>
            {tersimpan && (
              <Alert nada="success">
                <strong>Transaksi berhasil disimpan · {tersimpan.noTiket}</strong>
                <p className="mt-1 wrap-anywhere">{tersimpan.noPol} · {namaTujuan(tersimpan.tujuanNama)}</p>
                <p className="mt-1">Kotor {formatBerat(tersimpan.beratBrutoKg)} − kosong {formatBerat(tersimpan.beratKosongRefKg)} = <strong>netto {formatBerat(tersimpan.beratNettoKg)}</strong></p>
                <Link href={`/data-penimbangan/${tersimpan.id}`} className={buttonClass("secondary","mt-3")}><Icon name="receipt_long" />Detail & Cetak</Link>
              </Alert>
            )}
            {!armada && galat && <Alert nada="error">{galat}</Alert>}
            {kandidat?.length === 0 && (
              <Alert nada="warning">
                Kendaraan tidak ditemukan. Periksa kembali nomor polisi.
                <div className="mt-2"><Button icon="add" onClick={() => setTambah(true)}>Tambah Kendaraan</Button></div>
              </Alert>
            )}
            {tambah && (master.error ? (
              <Alert nada="error" aksi={<Button onClick={master.reload}>Coba lagi</Button>}>{master.error.message}</Alert>
            ) : (
              <FormArmada awal={null} platLoket={plat.trim()} master={master.data} onTutup={tutupTambah}
                onSimpan={a => { setTambah(false); pilih(a); }} />
            ))}
            {kandidat && kandidat.length > 0 && (
              <div className="flex flex-col gap-2">
                {kandidat.length > 1 && <Alert nada="info">Ada {kandidat.length} kendaraan yang cocok. Pilih yang sesuai.</Alert>}
                <ul className="flex flex-col divide-y divide-light-outline-variant border border-light-outline-variant rounded-lg overflow-hidden">
                  {kandidat.map((a) => (
                    <li key={a.id}>
                      <button type="button" onClick={() => pilih(a)} className="w-full text-left px-3.5 py-2.5 hover:bg-light-surface-container-low flex items-center justify-between gap-3">
                        <div className="min-w-0"><p className="font-mono text-mono-md">{a.noPol ?? "Tanpa plat"}</p><p className="font-body text-body-sm text-light-on-surface-variant break-words">{[a.kelompokNama, a.kecamatanNama, a.kelurahanAsal ?? a.namaRute, a.sopir].filter(Boolean).join(" · ")}</p></div>
                        <Icon name="chevron_right" className="text-[18px] text-light-on-surface-variant" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {armada && (
            <section className="bg-light-surface border border-light-outline-variant rounded-2xl shadow-sm p-4 sm:p-6 flex flex-col gap-5" aria-label="Data kendaraan">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <h2 className="font-title text-title-md text-light-on-surface">Data Kendaraan</h2>
                  <span className="font-mono text-2xl font-semibold tracking-wide text-deep-forest">{armada.noPol ?? armada.namaRute ?? "Tanpa plat"}</span>
                </div>
                <Button variant="secondary" icon="swap_horiz" disabled={menyimpan} onClick={reset} className="rounded-lg">Ganti Kendaraan</Button>
              </div>
              <div className="flex flex-wrap gap-2 empty:hidden">
                  {armada.status === "PERAWATAN" && <StatusBadge nada="warning">Perawatan</StatusBadge>}
                  {armada.perluVerifikasi && <StatusBadge nada="warning">Perlu verifikasi</StatusBadge>}
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5 border-t border-light-outline-variant pt-5">
                <Info ikon="location_on" l="Asal" v={[armada.kelurahanAsal ?? armada.namaRute, armada.kecamatanNama].filter(Boolean).join(", ")} />
                <Info ikon="schedule" l="Waktu Masuk" v={sekarang ? formatWaktuWIB(sekarang) : ""} />
                <Info ikon="person" l="Nama Sopir" v={armada.sopir} />
                <Info ikon="scale" l="Berat Kosong (tara)" v={armada.beratKosongKg ? formatBerat(armada.beratKosongKg) : "Belum terdata"} />
                <Info ikon="local_shipping" l="Jenis Kendaraan" v={armada.jenisNama} />
                <Info ikon="groups" l="Kelompok Armada" v={armada.kelompokNama} />
                <PratinjauTiket key={armada.id} armadaId={armada.id} />
              </dl>
              {!armada.beratKosongKg && <Alert nada="warning">Berat kosong kendaraan ini belum terdata. Anda akan diminta mengisinya saat menyimpan.</Alert>}
              {armada.perluVerifikasi && armada.catatanVerifikasi?.length ? <Alert nada="warning">Catatan verifikasi data: {armada.catatanVerifikasi.join("; ")}</Alert> : null}
            </section>
          )}
        </div>

        <div className="lg:col-span-5 min-w-0">
          <section className="rounded-2xl bg-light-surface shadow-sm border border-light-outline-variant overflow-hidden" aria-label="Penimbangan">
            <div className="bg-gradient-to-br from-deep-forest to-[#073b30] text-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="font-title text-title-md flex items-center gap-2"><Icon name="scale" />Penimbangan</h2>
                {!armada ? <span className="text-xs rounded-full bg-white/10 px-3 py-1">Menunggu kendaraan</span>
                  : otomatis ? <StatusBadge nada={!tb.segar ? "warning" : tb.bacaan?.stabil ? "success" : "info"} titikStatus>{!tb.segar ? "Menunggu data…" : tb.bacaan?.stabil ? "Stabil" : "Belum stabil"}</StatusBadge>
                  : <StatusBadge nada="warning">Input Manual</StatusBadge>}
              </div>
              <dl className="mt-6">
                <dt className="text-sm text-light-green"><span className="sr-only">= </span>Berat Netto</dt>
                <dd className={`mt-1 text-[clamp(2rem,3.6vw,3.25rem)] font-semibold leading-tight tracking-tight tabular-nums break-words ${netto !== null && netto <= 0 ? "text-red-200" : ""}`}>
                  {armada && netto !== null && (!otomatis || tb.segar) ? formatBerat(netto) : "— kg"}
                </dd>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/20 pt-4">
                  <div>
                    <dt className="text-xs text-white/80">Berat kotor</dt>
                    <dd className="mt-1 font-mono text-lg tabular-nums break-words">{armada && bruto !== null && (!otomatis || tb.segar) ? formatBerat(bruto) : "—"}</dd>
                  </div>
                  <div className="border-l border-white/20 pl-4">
                    <dt className="text-xs text-white/80">Berat kosong</dt>
                    <dd className="mt-1 font-mono text-lg tabular-nums">{tara ? formatBerat(tara) : armada ? "Belum ada" : "—"}</dd>
                  </div>
                </div>
              </dl>
            </div>
            <div className="p-4 sm:p-5 flex flex-col gap-4">
              {!armada ? (
                <p className="flex gap-3 items-start text-body-sm text-light-on-surface-variant">
                  <Icon name={otomatis ? "sensors" : "edit_note"} className="text-light-secondary text-[22px] shrink-0" />
                  {otomatis ? "Ketik nomor polisi untuk membaca berat kotor dari timbangan." : "Setelah kendaraan ditemukan, masukkan berat kotor dari indikator timbangan secara manual."}
                </p>
              ) : (
                <>
                  {!otomatis && (
                    <>
                      <div>
                        <label htmlFor="bruto" className="block text-label-md mb-2">Berat kotor (bruto)</label>
                        <div className="relative">
                          <input ref={brutoRef} id="bruto" aria-label="Berat kotor (kg)" inputMode="numeric" autoComplete="off" value={brutoManual}
                            onChange={(e) => setBrutoManual(e.target.value.replace(/[^0-9]/g, ""))}
                            onKeyDown={(e) => { if (e.key === "Enter" && !e.repeat && bisaSimpan) void simpan(); }}
                            placeholder="0" disabled={menyimpan}
                            className="h-14 w-full text-2xl font-semibold tabular-nums rounded-xl pl-4 pr-12 border border-light-outline-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20" />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-light-on-surface-variant">kg</span>
                        </div>
                      </div>
                      <Field label="Keterangan" wajib htmlFor="ket" galat={fg.keterangan}>
                        <Input id="ket" value={keterangan} disabled={menyimpan} placeholder="Alasan input manual" onChange={(e) => setKeterangan(e.target.value)} />
                      </Field>
                    </>
                  )}
                  <PilihTujuan key={versiTujuan} nilai={tujuan} pilih={setTujuan} sibuk={menyimpan} />
                  {petunjuk && <p role="status" className={`text-body-sm ${netto !== null && netto <= 0 ? "text-error" : "text-light-on-surface-variant"}`}>{petunjuk}</p>}
                  {galat && <Alert nada="error">{galat}</Alert>}
                  <Button icon="save" onClick={() => simpan()} loading={menyimpan} disabled={!bisaSimpan} className="h-12 rounded-xl">Simpan Transaksi</Button>
                  <div className="flex justify-center text-label-md text-light-secondary">
                    {tb.status === "terhubung"
                      ? <button type="button" disabled={menyimpan} onClick={() => setPaksaManual(!paksaManual)} className="hover:underline">{otomatis ? "Input berat secara manual" : "Pakai timbangan"}</button>
                      : <Link href="/pengaturan-akun#timbangan" className="flex items-center gap-2 hover:underline"><Icon name="usb" />Cek koneksi timbangan</Link>}
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </div>

      <section className="bg-light-surface border border-light-outline-variant rounded-2xl shadow-sm overflow-hidden" aria-label="Transaksi hari ini">
        <header className="px-5 py-4 border-b border-light-outline-variant flex flex-wrap gap-2 items-center">
          <h2 className="font-title text-title-md text-light-on-surface">Transaksi Hari Ini</h2>
          <span className="font-label text-label-sm text-light-on-surface-variant">{hariIni.data ? `${hariIni.data.total} ritase` : ""}</span>
          <Link href="/data-penimbangan" className="ml-auto text-label-md text-light-secondary hover:underline inline-flex items-center gap-1">Lihat semua <Icon name="arrow_forward" /></Link>
        </header>
        <DataTable kosong={<p className="py-7 text-center text-body-sm text-light-on-surface-variant">Belum ada transaksi hari ini. Hasil timbang yang disimpan akan tampil di sini.</p>} kolom={kolom} baris={hariIni.data?.items} rowKey={(r) => r.id} loading={hariIni.loading} error={hariIni.error?.message} onRetry={hariIni.reload} />
      </section>

      {/* Popup: berat kosong belum terdata */}
      {draf && <Modal buka onTutup={() => setDraf(null)} judul="Penimbangan belum selesai">
        <p className="mb-4">{draf.plat} · {draf.bruto === null ? "Belum ditimbang" : formatBerat(draf.bruto)} · {draf.tujuan ?? "Belum memilih tujuan"}</p>
        <p>Periksa kembali kendaraan, berat dan tujuan sebelum menyimpan tiket.</p>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDraf(null)}>Abaikan</Button>
          <Button onClick={() => { ketik(draf.plat); setDraf(null); }}>Lanjutkan penimbangan</Button>
        </div>
      </Modal>}
      <Modal buka={taraModal} onTutup={batalTara} judul="Berat kosong belum terdata" deskripsi="Berat netto dihitung dari berat kotor dikurangi berat kosong kendaraan." lebar="max-w-md">
        <div className="flex flex-col gap-4">
          <Alert nada="warning">Kendaraan <b className="font-mono">{armada?.noPol ?? "tanpa plat"}</b> belum memiliki data berat kosong. Masukkan berat kosong (kg) untuk melanjutkan.</Alert>
          <Field label="Berat Kosong (kg)" wajib htmlFor="tara" galat={fg.beratKosongKg}><Input id="tara" inputMode="numeric" autoFocus value={taraInput} onChange={(e) => setTaraInput(e.target.value.replace(/[^\d]/g, ""))} className="font-mono text-mono-md" /></Field>
          {taraInput && <p role="status" className="text-body-sm">{petunjuk ?? (netto !== null && `Berat netto: ${formatBerat(netto)}`)}</p>}
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={simpanTara} onChange={(e) => setSimpanTara(e.target.checked)} className="w-4 h-4 accent-light-secondary" /><span className="font-body text-body-sm">Simpan ke data kendaraan (berlaku untuk penimbangan berikutnya)</span></label>
          {galat && <Alert nada="error">{galat}</Alert>}
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={batalTara}>Batal</Button>
            <Button icon="save" loading={menyimpan} disabled={!bisaSimpan || !taraInput || Number(taraInput) <= 0} onClick={() => simpan({ taraBaru: Number(taraInput) })}>Lanjutkan Simpan</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog buka={!!peringatan} onTutup={() => setPeringatan(null)} judul="Berat netto tidak biasa" labelKonfirmasi="Ya, Simpan" loading={menyimpan}
        pesan={<div className="flex flex-col gap-2"><p>{peringatan}</p><p className="text-light-on-surface-variant">Pastikan angka sudah benar. Lanjutkan menyimpan?</p></div>}
        onKonfirmasi={() => simpan({ konfirmasi: true, taraBaru: !armada?.beratKosongKg && taraInput ? Number(taraInput) : undefined })} />
    </>
  );
}
