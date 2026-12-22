"use client";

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

export function PerjalananSampah({ tahap }: { tahap: PinKawasan[] }) {
  const { daftar, visual, urutan } = useTahapCerita();
  const minimGerak = useReducedMotion();
  const aktif = tahap[urutan];
  const skala = 2.3;
  return (
    <div className="cerita-sampah">
      <figure ref={visual} className="visual-cerita">
        <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-deep-forest shadow-xl">
          <motion.div className="absolute inset-0" initial={false}
            animate={{ scale: skala, x: fokus(aktif.x, skala), y: fokus(aktif.y, skala) }}
            transition={{ duration: minimGerak ? 0 : 0.72, ease: [0.22, 1, 0.36, 1] }}>
            <Image src="/aset/jelajah.webp" unoptimized fill alt="Ilustrasi konseptual kawasan pengolahan sampah Putri Cempo" />
          </motion.div>
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pb-4 pt-12 sm:px-6">
            <div className="flex items-center gap-3 font-semibold">
              <span className="font-mono text-light-green">{String(aktif.id).padStart(2, "0")}</span>
              {aktif.nama}
            </div>
            <div className="flex gap-1.5 mt-3">
              {tahap.map((t, i) => <span key={t.id} className={`flex-1 h-1 rounded-full ${i <= urutan ? "bg-light-green" : "bg-white/35"}`} />)}
            </div>
          </div>
        </div>
        <figcaption className="text-xs text-white/80 mt-2">Ilustrasi konseptual · Posisi fasilitas tidak menunjukkan letak sebenarnya.</figcaption>
      </figure>
      <ol ref={daftar}>
        {tahap.map((t, i) => (
          <li key={t.id} aria-current={urutan === i ? "step" : undefined}>
            <div>
              <div className="flex items-center gap-3 text-light-green text-xs font-semibold uppercase tracking-widest">
                <Icon name={t.ikon} className="text-[24px]" /> Tahap {t.id} dari {tahap.length}
              </div>
              <h3 className="mt-4 text-2xl lg:text-3xl tracking-tight font-semibold">{t.nama}</h3>
              <p className="mt-4 leading-relaxed text-white/90">{t.isi}</p>
              <p className="mt-5 flex gap-3 items-center text-light-green text-sm font-medium">
                <Icon name="arrow_forward" />{t.hasil}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
