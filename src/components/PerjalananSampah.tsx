"use client";

import ilustrasi from "../../public/putri-cempo/jelajah.webp";
import gambarLandfill from "../../public/putri-cempo/landfill.webp";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { useTahapCerita } from "./useTahapCerita";
import type { PinKawasan } from "@/server/services/pin";
import { Icon } from "./Icon";

// Geser pusat ilustrasi ke fasilitas yang diceritakan tanpa membuka tepi gambar.
function fokus(posisi: number, skala: number) {
  const batas = (skala - 1) * 50;
  return Math.max(-batas, Math.min(batas, (50 - posisi) * skala)) + "%";
}

const jalurPengolahan = "Jalur 1 · Waste Processing";
const jalurPenimbunan = "Jalur 2 · Landfill";

const landfill: PinKawasan = {
  id: 7,
  nama: "Landfill",
  ikon: "landscape",
  x: 50,
  y: 50,
  isi: "Dari jembatan timbang, truk yang menuju landfill langsung ke area penimbunan. Pengemudi menurunkan muatan di titik yang diarahkan petugas. Alat berat meratakan dan memadatkan sampah di area tersebut.",
  hasil: "Muatan ditimbun di area landfill",
};

export function PerjalananSampah({ tahap: semua }: { tahap: PinKawasan[] }) {
  const { daftar, visual, urutan } = useTahapCerita();
  const minimGerak = useReducedMotion();
  const tahap = [...semua, landfill];
  const aktif = tahap[urutan];
  const jalur =
    aktif === landfill ? jalurPenimbunan : urutan >= 2 ? jalurPengolahan : null;
  const skala = 2.3;
  return (
    <div className="cerita-sampah">
      <figure ref={visual} className="visual-cerita">
        <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-deep-forest shadow-xl">
          <motion.div
            className="absolute inset-0"
            initial={false}
            animate={{
              scale: skala,
              x: fokus(aktif.x, skala),
              y: fokus(aktif.y, skala),
            }}
            transition={{
              duration: minimGerak ? 0 : 0.72,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <Image
              src={ilustrasi}
              aria-hidden={aktif === landfill}
              placeholder="blur"
              sizes="(min-width: 1024px) 1450px, 950px"
              fill
              alt="Ilustrasi konseptual kawasan pengolahan sampah Putri Cempo"
            />
          </motion.div>
          <motion.div
            aria-hidden={aktif !== landfill}
            initial={false}
            animate={{ opacity: aktif === landfill ? 1 : 0 }}
            transition={{ duration: minimGerak ? 0 : 0.45 }}
            className="absolute inset-0"
          >
            {urutan >= semua.length - 1 && (
              <Image
                src={gambarLandfill}
                placeholder="blur"
                sizes="(min-width: 1024px) 630px, (max-width: 480px) 100vw, 480px"
                fill
                alt="Truk menurunkan sampah dan buldoser meratakannya di area penimbunan Putri Cempo"
              />
            )}
          </motion.div>
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pb-4 pt-12 sm:px-6"
          >
            {jalur && (
              <p className="mb-1 text-xs font-semibold text-light-green">
                {jalur}
              </p>
            )}
            <div className="flex items-center gap-3 font-semibold">
              <span className="font-mono text-light-green">
                {String(urutan + 1).padStart(2, "0")}
              </span>
              {aktif === landfill ? "Area penimbunan" : aktif.nama}
            </div>
            <div className="flex gap-1.5 mt-3">
              {tahap.map((t, i) => (
                <span
                  key={t.id}
                  className={`flex-1 h-1 rounded-full ${i <= urutan ? "bg-light-green" : "bg-white/35"}`}
                />
              ))}
            </div>
          </div>
        </div>
        <figcaption className="text-xs text-white/80 mt-2">
          Ilustrasi konseptual · Posisi fasilitas tidak menunjukkan letak
          sebenarnya.
        </figcaption>
      </figure>
      <ol ref={daftar}>
        {tahap.map((t, i) => (
          <li key={t.id} aria-current={urutan === i ? "step" : undefined}>
            <div>
              <div className="flex items-center gap-3 text-light-green text-xs font-semibold uppercase tracking-widest">
                <Icon name={t.ikon} className="text-[24px]" />
                {i < 2
                  ? "Sebelum bongkar muatan"
                  : t === landfill
                    ? jalurPenimbunan
                    : jalurPengolahan}
              </div>
              <h3 className="mt-4 text-2xl lg:text-3xl tracking-tight font-semibold">
                {t.nama}
              </h3>
              <p className="mt-4 leading-relaxed text-white/90">{t.isi}</p>
              <p className="mt-5 flex gap-3 items-center text-light-green text-sm font-medium">
                <Icon name="arrow_forward" />
                {t.hasil}
              </p>
              {i === 1 && (
                <div className="mt-6 border-t border-white/25 pt-5">
                  <p className="font-semibold">
                    Dari sini, truk menuju salah satu dari dua lokasi.
                  </p>
                  <dl className="mt-4 space-y-3 text-sm">
                    {[
                      [
                        jalurPengolahan,
                        "Sampah dipilah untuk diolah menjadi energi.",
                      ],
                      [jalurPenimbunan, "Sampah dibawa ke area penimbunan."],
                    ].map(([nama, arti]) => (
                      <div
                        key={nama}
                        className="border-l-2 border-light-green pl-3"
                      >
                        <dt className="font-semibold text-light-green">
                          {nama}
                        </dt>
                        <dd className="mt-1 text-white/85">{arti}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
