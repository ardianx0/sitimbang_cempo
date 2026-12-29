"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch, ApiError } from "./api";

export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState<boolean>(!!url);
  const seq = useRef(0);

  const muat = useCallback(async () => {
    if (!url) return;
    const my = ++seq.current;
    setLoading(true);
    try {
      const d = await apiFetch<T>(url);
      if (my === seq.current) {
        setData(d);
        setError(null);
      }
    } catch (e) {
      if (my === seq.current) setError(e instanceof ApiError ? e : new ApiError("KESALAHAN", "Gagal memuat data.", 0));
    } finally {
      if (my === seq.current) setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    // Memuat data dari API (sistem eksternal) saat URL berubah — pola fetch-on-mount yang disengaja.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void muat();
    if (process.env.SITIMBANG_DESKTOP !== "true") return;
    const refresh = () => { if (url !== "/api/akun") void muat(); };
    window.addEventListener("loket-synced", refresh);
    return () => window.removeEventListener("loket-synced", refresh);
  }, [muat, url]);

  return { data, error, loading, reload: muat };
}

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export type Master = {
  kecamatan: { id: number; nama: string }[];
  kelompok: { id: number; kode: string; nama: string; tipe: string; aktif: boolean }[];
  jenis: { id: number; kode: string; nama: string; beratKosongStandarKg: number | null }[];
};
