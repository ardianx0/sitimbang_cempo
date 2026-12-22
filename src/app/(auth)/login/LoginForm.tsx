"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { Alert } from "@/components/Alert";
import { apiFetch, ApiError } from "@/lib/api";

export default function LoginForm({ pesan }: { pesan: string | null }) {
  const router = useRouter();
  const [lihat, setLihat] = useState(false);
  const [ingat, setIngat] = useState(false);
  const [galat, setGalat] = useState<string | null>(pesan);
  const [loading, setLoading] = useState(false);

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    const form = new FormData(e.currentTarget);
    const username = String(form.get("username") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (!username || !password) {
      const field = username ? "password" : "username";
      setGalat(username ? "Kata sandi wajib diisi." : "Nama pengguna wajib diisi.");
      e.currentTarget.querySelector<HTMLInputElement>(`#${field}`)?.focus();
      return;
    }
    setGalat(null);
    setLoading(true);
    try {
      await apiFetch("/api/auth/login", { method: "POST", json: { username, password, ingat } });
      // Pastikan browser mengirim kembali cookie sebelum meninggalkan formulir.
      const sesi = await fetch("/api/auth/me", { cache: "no-store" });
      if (!sesi.ok) {
        setGalat(sesi.status === 401 ? "Sesi tidak tersimpan. Izinkan cookie untuk situs ini, lalu coba lagi." : "Gagal memeriksa sesi. Coba lagi.");
        setLoading(false);
        return;
      }
      router.replace("/dashboard");
    } catch (err) {
      setGalat(err instanceof ApiError ? err.message : "Tidak dapat terhubung ke server.");
      setLoading(false);
    }
  }

  const inp = "w-full pl-9 pr-3.5 py-3 rounded-lg border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-1 focus:ring-light-secondary";

  return (
    <main className="min-h-screen bg-pale-green flex flex-col items-center justify-center px-4 py-8 sm:p-10">
      <div className="w-full max-w-5xl">
        <Link href="/" className="inline-flex items-center gap-2 mb-5 text-deep-forest hover:underline text-body-md">
          <Icon name="arrow_back" /> Kembali ke beranda
        </Link>
        <div className="grid lg:grid-cols-2 overflow-hidden rounded-3xl bg-light-surface shadow-xl">
          <section className="hidden lg:flex relative overflow-hidden flex-col justify-between p-12 bg-gradient-to-br from-deep-forest via-light-secondary to-brand-green text-pure-white">
            <div aria-hidden="true" className="absolute -right-32 -bottom-40 w-96 h-96 rounded-full border-[48px] border-white/10 ring-[48px] ring-white/5" />
            <div className="flex items-center gap-3 font-title text-title-md">
              <Icon name="scale" className="text-[30px]" /> SiTimbang Cempo
            </div>
            <div className="relative">
              <p className="text-light-green font-label text-label-lg mb-4">TPA Putri Cempo</p>
              <h2 className="text-4xl font-semibold tracking-tight leading-tight">Sistem Informasi Penimbangan Sampah</h2>
              <p className="mt-5 text-pure-white/90">Catat hasil timbang, kelola armada, dan pantau volume sampah harian.</p>
            </div>
            <p className="relative text-body-sm">Dinas Lingkungan Hidup Kota Surakarta</p>
          </section>
          <div className="p-6 sm:p-12 flex flex-col gap-7">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <Image src="/aset/logo-dlh.png" alt="DLH Kota Surakarta" width={48} height={48} />
                <Image src="/aset/lambang-surakarta.png" alt="Pemerintah Kota Surakarta" width={44} height={44} />
                <span className="lg:hidden font-semibold text-deep-forest">SiTimbang Cempo</span>
              </div>
              <h1 className="font-headline text-headline-lg">Masuk ke Sistem</h1>
              <p className="text-body-md text-light-on-surface-variant mt-2">Gunakan akun petugas atau administrator TPA Putri Cempo.</p>
            </div>
            <form action="/api/auth/login" method="post" onSubmit={kirim} className="flex flex-col gap-5" noValidate>
              {galat && <Alert nada="error">{galat}</Alert>}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="username" className="font-label text-label-md text-light-on-surface">Nama Pengguna <span className="text-error">*</span></label>
                <div className="relative flex items-center">
                  <Icon name="person" className="text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none" />
                  <input id="username" name="username" type="text" required autoComplete="username" autoFocus placeholder="Masukkan nama pengguna" className={inp} />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="password" className="font-label text-label-md text-light-on-surface">Kata Sandi <span className="text-error">*</span></label>
                <div className="relative flex items-center">
                  <Icon name="lock" className="text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none" />
                  <input id="password" name="password" type={lihat ? "text" : "password"} required autoComplete="current-password" placeholder="Masukkan kata sandi" className={`${inp} pr-10`} />
                  <button type="button" aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onClick={() => setLihat(!lihat)} className="absolute right-2 p-1 text-light-on-surface-variant hover:text-light-on-surface">
                    <Icon name={lihat ? "visibility_off" : "visibility"} className="text-[18px]" />
                  </button>
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="ingat" checked={ingat} onChange={(e) => setIngat(e.target.checked)} className="w-4 h-4 rounded border-light-outline accent-light-secondary" />
                <span className="font-body text-body-sm text-light-on-surface">Ingat sesi saya</span>
              </label>
              <button type="submit" disabled={loading} className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-secondary disabled:opacity-60 disabled:cursor-not-allowed">
                {loading ? <Icon name="progress_activity" className="text-[18px] animate-spin" /> : <Icon name="login" />}
                {loading ? "Memproses…" : "Masuk"}
              </button>
            </form>
            <p className="font-body text-body-sm text-light-on-surface-variant text-center">Lupa kata sandi? Hubungi administrator sistem TPA Putri Cempo.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
