import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "TPA Putri Cempo — Pengelolaan Sampah Kota Surakarta",
  description: "Portal UPTD TPA Putri Cempo, Dinas Lingkungan Hidup Kota Surakarta: penimbangan sampah digital yang tercatat, transparan, dan terverifikasi.",
};

const LANGKAH = [
  ["badge", "Identifikasi Kendaraan", "Petugas loket memasukkan nomor polisi; data asal, sopir, dan berat kosong kendaraan muncul otomatis."],
  ["monitor_weight", "Penimbangan", "Berat kotor terbaca langsung dari jembatan timbang (RS232). Bila perangkat bermasalah, petugas menginput manual dengan keterangan."],
  ["calculate", "Perhitungan Netto", "Sistem mengurangi berat kotor dengan berat kosong kendaraan sehingga berat sampah (netto) akurat."],
  ["receipt_long", "Tiket & Arsip", "Setiap ritase memiliki nomor tiket unik dan tersimpan permanen. Perubahan hanya lewat koreksi yang tercatat."],
] as const;

const FITUR = [
  ["fact_check", "Jejak audit", "Transaksi tidak dapat dihapus; setiap koreksi mencatat berat lama, berat baru, alasan, dan petugas."],
  ["monitoring", "Dashboard operasional", "Tren harian dan bulanan, volume per kelompok armada dan kecamatan, serta puncak kedatangan truk."],
  ["local_shipping", "Master armada terpadu", "Data seluruh armada pengangkut dalam satu tempat: kelurahan, instansi, dan umum."],
  ["description", "Laporan siap pakai", "Ekspor Excel dan Form Harian dengan susunan menyerupai formulir kertas yang selama ini digunakan."],
] as const;

