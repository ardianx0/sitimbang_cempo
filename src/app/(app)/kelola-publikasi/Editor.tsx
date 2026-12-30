"use client";

import { useState, useTransition } from "react";
import { dokumenPublik } from "@/lib/dokumen-publik";
import { LampiranArtikel } from "@/components/LampiranArtikel";
import Link from "next/link";
import type { artikel } from "@/server/db/schema";
import { bacaUntukEdit, kelola } from "./actions";

type Artikel = typeof artikel.$inferSelect;
const tombol =
  "rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50";
const utama = tombol + " bg-light-primary text-white hover:bg-light-secondary";
const bidang =
  "block w-full rounded-lg border border-slate-300 p-3 mt-2 font-normal";

function PilihLampiran({ awal }: { awal: string | null }) {
  const [file, pilih] = useState(awal ?? "");
  return (
    <div className="space-y-2 min-w-0">
      <label>
        Lampiran PDF
        <select
          name="lampiran"
          value={file}
          onChange={(e) => pilih(e.target.value)}
          className={bidang}
        >
          <option value="">Tanpa lampiran</option>
          {dokumenPublik.map((d) => (
            <option key={d.file} value={d.file}>
              {d.nama}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-light-on-surface-variant">
        Pilih dokumen publik dari Neon. Melepas lampiran tidak menghapus berkas
        asli.
      </p>
      <LampiranArtikel file={file} />
    </div>
  );
}

export function Editor({ daftar }: { daftar: Omit<Artikel, "isi">[] }) {
  const [edit, buka] = useState<Artikel | "baru" | null>(null);
  const [pesan, beriPesan] = useState("");
  const [sibuk, mulai] = useTransition();
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState("");
  const [batas, setBatas] = useState(10);
  const [memuat, setMemuat] = useState<number | null>(null);
  const kata = cari.trim().toLowerCase();
  const hasil = daftar.filter(
    (a) =>
      (!status || (a.terbitPada ? "terbit" : "draf") === status) &&
      [
        a.judul,
        a.ringkasan,
        dokumenPublik.find((d) => d.file === a.lampiran)?.nama,
      ]
        .join(" ")
        .toLowerCase()
        .includes(kata),
  );
  const item = edit === "baru" ? null : edit;

  function mulaiEdit(id: number) {
    beriPesan("");
    setMemuat(id);
    mulai(async () => {
      try {
        const data = await bacaUntukEdit(id);
        if (data) buka(data);
        else beriPesan("Artikel tidak tersedia. Muat ulang daftar.");
      } catch {
        beriPesan("Gagal memuat artikel. Silakan coba lagi.");
      } finally {
        setMemuat(null);
      }
    });
  }

  function kirim(id: number | null, form: FormData) {
    beriPesan("");
    mulai(async () => {
      try {
        const galat = await kelola(id, form);
        if (galat) return beriPesan(galat);
        setCari("");
        setStatus("");
        buka(null);
        beriPesan(form.has("aksi") ? "Artikel dihapus." : "Artikel disimpan.");
      } catch {
        beriPesan("Gagal menghubungi server. Silakan coba lagi.");
      }
    });
  }

  return (
    <section className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-2xl font-bold">
          {edit
            ? item
              ? "Edit artikel"
              : "Tambah artikel"
            : "Kelola Publikasi"}
        </h1>
        <Link
          className="text-light-secondary underline"
          prefetch={false}
          target="_blank"
          href="/publikasi"
        >
          Lihat halaman publik
        </Link>
      </div>
      {pesan && (
        <p role="status" className="rounded-lg bg-white p-3">
          {pesan}
        </p>
      )}
      {edit ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            kirim(item?.id ?? null, new FormData(e.currentTarget));
          }}
        >
          <fieldset
            disabled={sibuk}
            className="grid min-w-0 gap-5 rounded-xl bg-white p-5 font-medium"
          >
            <label>
              Judul
              <input
                className={bidang}
                required
                maxLength={160}
                name="judul"
                defaultValue={item?.judul}
              />
            </label>
            <label>
              Ringkasan
              <textarea
                className={bidang}
                required
                maxLength={350}
                rows={3}
                name="ringkasan"
                defaultValue={item?.ringkasan}
              />
            </label>
            <label>
              Isi artikel
              <textarea
                className={bidang}
                required
                maxLength={50000}
                rows={12}
                name="isi"
                defaultValue={item?.isi}
              />
            </label>
            <PilihLampiran awal={item?.lampiran ?? null} />
            <label>
              Status
              <select
                name="status"
                className={bidang}
                defaultValue={item && !item.terbitPada ? "draf" : "terbit"}
              >
                <option value="draf">Draf · hanya admin</option>
                <option value="terbit">Terbit · dapat dibaca publik</option>
              </select>
            </label>
            <div>
              <button className={utama}>
                {sibuk ? "Menyimpan…" : "Simpan artikel"}
              </button>
              <button
                className={tombol}
                type="button"
                onClick={() => {
                  buka(null);
                  beriPesan("");
                }}
              >
                Batal
              </button>
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          <button
            className={utama}
            disabled={sibuk}
            onClick={() => {
              buka("baru");
              beriPesan("");
            }}
          >
            + Tambah artikel
          </button>
          <div className="flex flex-wrap gap-3 items-center">
            <input
              type="search"
              aria-label="Cari artikel"
              placeholder="Cari judul, ringkasan, atau dokumen"
              value={cari}
              onChange={(e) => {
                setCari(e.target.value);
                setBatas(10);
              }}
              className="min-w-0 flex-1 basis-64 rounded-lg border border-slate-300 bg-white p-3 text-sm"
            />
            <select
              aria-label="Filter status"
              className="rounded-lg border border-slate-300 bg-white p-3 text-sm"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setBatas(10);
              }}
            >
              <option value="">Semua status</option>
              <option value="draf">Draf</option>
              <option value="terbit">Terbit</option>
            </select>
            <span className="text-sm">{hasil.length} artikel</span>
          </div>
          {!hasil.length && (
            <p>
              {daftar.length
                ? "Tidak ada artikel yang sesuai."
                : "Belum ada artikel."}
            </p>
          )}
          {hasil.slice(0, batas).map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap gap-3 items-center rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex-1 min-w-40">
                <span className="text-sm text-light-secondary">
                  {a.terbitPada ? "Terbit" : "Draf"} ·{" "}
                  {a.diperbarui.toLocaleDateString("id-ID", {
                    timeZone: "Asia/Jakarta",
                  })}
                </span>
                <h2 className="font-semibold wrap-anywhere mt-1">{a.judul}</h2>
                <p className="mt-1 mb-3 line-clamp-2 text-sm text-light-on-surface-variant wrap-anywhere">
                  {a.ringkasan}
                </p>
                <LampiranArtikel file={a.lampiran} />
                {a.terbitPada && (
                  <Link
                    href={`/publikasi/${a.id}`}
                    prefetch={false}
                    target="_blank"
                    className="block mt-2 text-sm text-light-secondary underline"
                  >
                    Lihat artikel
                  </Link>
                )}
              </div>
              <button
                className={tombol + " bg-pale-green"}
                disabled={sibuk}
                onClick={() => mulaiEdit(a.id)}
              >
                {memuat === a.id ? "Memuat…" : "Edit"}
              </button>
              <button
                className={tombol + " text-red-700"}
                disabled={sibuk}
                onClick={() => {
                  if (!confirm(`Hapus permanen artikel “${a.judul}”?`)) return;
                  const form = new FormData();
                  form.set("aksi", "hapus");
                  kirim(a.id, form);
                }}
              >
                Hapus
              </button>
            </div>
          ))}
          {hasil.length > batas && (
            <button className={tombol} onClick={() => setBatas(batas + 10)}>
              Tampilkan lebih banyak
            </button>
          )}
        </>
      )}
    </section>
  );
}
