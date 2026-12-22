"use client";
import { useRouter } from "next/navigation";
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

  const fitur = [["scale", "Berat Netto Langsung"], ["confirmation_number", "Tiket Timbang Unik"], ["fact_check", "Audit Terverifikasi"]];
  const inp = "w-full pl-9 pr-3.5 py-2.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-secondary focus:ring-1 focus:ring-light-secondary";

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12">
      <section className="lg:col-span-7 bg-gradient-to-br from-deep-forest via-light-secondary to-brand-green text-light-on-primary p-8 lg:p-12 flex flex-col justify-between gap-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap items-center gap-3 bg-pure-white rounded-xl px-4 py-2.5 border border-light-green">
            <Image src="/logo-dlh.png" alt="Logo Dinas Lingkungan Hidup Kota Surakarta" width={40} height={40} className="w-10 h-10 object-contain" />
            <Image src="/lambang-surakarta.png" alt="Logo Pemerintah Kota Surakarta" width={40} height={40} className="w-10 h-10 object-contain" />
            <div className="pl-3 border-l border-light-outline-variant flex flex-col">
              <span className="font-label text-label-sm font-semibold text-deep-forest">Pemerintah Kota Surakarta</span>
              <span className="font-body text-body-sm text-light-on-surface-variant">Dinas Lingkungan Hidup</span>
            </div>
          </div>
        </header>
        <div className="max-w-xl flex flex-col gap-6">
          <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-pure-white/15 border border-light-green/40">
            <span className="w-2 h-2 rounded-full bg-light-green" aria-hidden="true" />
            <span className="font-label text-label-sm text-pure-white">SiTimbang Cempo · Portal Operasional</span>
          </div>
          <div className="flex flex-col gap-3">
            <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-pure-white text-balance">Sistem Informasi Penimbangan Sampah</h1>
            <p className="font-title text-title-md text-light-green">TPA Putri Cempo — Surakarta</p>
            <p className="font-body text-body-lg text-pure-white/90 text-pretty">Digitalisasi Penimbangan, Transparansi Pengelolaan Sampah. Platform terpadu untuk pencatatan berat netto jembatan timbang, manajemen armada, dan pelaporan operasional.</p>
          </div>
          <div className="bg-deep-forest/45 border border-light-green/25 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-5">
            <svg viewBox="0 0 120 72" className="w-28 h-20 shrink-0 text-light-green" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="8" y="54" width="104" height="6" rx="2" fill="currentColor" fillOpacity="0.25" />
              <rect x="18" y="24" width="52" height="24" rx="3" />
              <path d="M70 30h22l10 10v8H70V30z" />
              <circle cx="32" cy="50" r="6" fill="#14532D" />
              <circle cx="86" cy="50" r="6" fill="#14532D" />
              <path d="M26 14h68" strokeDasharray="4 4" strokeOpacity="0.7" />
              <rect x="92" y="10" width="16" height="10" rx="2" />
            </svg>
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-pure-white">Jembatan Timbang Digital Terintegrasi</span>
              <span className="font-body text-body-sm text-pure-white/85">Pencatatan berat netto langsung dari perangkat timbangan, nomor tiket unik harian, dan jejak audit transaksi.</span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {fitur.map(([i, t]) => (
              <div key={t} className="bg-pure-white/10 border border-pure-white/20 rounded-lg px-3.5 py-2.5 flex items-center gap-2.5">
                <Icon name={i} className="text-[18px] text-light-green" />
                <span className="font-label text-label-sm text-pure-white">{t}</span>
              </div>
            ))}
          </div>
        </div>
        <footer className="border-t border-pure-white/20 pt-5">
          <span className="font-body text-body-sm text-pure-white/85">Dinas Lingkungan Hidup · Pemerintah Kota Surakarta</span>
        </footer>
      </section>

      <main className="lg:col-span-5 bg-pale-green p-6 sm:p-10 lg:p-12 flex flex-col justify-center items-center">
        <div className="w-full max-w-md bg-light-surface border border-light-outline-variant rounded-xl p-7 sm:p-8 flex flex-col gap-7">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-light-primary-container text-light-on-primary-container"><Icon name="scale" className="text-[20px]" /></span>
              <span className="font-title text-title-md text-light-secondary">SiTimbang Cempo</span>
            </div>
            <h2 className="font-headline text-headline-lg text-light-on-surface mt-1">Masuk ke Sistem</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">Silakan masukkan akun petugas atau administrator TPA Putri Cempo.</p>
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
      </main>
    </div>
  );
}
