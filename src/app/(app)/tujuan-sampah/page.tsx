"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Field, Input } from "@/components/Field";
import { apiFetch, ApiError } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import type { DataTujuan } from "@/lib/tujuan";

export default function TujuanSampahPage() {
  const { data, error, loading, reload } = useApi<DataTujuan[]>(
    "/api/tujuan-sampah?semua=1",
  );
  const [form, buka] = useState<DataTujuan | "baru" | null>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const edit = form === "baru" ? null : form;
  const tutup = () => {
    if (!sibuk) {
      buka(null);
      setGalat("");
    }
  };
  async function kirim(json: object) {
    if (sibuk) return;
    setSibuk(true);
    setGalat("");
    try {
      await apiFetch("/api/tujuan-sampah", { method: "POST", json });
      buka(null);
      await reload();
    } catch (e) {
      setGalat(
        e instanceof ApiError
          ? (e.details?.fields?.nama ?? e.message)
          : "Gagal menyimpan tujuan.",
      );
    } finally {
      setSibuk(false);
    }
  }
  return (
    <>
      <PageHeader
        judul="Tujuan Sampah"
        deskripsi="Tujuan aktif tersedia di loket dan input manual. Menonaktifkan tujuan tetap mempertahankan riwayat penimbangan."
        aksi={
          <Button
            icon="add"
            disabled={sibuk || !data}
            onClick={() => {
              setGalat("");
              buka("baru");
            }}
          >
            Tambah tujuan
          </Button>
        }
      />
      {loading && <p role="status">Memuat tujuan…</p>}
      {error && (
        <p role="alert">
          {error.message}{" "}
          <Button variant="ghost" onClick={reload}>
            Coba lagi
          </Button>
        </p>
      )}
      {!form && galat && (
        <p role="alert" className="text-error">
          {galat}
        </p>
      )}
      <ul className="divide-y divide-light-outline-variant rounded-xl border border-light-outline-variant bg-light-surface">
        {data?.map((t) => (
          <li key={t.kode} className="flex flex-wrap items-center gap-4 p-5">
            <div className="flex-1 min-w-48 wrap-anywhere">
              <div className="flex items-center flex-wrap gap-3">
                <h2 className="font-semibold">{t.nama}</h2>
                <StatusBadge nada={t.aktif ? "success" : "warning"}>
                  {t.aktif ? "Aktif" : "Nonaktif"}
                </StatusBadge>
              </div>
              {t.keterangan && (
                <p className="mt-1 text-sm text-light-on-surface-variant">
                  {t.keterangan}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={sibuk}
                onClick={() => {
                  setGalat("");
                  buka(t);
                }}
              >
                Edit
              </Button>
              <Button
                variant="ghost"
                disabled={sibuk}
                onClick={() => {
                  if (
                    t.aktif &&
                    !confirm(`Nonaktifkan ${t.nama} untuk transaksi baru?`)
                  )
                    return;
                  void kirim({ aksi: "status", kode: t.kode, aktif: !t.aktif });
                }}
              >
                {t.aktif ? "Nonaktifkan" : "Aktifkan"}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <Modal
        buka={!!form}
        onTutup={tutup}
        judul={edit ? "Edit tujuan" : "Tambah tujuan"}
        deskripsi="Nama tujuan ditampilkan di dashboard dan analitik publik. Nama pada tiket lama tetap sama."
      >
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void kirim({
              aksi: edit ? "edit" : "tambah",
              kode: edit?.kode,
              nama: f.get("nama"),
              keterangan: f.get("keterangan"),
            });
          }}
        >
          <Field label="Nama tujuan" wajib htmlFor="nama-tujuan">
            <Input
              id="nama-tujuan"
              name="nama"
              maxLength={60}
              required
              defaultValue={edit?.nama}
              placeholder="Misalnya, Pengomposan"
            />
          </Field>
          <Field label="Keterangan" htmlFor="ket-tujuan">
            <Input
              id="ket-tujuan"
              name="keterangan"
              maxLength={120}
              defaultValue={edit?.keterangan ?? ""}
              placeholder="Petunjuk singkat untuk petugas"
            />
          </Field>
          {galat && (
            <p className="text-error" role="alert">
              {galat}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={tutup} disabled={sibuk}>
              Batal
            </Button>
            <Button type="submit" loading={sibuk}>
              Simpan tujuan
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
