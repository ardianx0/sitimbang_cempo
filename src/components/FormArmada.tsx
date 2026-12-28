"use client";
import { useCallback, useState } from "react";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Field, Input, Select } from "./Field";
import { Modal } from "./Modal";
import { ApiError, apiFetch } from "@/lib/api";
import type { Master } from "@/lib/use-api";
import type { ArmadaDetail } from "@/server/services/armada";

const KOSONG = { kelompokId: "", kecamatanId: "", jenisId: "", noPol: "", namaRute: "", kelurahanAsal: "", sopir: "", alamatAsal: "", beratKosongKg: "", status: "AKTIF", keterangan: "" };

export function FormArmada({ awal, master, onTutup, onSimpan, platLoket }: { platLoket?: string; awal: ArmadaDetail | null; master: Master | null; onTutup: () => void; onSimpan: (armada: ArmadaDetail) => void }) {
  const [v, setV] = useState(awal ? {
    kelompokId: String(awal.kelompokId), kecamatanId: awal.kecamatanId ? String(awal.kecamatanId) : "", jenisId: awal.jenisId ? String(awal.jenisId) : "", noPol: awal.noPol ?? "", namaRute: awal.namaRute ?? "",
    kelurahanAsal: awal.kelurahanAsal ?? "", sopir: awal.sopir ?? "", alamatAsal: awal.alamatAsal ?? "", beratKosongKg: awal.beratKosongKg ? String(awal.beratKosongKg) : "", status: awal.status, keterangan: awal.keterangan ?? "",
  } : { ...KOSONG, noPol: platLoket ?? "" });
  const [fg, setFg] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const tutup = useCallback(() => { if (!loading) onTutup(); }, [loading, onTutup]);
  const u = (k: keyof typeof KOSONG) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  async function simpan() {
    setLoading(true); setGalat(null); setFg({});
    try {
      const armada = await apiFetch<ArmadaDetail>(awal ? `/api/armada/${awal.id}` : "/api/armada", { method: awal ? "PATCH" : "POST", json: { ...v, noPol: v.noPol.trim().toUpperCase() } });
      onSimpan(armada);
    } catch (e) {
      if (e instanceof ApiError) { setGalat(e.message); setFg(e.details?.fields ?? (e.details?.field ? { [e.details.field]: e.message } : {})); } else setGalat("Gagal menyimpan.");
      setLoading(false);
    }
  }

  return (
    <Modal buka onTutup={tutup} judul={awal ? "Ubah Kendaraan" : "Tambah Kendaraan"} deskripsi={platLoket ? "Lengkapi data kendaraan untuk melanjutkan penimbangan." : "Nomor polisi dan berat kosong boleh dikosongkan (mis. armada tanpa plat)."} lebar="max-w-2xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="Nomor Polisi" htmlFor="f-pol" galat={fg.noPol}><Input id="f-pol" readOnly={!!platLoket} value={v.noPol} onChange={u("noPol")} className="font-mono text-mono-md" placeholder="AD 8421 XA" /></Field>
        <Field label="Kelompok Armada" wajib htmlFor="f-klp" galat={fg.kelompokId}>
          <Select id="f-klp" value={v.kelompokId} onChange={u("kelompokId")}><option value="">Pilih kelompok…</option>{master?.kelompok.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}</Select>
        </Field>
        <Field label="Kecamatan" htmlFor="f-kec"><Select id="f-kec" value={v.kecamatanId} onChange={u("kecamatanId")}><option value="">— Tidak ada —</option>{master?.kecamatan.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}</Select></Field>
        <Field label="Jenis Kendaraan" htmlFor="f-jns"><Select id="f-jns" value={v.jenisId} onChange={u("jenisId")}><option value="">— Tidak diketahui —</option>{master?.jenis.map((k) => <option key={k.id} value={k.id}>{k.nama}</option>)}</Select></Field>
        <Field label="Kelurahan Asal" htmlFor="f-kel"><Input id="f-kel" value={v.kelurahanAsal} onChange={u("kelurahanAsal")} /></Field>
        <Field label="Nama Rute" htmlFor="f-rute"><Input id="f-rute" value={v.namaRute} onChange={u("namaRute")} /></Field>
        <Field label="Sopir" htmlFor="f-sop"><Input id="f-sop" value={v.sopir} onChange={u("sopir")} /></Field>
        <Field label="Berat Kosong Acuan (kg)" htmlFor="f-bk" galat={fg.beratKosongKg} bantuan="Digunakan untuk menghitung berat netto."><Input id="f-bk" inputMode="numeric" value={v.beratKosongKg} onChange={u("beratKosongKg")} /></Field>
        <Field label="Alamat Asal" htmlFor="f-alm"><Input id="f-alm" value={v.alamatAsal} onChange={u("alamatAsal")} /></Field>
        <Field label="Status" htmlFor="f-st"><Select id="f-st" value={v.status} onChange={u("status")}><option value="AKTIF">Aktif</option><option value="PERAWATAN">Perawatan</option></Select></Field>
        <div className="sm:col-span-2"><Field label="Keterangan" htmlFor="f-ket"><Input id="f-ket" value={v.keterangan} onChange={u("keterangan")} /></Field></div>
      </div>
      {galat && <div className="mt-4"><Alert nada="error">{galat}</Alert></div>}
      <div className="flex justify-end gap-2.5 mt-5">
        <Button variant="secondary" disabled={loading} onClick={onTutup}>Batal</Button>
        <Button icon="save" loading={loading} disabled={!v.kelompokId} onClick={simpan}>Simpan</Button>
      </div>
    </Modal>
  );
}
