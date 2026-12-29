"use client";
import { namaTujuan } from "@/lib/tujuan";
import Link from "next/link";
import { use, useState } from "react";
import { Alert } from "@/components/Alert";
import { Button } from "@/components/Button";
import { Field, Input, Textarea } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { ConfirmDialog, Modal } from "@/components/Modal";
import { PageHeader } from "@/components/PageHeader";
import { badgeStatusTransaksi, badgeSumber, StatusBadge } from "@/components/StatusBadge";
import { ApiError, apiFetch } from "@/lib/api";
import { formatBerat, formatTanggalStr, formatWaktuWIB } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { TrxRow } from "@/components/TransaksiTable";

type Detail = TrxRow & {
  beratBrutoKg: number | null;
  auditId: string; jenisNama: string | null; beratKosongRefKg: number | null; alasanManual: string | null; waktuServer: string; perangkatKode: string | null; perangkatNama: string | null;
  koreksi: { id: string; beratLamaKg: number; beratBaruKg: number; alasan: string; dikoreksiOleh: string; waktu: string }[];
  statusAudit: "TERARSIP" | "TERKOREKSI";
};

const Baris = ({ l, children }: { l: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-0.5"><dt className="font-label text-label-sm text-light-on-surface-variant">{l}</dt><dd className="font-body text-body-md text-light-on-surface">{children || "—"}</dd></div>
);

export default function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: t, error, loading, reload } = useApi<Detail>(`/api/transaksi/${id}`);
  const [modal, setModal] = useState(false);
  const [baru, setBaru] = useState("");
  const [alasan, setAlasan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [fg, setFg] = useState<Record<string, string>>({});
  const [peringatan, setPeringatan] = useState<string | null>(null);
  const [proses, setProses] = useState(false);

  async function koreksi(konfirmasi: boolean) {
    setProses(true); setGalat(null); setFg({});
    try {
      await apiFetch(`/api/transaksi/${id}/koreksi`, { method: "POST", json: { beratBaruKg: baru, alasan, konfirmasiPeringatan: konfirmasi } });
      setModal(false); setPeringatan(null); setBaru(""); setAlasan(""); await reload();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "NETTO_TIDAK_WAJAR") setPeringatan(err.message);
        else { setGalat(err.message); setFg(err.details?.fields ?? (err.details?.field ? { [err.details.field]: err.message } : {})); }
      } else setGalat("Gagal menyimpan koreksi.");
    } finally { setProses(false); }
  }

  if (error) return <Alert nada="error" aksi={<Link href="/data-penimbangan" className="underline">Kembali ke daftar</Link>}>{error.status === 404 ? "Transaksi tidak ditemukan." : error.message}</Alert>;
  if (loading && !t) return <div className="h-64 rounded-lg bg-light-surface-container animate-pulse" />;
  if (!t) return null;

  return (
    <>
      {process.env.SITIMBANG_DESKTOP === "true" && (
        <section className="thermal-ticket hidden">
          <h2>TPA PUTRI CEMPO</h2>
          <p>DLH Kota Surakarta · Tiket timbang</p>
          <p>{t.noTiket}</p>
          <hr />
          <p>{t.waktuPerangkat ? formatWaktuWIB(t.waktuPerangkat) : formatTanggalStr(t.tanggal)}</p>
          <p>Kendaraan {t.noPol ?? "Tanpa plat"}</p>
          <p>{t.kelompokNama} · {namaTujuan(t.tujuanNama)}</p>
          <hr />
          <p>Bruto {t.beratBrutoKg === null ? "—" : formatBerat(t.beratBrutoKg)}</p>
          <p>Tara {t.beratKosongRefKg === null ? "—" : formatBerat(t.beratKosongRefKg)}</p>
          <strong>Netto {formatBerat(t.beratNettoKg)}</strong>
          {t.terkoreksi && <p>Netto terkoreksi</p>}
          <hr />
          <p>Operator {t.operatorNama} · {t.sumber}</p>
        </section>
      )}
      <PageHeader
        judul={`Tiket ${t.noTiket}`}
        deskripsi={`${formatTanggalStr(t.tanggal)} · Ritase ke-${t.ritaseKe}`}
        lencana={t.terkoreksi ? <StatusBadge nada="warning">Terkoreksi</StatusBadge> : <StatusBadge nada="success">Terarsip</StatusBadge>}
        aksi={
          <>
            <Link href="/data-penimbangan" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low"><Icon name="arrow_back" /><span className="font-label text-label-lg">Kembali</span></Link>
            <Button variant="secondary" icon="print" onClick={() => window.print()}>Cetak Tiket</Button>
            <Button icon="edit" onClick={() => setModal(true)}>Koreksi Netto</Button>
          </>
        }
      />
      <div className="hidden print:block font-label text-label-sm">UPTD TPA Putri Cempo · Dinas Lingkungan Hidup Kota Surakarta — Tiket Timbang</div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-5">
          <div className="rounded-lg bg-pale-green border border-light-green p-5 flex flex-col items-center">
            <span className="font-label text-label-sm text-light-on-surface-variant">Berat Netto</span>
            <span className="font-display text-display-lg text-deep-forest tabular-nums">{formatBerat(t.beratNettoKg)}</span>
            {t.beratBrutoKg && t.beratKosongRefKg ? <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">Berat kotor {formatBerat(t.beratBrutoKg)} − berat kosong {formatBerat(t.beratKosongRefKg)}{t.terkoreksi ? " (netto telah dikoreksi)" : ""}</span> : null}
          </div>
          <dl className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Baris l="No. Polisi">{t.noPol ?? "Tanpa plat"}</Baris>
            <Baris l="Tujuan sampah">{namaTujuan(t.tujuanNama)}</Baris>
            <Baris l="Sopir">{t.sopir}</Baris>
            <Baris l="Jenis Kendaraan">{t.jenisNama}</Baris>
            <Baris l="Kelompok Armada">{t.kelompokNama}</Baris>
            <Baris l="Kecamatan">{t.kecamatanNama}</Baris>
            <Baris l="Kelurahan / Rute">{t.kelurahanAsal}</Baris>
            <Baris l="Sumber">{badgeSumber(t.sumber)}</Baris>
            <Baris l="Status">{badgeStatusTransaksi(t.status)}</Baris>
            <Baris l="Operator">{t.operatorNama}</Baris>
            <Baris l="Berat Kotor">{t.beratBrutoKg ? formatBerat(t.beratBrutoKg) : null}</Baris>
            <Baris l="Berat Kosong">{t.beratKosongRefKg ? formatBerat(t.beratKosongRefKg) : null}</Baris>
            <Baris l="Waktu Perangkat">{t.waktuPerangkat ? formatWaktuWIB(t.waktuPerangkat) : null}</Baris>
            <Baris l="Waktu Server">{formatWaktuWIB(t.waktuServer)}</Baris>
            <Baris l="Perangkat">{t.perangkatNama ? `${t.perangkatNama} (${t.perangkatKode})` : "—"}</Baris>
            <Baris l="ID Audit"><span className="font-mono text-mono-md">{t.auditId}</span></Baris>
          </dl>
          {t.alasanManual && <Alert nada="info">Dicatat manual. Keterangan: {t.alasanManual}</Alert>}
        </section>

        <section className="bg-light-surface border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <h2 className="font-title text-title-md text-light-on-surface">Jejak Audit Koreksi</h2>
          {t.koreksi.length === 0 ? <p className="font-body text-body-sm text-light-on-surface-variant">Belum pernah dikoreksi. Berat netto masih sesuai pencatatan awal.</p> : (
            <ol className="flex flex-col gap-4">
              {t.koreksi.map((k) => (
                <li key={k.id} className="border-l-2 border-warning pl-3 flex flex-col gap-0.5">
                  <span className="font-label text-label-md text-light-on-surface tabular-nums">{formatBerat(k.beratLamaKg)} → {formatBerat(k.beratBaruKg)}</span>
                  <span className="font-body text-body-sm text-light-on-surface">{k.alasan}</span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">{k.dikoreksiOleh} · {formatWaktuWIB(k.waktu)}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="font-body text-body-sm text-light-on-surface-variant">Transaksi tidak dapat dihapus; perubahan hanya melalui koreksi yang tercatat.</p>
        </section>
      </div>

      <Modal buka={modal} onTutup={() => setModal(false)} judul="Koreksi Berat Netto" deskripsi={`Berat saat ini ${formatBerat(t.beratNettoKg)}. Koreksi tercatat pada jejak audit.`}>
        <div className="flex flex-col gap-4">
          <Field label="Berat Netto Baru (kg)" wajib htmlFor="kb" galat={fg.beratBaruKg}><Input id="kb" inputMode="numeric" value={baru} onChange={(e) => setBaru(e.target.value.replace(/[^\d.]/g, ""))} className="font-mono text-mono-md" /></Field>
          <Field label="Alasan Koreksi" wajib htmlFor="ka" galat={fg.alasan}><Textarea id="ka" rows={3} value={alasan} onChange={(e) => setAlasan(e.target.value)} /></Field>
          {galat && <Alert nada="error">{galat}</Alert>}
          <div className="flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setModal(false)}>Batal</Button>
            <Button icon="save" loading={proses} disabled={!baru || alasan.trim().length < 3} onClick={() => koreksi(false)}>Simpan Koreksi</Button>
          </div>
        </div>
      </Modal>
      <ConfirmDialog buka={!!peringatan} onTutup={() => setPeringatan(null)} judul="Berat netto tidak biasa" labelKonfirmasi="Ya, Simpan Koreksi" loading={proses} pesan={peringatan} onKonfirmasi={() => koreksi(true)} />
    </>
  );
}
