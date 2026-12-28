"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import type { artikel } from "@/server/db/schema";
import { kelola } from "./actions";

type Artikel = typeof artikel.$inferSelect;
const tombol =
  "rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50";
const utama = tombol + " bg-light-primary text-white hover:bg-light-secondary";
const bidang =
  "block w-full rounded-lg border border-slate-300 p-3 mt-2 font-normal";

export function Editor({ daftar }: { daftar: Artikel[] }) {
  const [edit, buka] = useState<Artikel | "baru" | null>(null);
  const [pesan, beriPesan] = useState("");
  const [sibuk, mulai] = useTransition();
  const item = edit === "baru" ? null : edit;

  function kirim(id: number | null, form: FormData) {
    beriPesan("");
    mulai(async () => {
      try {
        const galat = await kelola(id, form);
        if (galat) return beriPesan(galat);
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
            className="grid gap-5 rounded-xl bg-white p-5 font-medium"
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
            <label>
              Status
              <select
                name="status"
                className={bidang}
                defaultValue={item?.terbitPada ? "terbit" : "draf"}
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
          {!daftar.length && <p>Belum ada artikel.</p>}
          {daftar.map((a) => (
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
                <h2 className="font-semibold wrap-anywhere">{a.judul}</h2>
              </div>
              <button
                className={tombol + " bg-pale-green"}
                disabled={sibuk}
                onClick={() => {
                  buka(a);
                  beriPesan("");
                }}
              >
                Edit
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
        </>
      )}
    </section>
  );
}
