"use client";

import ilustrasi from "../../public/putri-cempo/jelajah.webp";
import gambarLandfill from "../../public/putri-cempo/landfill.webp";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { useTahapCerita } from "./useTahapCerita";
import type { PinKawasan } from "@/server/services/pin";
import { Icon } from "./Icon";

type Jalur = "masuk" | "simpang" | "olah" | "timbun";
type Bagian = Pick<PinKawasan, "ikon" | "nama" | "isi" | "hasil"> & {
  jalur: Jalur;
  pin?: PinKawasan;
};

const simpang: Bagian = {
  jalur: "simpang",
  ikon: "alt_route",
  nama: "Satu timbangan, dua tujuan",
  isi: "Setelah ditimbang, setiap truk menuju salah satu lokasi. Truk yang membawa sampah untuk diolah menuju area pemilahan. Truk lainnya langsung menuju area penimbunan.",
  hasil: "Kita ikuti dulu truk menuju pengolahan.",
};

const kembali: Bagian = {
  jalur: "simpang",
  ikon: "alt_route",
  nama: "Kembali ke jembatan timbang",
  isi: "Perjalanan sampah yang diolah menjadi listrik selesai di pembangkit. Sekarang kita ikuti truk lain yang baru selesai ditimbang.",
  hasil: "Truk ini langsung menuju landfill.",
};

const landfill: Bagian = {
  jalur: "timbun",
  ikon: "landscape",
  nama: "Area penimbunan",
  isi: "Pengemudi menurunkan muatan di titik yang diarahkan petugas. Alat berat meratakan dan memadatkan sampah di area tersebut.",
  hasil: "Sampah dipadatkan di landfill.",
};

const ringkasan: Bagian = {
  jalur: "simpang",
  ikon: "scale",
  nama: "Dua tujuan, satu pencatatan",
  isi: "Truk yang menuju pengolahan dan truk yang menuju penimbunan sama-sama melewati jembatan timbang. Karena itu, berat sampah yang tercatat di gerbang bisa lebih besar daripada yang diolah menjadi listrik.",
  hasil: "Selanjutnya, lihat cara petugas menghitung berat sampah.",
};

// Pertahankan titik fokus di dalam gambar saat ukuran panel berubah.
function fokus(posisi: number, skala: number) {
  const batas = (skala - 1) * 50;
  return Math.max(-batas, Math.min(batas, (50 - posisi) * skala)) + "%";
}

function Percabangan({ jalur }: { jalur: Jalur }) {
  return (
    <div
      className="peta-jalur text-center font-semibold text-xs lg:text-sm"
      aria-hidden="true"
    >
      <div className="flex items-center justify-center gap-2">
        <Icon name="scale" />
        Jembatan timbang
      </div>
      <svg
        viewBox="0 0 400 24"
        preserveAspectRatio="none"
        className="w-full h-5 lg:h-7"
        fill="none"
        strokeWidth="2"
      >
        <path
          className="garis-olah"
          d="M200 0V5Q200 11 194 11H106Q100 11 100 17V24"
        />
        <path
          className="garis-timbun"
          d="M200 0V5Q200 11 206 11H294Q300 11 300 17V24"
        />
      </svg>
      <div className="grid grid-cols-2">
        <span className="label-olah" data-redup={jalur === "timbun"}>
          A · Waste Processing
        </span>
        <span className="label-timbun" data-redup={jalur === "olah"}>
          B · Landfill
        </span>
      </div>
    </div>
  );
}

export function PerjalananSampah({ tahap }: { tahap: PinKawasan[] }) {
  const { daftar, visual, urutan } = useTahapCerita();
  const minimGerak = useReducedMotion();
  const bagian: Bagian[] = [
    ...tahap
      .slice(0, 2)
      .map((pin) => ({ ...pin, pin, jalur: "masuk" as const })),
    simpang,
    ...tahap.slice(2).map((pin) => ({ ...pin, pin, jalur: "olah" as const })),
    kembali,
    landfill,
    ringkasan,
  ];
  const { jalur, pin, nama } = bagian[urutan];
  const skala = pin ? 2.3 : 1;
  const x = pin?.x ?? 50;
  const y = pin?.y ?? 12;
  return (
    <div className="cerita-sampah">
      <figure ref={visual} className="visual-cerita">
        <div
          data-jalur={jalur}
          className="bingkai-jalur relative overflow-hidden rounded-2xl shadow-xl"
        >
          <Percabangan jalur={jalur} />
          <div className="panel-jalur">
            <div className="panel-olah">
              <motion.div
                className="absolute inset-0"
                initial={false}
                animate={{
                  scale: skala,
                  x: fokus(x, skala),
                  y: fokus(y, skala),
                }}
                transition={{
                  duration: minimGerak ? 0 : 0.65,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <Image
                  src={ilustrasi}
                  placeholder="blur"
                  sizes="(min-width: 1024px) 1450px, 950px"
                  fill
                  className="object-cover"
                  style={{ objectPosition: `${x}% ${y}%` }}
                  alt="Ilustrasi konseptual kawasan pengolahan sampah Putri Cempo"
                />
              </motion.div>
              <div className="nama-panel" aria-hidden="true">
                {jalur !== "masuk" && <strong className="label-olah">A</strong>}
                <span>{pin ? nama : "Pengolahan sampah"}</span>
              </div>
            </div>
            <div className="panel-timbun" aria-hidden={jalur === "masuk"}>
              <Image
                src={gambarLandfill}
                placeholder="blur"
                sizes="(min-width: 1024px) 630px, 480px"
                fill
                className="object-cover"
                alt="Truk menurunkan sampah dan buldoser meratakannya di area penimbunan Putri Cempo"
              />
              <div className="nama-panel" aria-hidden="true">
                <strong className="label-timbun">B</strong>
                <span>Penimbunan</span>
              </div>
            </div>
          </div>
        </div>
        <figcaption className="text-xs text-white/80 mt-2">
          Ilustrasi konseptual · Posisi fasilitas tidak menunjukkan letak
          sebenarnya.
        </figcaption>
      </figure>
      <ol ref={daftar}>
        {bagian.map((t, i) => (
          <li key={t.nama} aria-current={urutan === i ? "step" : undefined}>
            <div>
              <div
                className={`flex items-center gap-3 text-xs font-semibold uppercase tracking-widest ${t.jalur === "timbun" ? "text-amber-200" : "text-light-green"}`}
              >
                <Icon name={t.ikon} className="text-[24px]" />
                {
                  {
                    masuk: "Kedatangan",
                    simpang: "Dua jalur",
                    olah: "A · Waste Processing",
                    timbun: "B · Landfill",
                  }[t.jalur]
                }
              </div>
              <h3 className="mt-4 text-2xl lg:text-3xl tracking-tight font-semibold">
                {t.nama}
              </h3>
              <p className="mt-4 leading-relaxed text-white/90">{t.isi}</p>
              <p className="mt-5 flex gap-3 items-center text-light-green text-sm font-medium">
                <Icon name="arrow_forward" />
                {t.hasil}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