export default function Beranda() {
  return (
    <div className="min-h-screen bg-light-background text-light-on-surface">
      <header className="sticky top-0 z-20 bg-light-surface/95 backdrop-blur border-b border-light-outline-variant">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 min-w-0" aria-label="Beranda TPA Putri Cempo">
            <Image src="/logo-dlh.png" alt="" width={36} height={36} className="w-9 h-9 object-contain" />
            <Image src="/lambang-surakarta.png" alt="" width={36} height={36} className="w-9 h-9 object-contain" />
            <span className="flex flex-col min-w-0"><span className="font-label text-label-lg text-deep-forest truncate">TPA Putri Cempo</span><span className="font-label text-label-sm text-light-on-surface-variant truncate">DLH Kota Surakarta</span></span>
          </Link>
          <nav aria-label="Navigasi" className="hidden md:flex items-center gap-6 font-label text-label-md text-light-on-surface-variant">
            <a href="#tentang" className="hover:text-light-primary">Tentang</a>
            <a href="#alur" className="hover:text-light-primary">Alur Penimbangan</a>
            <a href="#fitur" className="hover:text-light-primary">Fitur</a>
            <a href="#kontak" className="hover:text-light-primary">Kontak</a>
          </nav>
          <Link href="/login" className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-secondary font-label text-label-lg"><Icon name="login" />Masuk Petugas</Link>
        </div>
      </header>

      <main>
        <section className="bg-gradient-to-br from-deep-forest via-light-secondary to-brand-green text-pure-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <span className="self-start px-3.5 py-1.5 rounded-full bg-pure-white/15 border border-light-green/40 font-label text-label-sm">UPTD TPA Putri Cempo · Surakarta</span>
              <h1 className="font-display text-display-lg-mobile lg:text-[48px] lg:leading-[56px] font-bold text-balance">Penimbangan Sampah yang Tercatat, Transparan, dan Terverifikasi</h1>
              <p className="font-body text-body-lg text-pure-white/90 max-w-xl text-pretty">Setiap truk yang masuk TPA Putri Cempo ditimbang dan dicatat secara digital — dari identifikasi kendaraan, berat netto, hingga tiket dan laporan harian.</p>
              <div className="flex flex-wrap gap-3">
                <Link href="/login" className="inline-flex items-center gap-2 px-5 py-3 rounded bg-pure-white text-deep-forest hover:bg-light-green font-label text-label-lg"><Icon name="login" />Masuk ke Sistem</Link>
                <a href="#alur" className="inline-flex items-center gap-2 px-5 py-3 rounded border border-pure-white/50 text-pure-white hover:bg-pure-white/10 font-label text-label-lg">Lihat Alur Penimbangan<Icon name="arrow_downward" /></a>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-deep-forest/45 border border-light-green/25 p-6 flex flex-col gap-4" aria-hidden="true">
                <div className="flex items-center justify-between"><span className="font-label text-label-sm text-light-green">Contoh Tiket Timbang</span><span className="font-mono text-mono-md">TKT-20261210-0007</span></div>
                <div className="grid grid-cols-[1fr_auto] gap-y-2 font-body text-body-md">
                  <span className="text-pure-white/80">Berat Kotor</span><span className="font-mono text-mono-md text-right">9.640 kg</span>
                  <span className="text-pure-white/80">− Berat Kosong</span><span className="font-mono text-mono-md text-right">5.320 kg</span>
                  <span className="font-title text-title-md border-t border-pure-white/25 pt-2">Berat Netto</span><span className="font-headline text-headline-md text-light-green text-right border-t border-pure-white/25 pt-2">4.320 kg</span>
                </div>
                <span className="self-start px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm">Tersimpan · Terarsip</span>
              </div>
            </div>
          </div>
        </section>

        <section id="tentang" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 scroll-mt-16">
          <div className="max-w-3xl flex flex-col gap-4">
            <h2 className="font-headline text-headline-lg text-light-on-surface">Tentang TPA Putri Cempo</h2>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">TPA Putri Cempo adalah tempat pemrosesan akhir sampah Kota Surakarta yang dikelola oleh UPTD TPA Putri Cempo di bawah Dinas Lingkungan Hidup Kota Surakarta. Sampah dari kelurahan, instansi, dan armada umum diangkut dan ditimbang di jembatan timbang sebelum diproses.</p>
            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">SiTimbang Cempo menggantikan pencatatan kertas dengan data digital agar jumlah sampah yang masuk dapat dipantau, diaudit, dan dilaporkan dengan cepat.</p>
          </div>
        </section>

        <section id="alur" className="bg-light-surface border-y border-light-outline-variant scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 flex flex-col gap-10">
            <h2 className="font-headline text-headline-lg">Alur Penimbangan</h2>
            <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {LANGKAH.map(([ikon, judul, isi], i) => (
                <li key={judul} className="rounded-xl border border-light-outline-variant bg-light-background p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between"><span className="w-10 h-10 rounded-lg bg-light-primary-container text-light-on-primary-container inline-flex items-center justify-center"><Icon name={ikon} className="text-[22px]" /></span><span className="font-mono text-mono-lg text-light-outline">0{i + 1}</span></div>
                  <h3 className="font-title text-title-md">{judul}</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">{isi}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="fitur" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 scroll-mt-16 flex flex-col gap-10">
          <h2 className="font-headline text-headline-lg">Fitur Sistem</h2>
          <ul className="grid sm:grid-cols-2 gap-4">
            {FITUR.map(([ikon, judul, isi]) => (
              <li key={judul} className="flex items-start gap-4 rounded-xl border border-light-outline-variant bg-light-surface p-5">
                <span className="w-11 h-11 rounded-lg bg-pale-green text-deep-forest inline-flex items-center justify-center shrink-0"><Icon name={ikon} className="text-[24px]" /></span>
                <div><h3 className="font-title text-title-md">{judul}</h3><p className="font-body text-body-sm text-light-on-surface-variant mt-1">{isi}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-4 sm:px-6 pb-16">
          <div className="max-w-6xl mx-auto rounded-2xl bg-deep-forest text-pure-white p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div><h2 className="font-headline text-headline-md">Petugas TPA Putri Cempo?</h2><p className="font-body text-body-md text-pure-white/85 mt-1">Masuk dengan akun yang diberikan administrator untuk memulai penimbangan.</p></div>
            <Link href="/login" className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-pure-white text-deep-forest hover:bg-light-green font-label text-label-lg"><Icon name="login" />Masuk Petugas</Link>
          </div>
        </section>
      </main>

      <footer id="kontak" className="bg-light-surface border-t border-light-outline-variant scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid sm:grid-cols-2 gap-6">
          <div className="flex flex-col gap-1.5"><span className="font-label text-label-lg text-deep-forest">{SITE.instansi}</span><span className="font-body text-body-sm text-light-on-surface-variant">{SITE.alamat}</span>{SITE.kontak && <span className="font-body text-body-sm text-light-on-surface-variant">{SITE.kontak}</span>}</div>
          <p className="font-body text-body-sm text-light-on-surface-variant sm:text-right">© {new Date().getFullYear()} Pemerintah Kota Surakarta. SiTimbang Cempo — sistem informasi penimbangan sampah.</p>
        </div>
      </footer>
    </div>
  );
}
