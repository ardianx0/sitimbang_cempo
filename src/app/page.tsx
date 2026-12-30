import { KisahKawasan, KisahTimbang, MasukLayar, FotoPembuka } from "@/components/CeritaBeranda";
import { PerjalananSampah } from "@/components/PerjalananSampah";
import { daftarTerbit } from "@/server/services/publikasi";
import { daftarPin } from "@/server/services/pin";
import kawasan from "../../public/putri-cempo/kawasan.jpg";
import Image from "next/image";
import Link from "next/link";
import { HeaderPublik } from "@/components/HeaderPublik";
import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: "TPA Putri Cempo | Pengelolaan Sampah Kota Surakarta",
  description: "Portal UPTD TPA Putri Cempo, Dinas Lingkungan Hidup Kota Surakarta: penimbangan sampah digital yang tercatat, transparan, dan terverifikasi.",
};

const FITUR = [
  ["fact_check", "Jejak audit", "Setiap koreksi menyimpan berat awal, berat baru, alasan perubahan, dan nama petugas."],
  ["monitoring", "Dashboard operasional", "Tren harian dan bulanan, volume per kelompok armada dan kecamatan, serta puncak kedatangan truk."],
  ["local_shipping", "Data armada", "Petugas dapat mencari kendaraan berdasarkan kelompok armada dan asal pengangkutan."],
  ["description", "Laporan siap pakai", "Ekspor Excel dan Form Harian dengan susunan menyerupai formulir kertas yang selama ini digunakan."],
] as const;

function Gelombang({ atas = false, putih = false }: { atas?: boolean; putih?: boolean }) {
  return (
    <div aria-hidden="true" className={`gelombang absolute inset-x-0 overflow-hidden pointer-events-none ${atas ? "-top-px rotate-180" : "-bottom-px"} ${putih ? "text-light-surface" : "text-light-background"}`}>
      <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="w-full h-full" fill="currentColor">
        <path opacity=".22" d="M0 28 Q180 -4 360 28 T720 28 T1080 28 T1440 28 V100 H0Z" />
        <path opacity=".38" d="M0 47 Q180 84 360 47 T720 47 T1080 47 T1440 47 V100 H0Z" />
        <path d="M0 70 Q180 36 360 70 T720 70 T1080 70 T1440 70 V100 H0Z" />
      </svg>
    </div>
  );
}

export const revalidate = 300;

