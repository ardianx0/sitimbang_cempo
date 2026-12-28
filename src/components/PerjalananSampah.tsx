"use client";

import { useState } from "react";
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

const tujuan = [
  { nama: "Waste Processing", ikon: "recycling", arti: "Pengolahan sampah" },
  { nama: "Landfill", ikon: "landscape", arti: "Penimbunan sampah" },
] as const;

const landfill: PinKawasan = {
  id: 3,
  nama: "Landfill",
  ikon: "landscape",
  x: 50,
  y: 50,
  isi: "Truk menuju area penimbunan dan menurunkan muatannya di titik yang diarahkan petugas. Alat berat meratakan dan memadatkan sampah di area tersebut.",
  hasil: "Muatan ditimbun di area landfill",
};

export function PerjalananSampah({ tahap: semua }: { tahap: PinKawasan[] }) {
  const { daftar, visual, urutan } = useTahapCerita();
  const minimGerak = useReducedMotion();
  const [pilihan, pilih] = useState<(typeof tujuan)[number]["nama"]>();
  const tahap =
    pilihan === "Waste Processing"
      ? semua
      : [...semua.slice(0, 2), ...(pilihan ? [landfill] : [])];
  const aktif = tahap[Math.min(urutan, tahap.length - 1)];

  function lanjut(nama: typeof pilihan) {
    pilih(nama);
    requestAnimationFrame(() => {
      const langkah = daftar.current?.children[nama ? 2 : 1] as
        HTMLElement | undefined;
      langkah?.focus({ preventScroll: true });
      langkah?.scrollIntoView({
        behavior: minimGerak ? "instant" : "smooth",
        block: "center",
      });
    });
  }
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
            {pilihan === "Landfill" && (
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
            <div className="flex items-center gap-3 font-semibold">
              <span className="font-mono text-light-green">
                {String(aktif.id).padStart(2, "0")}
              </span>
              {aktif.nama}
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
          <li
            tabIndex={-1}
            className="scroll-mt-[42svh] lg:scroll-mt-20"
            key={t.nama}
            aria-current={urutan === i ? "step" : undefined}
          >
            <div>
              <div className="flex items-center gap-3 text-light-green text-xs font-semibold uppercase tracking-widest">
                <Icon name={t.ikon} className="text-[24px]" /> Tahap {t.id}{" "}
                {pilihan && `dari ${tahap.length}`}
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
                <fieldset className="mt-6 grid gap-2">
                  <legend className="mb-3 font-semibold">
                    Setelah ditimbang, truk mau ke mana?
                  </legend>
                  {tujuan.map(({ nama, ikon, arti }) => (
                    <button
                      type="button"
                      key={nama}
                      aria-pressed={pilihan === nama}
                      onClick={() => lanjut(nama)}
                      className="flex items-center gap-3 border border-white/40 p-3 rounded-xl text-left hover:bg-white/15 aria-pressed:bg-light-green aria-pressed:text-deep-forest focus-visible:outline-white"
                    >
                      <Icon name={ikon} />
                      <span className="flex-1 font-semibold">
                        {nama}
                        <span className="block text-sm font-normal">
                          {arti}
                        </span>
                      </span>
                      <Icon name="arrow_forward" />
                    </button>
                  ))}
                </fieldset>
              )}
              {pilihan && i === tahap.length - 1 && (
                <button
                  type="button"
                  onClick={() => lanjut(undefined)}
                  className="mt-6 underline underline-offset-4"
                >
                  Kembali dan pilih tujuan lain
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
