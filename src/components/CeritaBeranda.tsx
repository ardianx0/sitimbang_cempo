"use client";

import peninjauan from "../../public/putri-cempo/peninjauan.jpg";
import kunjungan from "../../public/putri-cempo/kunjungan.jpg";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { Icon } from "./Icon";
import { useTahapCerita } from "./useTahapCerita";

export function FotoPembuka({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const minim = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start center", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.09]);
  const y = useTransform(scrollYProgress, [0, 1], [0, 28]);
  return (
    <motion.figure ref={ref} style={minim ? undefined : { scale, y }}
      className="group lg:col-span-6 relative overflow-hidden rounded-3xl shadow-xl ring-1 ring-white/20">
      {children}
    </motion.figure>
  );
}

export function MasukLayar({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const minim = useReducedMotion();
  return (
    <motion.div className={className} initial={false} whileInView={minim ? undefined : { y: [22, 0], opacity: [0.65, 1] }}
      transition={{ delay, duration: 0.55, ease: "easeOut" }} viewport={{ amount: 0.18, once: true }}>
      {children}
    </motion.div>
  );
}

const kawasan = [
  {
    judul: "Perjalanan dimulai di gerbang",
    isi: "Truk dari kelurahan, instansi, dan pengangkut umum tiba di tempat pemrosesan akhir (TPA) Putri Cempo. Petugas mencatat asal kendaraan sebelum menimbang muatannya.",
    foto: peninjauan, keterangan: "Peninjauan fasilitas TPA Putri Cempo", tanggal: "November 2026",
  },
  {
    judul: "Ke mana sampah dibawa?",
    isi: "Di kawasan ini juga ada pembangkit listrik tenaga sampah (PLTSa). Hanya sebagian sampah yang memenuhi syarat untuk diolah menjadi bahan bakar. Itu sebabnya berat yang tercatat di gerbang bisa berbeda dari jumlah yang diolah pembangkit.",
    foto: kunjungan, keterangan: "Kunjungan ke PLTSa Putri Cempo", tanggal: "April 2025",
  },
];

export function KisahKawasan() {
  const { daftar, visual, urutan } = useTahapCerita();
  const aktif = kawasan[urutan];
  return (
    <div className="cerita-sampah cerita-kawasan">
      <figure className="visual-cerita" ref={visual}>
        <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-pale-green">
          <a className="absolute inset-0" href={aktif.foto.src} target="_blank" rel="noopener noreferrer" aria-label={`Buka foto ${aktif.keterangan}`}>
            {kawasan.map((k, i) => (
              <Image key={k.foto.src} src={k.foto} placeholder="blur" alt={k.keterangan} aria-hidden={i !== urutan} fill
                sizes="(min-width: 1024px) 560px, 100vw" className={`object-cover motion-safe:transition-all motion-safe:duration-700 ${i === urutan ? "opacity-100" : "opacity-0 scale-105"}`} />
            ))}
            <span className="absolute inset-x-0 bottom-0 flex justify-between items-center gap-2 px-4 pb-4 pt-14 text-sm font-semibold text-white bg-gradient-to-t from-black/85 to-transparent">
              {aktif.keterangan}<Icon name="open_in_new" />
            </span>
          </a>
        </div>
        <figcaption className="mt-2 text-xs text-light-on-surface-variant">Foto Pemkot Surakarta · {aktif.tanggal}</figcaption>
      </figure>
      <ol ref={daftar}>
        {kawasan.map((k, i) => (
          <li key={k.foto.src} aria-current={i === urutan ? "step" : undefined}>
            <div>
              <h3 className="text-2xl font-semibold tracking-tight text-deep-forest">{k.judul}</h3>
              <p className="mt-4 leading-relaxed text-light-on-surface-variant">{k.isi}</p>
              {i === 1 && <a href="#teknologi" className="mt-5 inline-flex gap-2 items-center font-semibold text-light-secondary hover:underline">Ikuti perjalanan sampah <Icon name="south" /></a>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

const langkah = [
  ["badge", "Kenali kendaraan", "Petugas mencari nomor polisi di SiTimbang. Untuk contoh ini, truk dalam keadaan kosong memiliki berat 5.320 kg. Berat kosong disebut tara."],
  ["monitor_weight", "Timbang truk bermuatan", "Indikator jembatan timbang menunjukkan 9.640 kg. Angka ini mencakup truk dan muatannya. Jika koneksi terputus, petugas dapat mencatat angka secara manual beserta alasannya."],
  ["calculate", "Hitung berat sampah", "SiTimbang mengurangi berat truk kosong dari berat kotor. Selisih antara 9.640 kg dan 5.320 kg adalah 4.320 kg sampah."],
  ["receipt_long", "Terbitkan tiket", "Setelah petugas memeriksa dan menyimpan hasil timbang, sistem memberi nomor tiket unik. Berat netto dari satu perjalanan ini masuk ke rekap harian."],
];

export function KisahTimbang() {
  const { daftar, visual, urutan } = useTahapCerita();
  const minim = useReducedMotion();
  return (
    <div className="cerita-sampah cerita-timbang">
      <figure className="visual-cerita" ref={visual}>
        <div className="overflow-hidden rounded-2xl border border-light-outline-variant shadow-lg text-deep-forest">
          <figcaption className="flex justify-between items-center gap-2 bg-deep-forest text-white px-4 py-3 sm:px-6 sm:py-4 text-sm">
            <span className="flex items-center gap-2"><Icon name="scale" /> Contoh tiket timbang</span>
            <span className="tabular-nums">{urutan + 1} / 4</span>
          </figcaption>
          <dl className="px-4 py-3 lg:p-6 grid gap-2 lg:gap-5 text-sm lg:text-base tabular-nums">
            {["Berat kosong", "Berat kotor", "Berat netto"].map((label, i) => (
              <div key={label} className={`flex items-center justify-between gap-2 ${i === 2 ? "border-t border-dashed border-light-outline-variant pt-2 lg:pt-5 font-semibold" : ""}`}>
                <dt>{label}</dt>
                <motion.dd key={String(urutan >= i)} initial={minim ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  className={i === 2 ? "text-xl lg:text-3xl" : "font-mono"}>
                  {urutan >= i ? ["5.320 kg", "9.640 kg", "4.320 kg"][i] : "—"}
                </motion.dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center gap-2 bg-pale-green text-xs sm:text-sm py-3 px-4 lg:px-6">
            <Icon name={urutan === 3 ? "check_circle" : "schedule"} />
            {["Data kendaraan ditemukan", "Berat kotor terbaca", "Siap diperiksa", "Tiket terbit · TKT-CONTOH-0001"][urutan]}
          </div>
        </div>
      </figure>
      <ol ref={daftar}>
        {langkah.map(([ikon, judul, isi], i) => (
          <li key={judul} aria-current={i === urutan ? "step" : undefined}>
            <div>
              <p className="bab-cerita flex items-center gap-2"><Icon name={ikon} />Langkah {i + 1}</p>
              <h3 className="mt-3 text-2xl font-semibold text-deep-forest">{judul}</h3>
              <p className="mt-3 text-light-on-surface-variant leading-relaxed">{isi}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