export default async function Beranda() {
  const [tahap, terbaru] = await Promise.all([
    daftarPin(),
    daftarTerbit().limit(3),
  ]);
  return (
    <div className="min-h-screen bg-light-background text-light-on-surface">
      <HeaderPublik />
      <main id="awal" className="halaman-publik scroll-mt-32">
        <section className="relative pb-5 bg-gradient-to-br from-deep-forest via-light-secondary to-brand-green text-pure-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 flex flex-col gap-6">
              <span className="hover:bg-pure-white/25 motion-safe:transition-colors self-start px-3.5 py-1.5 rounded-full bg-pure-white/15 border border-light-green/40 font-label text-label-sm">UPTD TPA Putri Cempo · Surakarta</span>
              <h1 className="font-display text-display-lg-mobile lg:text-[48px] lg:leading-[56px] font-bold text-balance group motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-1">Penimbangan Sampah <span className="group-hover:text-light-green motion-safe:transition-colors motion-safe:duration-300">TPA Putri Cempo</span></h1>
              <p className="font-body text-body-lg text-pure-white/90 hover:text-pure-white motion-safe:transition-colors max-w-xl text-pretty">Berapa banyak sampah yang masuk ke TPA setiap hari? SiTimbang Cempo merangkum hasil penimbangan truk agar warga bisa melihat jumlah dan asal sampah di Surakarta.</p>
              <div className="flex flex-wrap gap-3">
                <a href="/login" className="tombol-publik inline-flex items-center gap-2 px-5 py-3 rounded bg-pure-white text-deep-forest hover:bg-light-green font-label text-label-lg"><Icon name="login" />Masuk ke Sistem</a>
                <Link href="/analitik" className="tombol-publik inline-flex items-center gap-2 px-5 py-3 rounded border border-pure-white/50 hover:bg-pure-white/10 font-label text-label-lg"><Icon name="monitoring" />Lihat Analitik</Link>
              </div>
              <a href="#tentang" className="inline-flex items-center gap-2 self-start text-sm text-light-green hover:underline">
                <Icon name="south" /> Gulir untuk menjelajah
              </a>
            </div>
            <FotoPembuka>
              <Image src={kawasan} placeholder="blur" alt="Bangunan biru PLTSa Putri Cempo dan alat berat di area pengolahan sampah dilihat dari udara" width={1200} height={900} sizes="(min-width: 1024px) 530px, 100vw" preload className="motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover:scale-105 motion-safe:group-focus-within:scale-105 w-full object-cover aspect-[4/3]" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-5 pb-5 pt-16">
                <p className="font-semibold group-hover:text-light-green motion-safe:transition motion-safe:duration-300 motion-safe:group-hover:-translate-y-1">Kawasan PLTSa Putri Cempo</p>
                <a href={kawasan.src} className="text-xs underline underline-offset-4" target="_blank" rel="noopener noreferrer">Foto Kompas.com · Juli 2023</a>
              </figcaption>
            </FotoPembuka>
          </div>
          <Gelombang />
        </section>

        <section id="tentang" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 scroll-mt-28 lg:scroll-mt-20">
          <p className="bab-cerita">01 · Mojosongo, Jebres</p>
          <h2 className="font-headline text-headline-lg mt-3">Tentang TPA Putri Cempo</h2>
          <p className="mt-3 max-w-3xl text-body-lg text-pretty">
            Tempat Pemrosesan Akhir (TPA) Putri Cempo berada di Kelurahan Mojosongo,
            Kecamatan Jebres, Kota Surakarta. Di sini, petugas menimbang setiap truk
            saat masuk dan keluar. Selisih kedua hasil timbang menunjukkan berat
            sampah yang diturunkan.
          </p>
          <div className="mt-8 rounded-2xl bg-light-surface p-6 sm:p-8">
            <h3 className="font-headline text-headline-md">Sejarah singkat Putri Cempo</h3>
            <ol className="mt-5 grid gap-6 md:grid-cols-3">
              {[
                ["1985", "TPA Putri Cempo didirikan di dekat situs Makam Putri Cempo di Mojosongo."],
                ["1986", "TPA mulai menerima sampah dari Kota Surakarta."],
                ["2023", "Pembangkit Listrik Tenaga Sampah (PLTSa) Putri Cempo resmi beroperasi dengan daya awal 5 megawatt."],
              ].map(([tahun, peristiwa], indeks) => (
                <li key={tahun}>
                  <MasukLayar delay={indeks * 0.15} className="border-l-2 md:border-l-0 md:border-t-2 border-brand-green pl-4 md:pl-0 md:pt-4">
                    <time className="font-display text-2xl font-bold text-deep-forest">{tahun}</time>
                    <p className="mt-2 text-body-md">{peristiwa}</p>
                  </MasukLayar>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-body-sm text-light-on-surface-variant">
              Sumber sejarah dari{" "}
              <a className="underline underline-offset-4" href="https://budaya.data.kemdikbud.go.id/cagarbudaya/objek/KB002117">Data Cagar Budaya Kemendikbud</a>
              {" "}dan{" "}
              <a className="underline underline-offset-4" href="https://www.antaranews.com/berita/3798750/pltsa-putri-cempo-resmi-beroperasi">ANTARA</a>.
            </p>
          </div>
          <KisahKawasan />
        </section>

        <section id="teknologi" aria-labelledby="judul-teknologi" className="relative py-5 bg-deep-forest text-pure-white scroll-mt-28 lg:scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
            <Gelombang atas />
            <p className="text-xs font-bold uppercase tracking-widest text-light-green">02 · Teknologi pengolahan sampah</p>
            <h2 id="judul-teknologi" className="font-headline text-headline-lg mt-3">Ke mana truk setelah ditimbang?</h2>
            <p className="mt-3 max-w-2xl text-body-lg text-pure-white/85">Gulir untuk mengikuti truk dari gerbang Putri Cempo dan melihat dua tujuan setelah penimbangan, yaitu pengolahan sampah dan penimbunan.</p>
            <a href="#alur" className="mt-4 inline-flex items-center gap-2 text-sm text-light-green hover:underline">Langsung ke penimbangan <Icon name="keyboard_double_arrow_down" /></a>
            <PerjalananSampah tahap={tahap} />
            <div className="mt-9 flex flex-wrap gap-x-5 gap-y-3 border-t border-white/20 pt-5 text-body-sm text-light-green">
              <span className="text-pure-white/80">Bacaan lebih lanjut</span>
              <a href="/aset/cempo-diagram.pdf#page=5" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-white">Diagram proses PLTSa Surakarta (PDF)</a>
              <a href="/aset/cempo-kajian.pdf#page=12" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-white">Kajian BRIDA Surakarta (PDF)</a>
            </div>
          </div>
          <Gelombang putih />
        </section>

        <section id="alur" className="bg-light-surface border-b border-light-outline-variant scroll-mt-28 lg:scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 flex flex-col gap-10">
            <div>
              <p className="bab-cerita">03 · Alur penimbangan</p>
              <h2 className="font-headline text-headline-lg mt-3">Berapa berat sampah dalam satu truk?</h2>
              <p className="mt-3 text-light-on-surface-variant">Ikuti contoh satu ritase, dari pencatatan kendaraan sampai tiket terbit.</p>
              <a href="#fitur" className="inline-flex items-center gap-1 mt-4 text-light-secondary hover:underline">Langsung ke fitur sistem <Icon name="keyboard_double_arrow_down" /></a>
            </div>
            <KisahTimbang />
            <div id="fitur" className="scroll-mt-32">
              <p className="bab-cerita">04 · Fitur sistem</p>
              <h2 className="font-headline text-headline-lg mt-3">Dari satu tiket ke laporan kota</h2>
              <p className="mt-3 text-light-on-surface-variant">Setiap tiket menambah satu catatan dalam rekap harian. Petugas bisa menelusuri angkanya, dan warga bisa melihat tren sampah di halaman Analitik.</p>
            </div>
          <ul className="grid sm:grid-cols-2 gap-4">
            {FITUR.map(([ikon, judul, isi]) => (
              <li key={judul}><MasukLayar className="h-full flex items-start gap-4 rounded-xl border border-light-outline-variant bg-light-surface p-5">
                <span className="w-11 h-11 rounded-lg bg-pale-green text-deep-forest inline-flex items-center justify-center shrink-0"><Icon name={ikon} className="text-[24px]" /></span>
                <div><h3 className="font-title text-title-md">{judul}</h3><p className="font-body text-body-sm text-light-on-surface-variant mt-1">{isi}</p></div>
              </MasukLayar></li>
            ))}
          </ul>
          <Link href="/analitik" className="self-start inline-flex items-center gap-2 font-semibold text-light-secondary hover:underline">Lihat tren penimbangan <Icon name="arrow_forward" /></Link>
          </div>
        </section>

        {terbaru.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <h2 className="font-headline text-headline-md">Publikasi terbaru</h2>
              <Link href="/publikasi" prefetch={false} className="font-semibold text-light-secondary hover:underline">Semua publikasi →</Link>
            </div>
            <ul className="divide-y divide-light-outline-variant border-y border-light-outline-variant">
              {terbaru.map((a) => (
                <li key={a.id} className="py-5">
                  <Link href={`/publikasi/${a.id}`} prefetch={false} className="font-title text-title-md text-deep-forest hover:underline wrap-anywhere">{a.judul}</Link>
                  <p className="text-sm mt-2 text-light-on-surface-variant wrap-anywhere">{a.ringkasan}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="px-4 sm:px-6 py-12">
          <MasukLayar className="max-w-6xl mx-auto rounded-2xl bg-deep-forest text-pure-white p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div><h2 className="font-headline text-headline-md">Petugas TPA Putri Cempo?</h2><p className="font-body text-body-md text-pure-white/85 mt-1">Masuk dengan akun yang diberikan administrator untuk memulai penimbangan.</p></div>
            <a href="/login" className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-pure-white text-deep-forest hover:bg-light-green font-label text-label-lg"><Icon name="login" />Masuk Petugas</a>
          </MasukLayar>
        </section>
        <section id="kontak" className="bg-light-surface border-y border-light-outline-variant scroll-mt-28 lg:scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid md:grid-cols-2 gap-8 items-center">
            <MasukLayar>
              <p className="bab-cerita mb-3">05 · Kunjungi kami</p>
              <h2 className="font-headline text-headline-lg">Kontak &amp; Lokasi</h2>
              <h3 className="font-title text-title-md mt-6">{SITE.nama}</h3>
              <p className="mt-1 text-light-on-surface-variant">{SITE.alamat}</p>
              <a className="inline-flex items-center gap-2 mt-3 text-light-secondary hover:underline" href={`https://www.google.com/maps/search/?api=1&query=${SITE.lokasi}`} target="_blank" rel="noopener noreferrer">
                <Icon name="directions" /> Buka Google Maps
              </a>
              <h3 className="font-title text-title-md mt-6">DLH Kota Surakarta</h3>
              <address className="not-italic flex flex-col items-start gap-3 mt-3 text-light-secondary">
                <a className="flex items-center gap-3 hover:underline" href="tel:+62271714898"><Icon name="call" />{SITE.telepon}</a>
                <a className="flex items-center gap-3 hover:underline" href={`mailto:${SITE.email}`}><Icon name="mail" />{SITE.email}</a>
              </address>
            </MasukLayar>
            <MasukLayar>
            <iframe title="Peta TPA Putri Cempo Surakarta" loading="lazy" allowFullScreen
              referrerPolicy="no-referrer-when-downgrade" className="w-full h-80 rounded-2xl border border-light-outline-variant"
              src={`https://www.google.com/maps?q=${SITE.lokasi}&z=16&output=embed`} />
            </MasukLayar>
          </div>
        </section>
      </main>
      <footer className="text-center py-6 px-4 text-body-sm text-light-on-surface-variant">
        <a href="#awal" className="flex items-center justify-center gap-1 mb-3 font-semibold text-light-secondary hover:underline"><Icon name="north" />Kembali ke awal</a>
        © {new Date().getFullYear()} Pemerintah Kota Surakarta · SiTimbang Cempo
      </footer>
    </div>
  );
}
