"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Icon } from "./Icon";
import { useTahapCerita } from "./useTahapCerita";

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
