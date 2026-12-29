"use client";
import { useState } from "react";
import { useApi } from "@/lib/use-api";
import { apiFetch } from "@/lib/api";
import { Button } from "./Button";
import { Alert } from "./Alert";
const endpoint = "/api/desktop/perangkat";
type Loket = { id: string; nama: string; aktif: boolean; lastSeen: string };
export function PerangkatDesktop() {
  const { data, error, reload } = useApi<{ items: Loket[] }>(endpoint);
  const [pesan, setPesan] = useState("");
  async function ubah(d: Loket) {
    if (
      d.aktif &&
      !confirm(
        "Tangguhkan sinkronisasi dan login online loket ini? Data lokal tetap tersimpan. Akses offline baru dihentikan saat terhubung kembali atau masa akses berakhir.",
      )
    )
      return;
    try {
      await apiFetch(endpoint, {
        method: "PATCH",
        json: { id: d.id, aktif: !d.aktif },
      });
      setPesan("");
      reload();
    } catch {
      setPesan("Gagal mengubah izin perangkat.");
    }
  }
  return (
    <section className="rounded-lg p-5 border border-light-outline-variant bg-light-surface">
      <h2 className="font-title text-title-md">Perangkat loket desktop</h2>
      {(error || pesan) && (
        <Alert nada="error">{pesan || error?.message}</Alert>
      )}
      {data?.items.length === 0 && (
        <p className="mt-2 text-sm">Belum ada perangkat terdaftar.</p>
      )}
      {data?.items.map((d) => (
        <div
          key={d.id}
          className="flex justify-between items-center gap-3 py-3 border-b border-light-outline-variant"
        >
          <div>
            <b>
              L{d.id.replaceAll("-", "").slice(0, 12).toUpperCase()} · {d.nama}
            </b>
            <p className="text-sm">
              {d.aktif ? "Aktif" : "Ditangguhkan"} · Terakhir terhubung{" "}
              {new Date(d.lastSeen).toLocaleString("id-ID", {
                timeZone: "Asia/Jakarta",
              })}{" "}
              WIB
            </p>
          </div>
          <Button variant="secondary" onClick={() => ubah(d)}>
            {d.aktif ? "Tangguhkan" : "Aktifkan"}
          </Button>
        </div>
      ))}
    </section>
  );
}
