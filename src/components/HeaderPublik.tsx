"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "./Icon";

const menu = [
  ["tentang", "Tentang"],
  ["teknologi", "Teknologi"],
  ["alur", "Alur & Sistem"],
  ["analitik", "Analitik"],
  ["publikasi", "Publikasi"],
  ["kontak", "Kontak"],
];

export function HeaderPublik() {
  const path = usePathname();
  const beranda = path === "/";
  const [bagian, setBagian] = useState("");

  useEffect(() => {
    if (!beranda) return;
    const sections = document.querySelectorAll<HTMLElement>("main section[id]");
    function update() {
      let aktif = "";
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= 135) aktif = section.id;
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) aktif = "kontak";
      setBagian(aktif);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [beranda]);

  return (
    <header className="sticky top-0 z-20 bg-light-surface/95 backdrop-blur border-b border-light-outline-variant">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between flex-wrap gap-y-3">
        <Link href="/" className="group flex items-center gap-2.5 min-w-0" aria-label="Beranda TPA Putri Cempo">
          <Image src="/logo-dlh.png" alt="" width={36} height={36} className="w-9 h-9 object-contain motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-110" />
          <Image src="/lambang-surakarta.png" alt="" width={36} height={36} className="w-9 h-9 object-contain motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-110" />
          <span className="flex flex-col min-w-0"><span className="font-label text-label-lg text-deep-forest truncate group-hover:text-light-secondary motion-safe:transition-colors">TPA Putri Cempo</span><span className="font-label text-label-sm text-light-on-surface-variant truncate">DLH Kota Surakarta</span></span>
        </Link>
        <nav aria-label="Navigasi" className="order-last lg:order-none w-full lg:w-auto flex gap-1 sm:gap-3 overflow-x-auto justify-between whitespace-nowrap items-center lg:gap-4 font-label text-[11px] min-[380px]:text-xs sm:text-label-md text-light-on-surface-variant">
          {menu.map(([id, label]) => {
            const halaman = id === "analitik" || id === "publikasi";
            const aktif = beranda ? bagian === id : path.split("/")[1] === id;
            return beranda && !halaman ? (
              <a key={id} href={`#${id}`} className="menu-publik" aria-current={aktif ? "location" : undefined}>{label}</a>
            ) : (
              <Link key={id} href={halaman ? `/${id}` : `/#${id}`} className="menu-publik" aria-current={aktif ? "page" : undefined}>{label}</Link>
            );
          })}
        </nav>
        <a href="/login" className="tombol-publik inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-secondary font-label text-label-lg"><Icon name="login" />Masuk<span className="hidden sm:inline">Petugas</span></a>
      </div>
      {beranda && <div aria-hidden="true" className="progres-beranda" />}
    </header>
  );
}
