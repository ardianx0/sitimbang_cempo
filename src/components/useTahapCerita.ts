import { useEffect, useRef, useState } from "react";

export function useTahapCerita() {
  const [urutan, setUrutan] = useState(0);
  const daftar = useRef<HTMLOListElement>(null);
  const visual = useRef<HTMLElement>(null);


  useEffect(() => {
    const teks = daftar.current!;
    const gambar = visual.current!;
    let frame = 0;
    function perbarui() {
      frame = 0;
      const kotak = gambar.getBoundingClientRect();
      const posisi = teks.getBoundingClientRect();
      if (posisi.bottom < 0 || posisi.top > window.innerHeight) return;
      const tengah = kotak.right <= posisi.left || kotak.left >= posisi.right
        ? kotak.top + kotak.height / 2
        : (kotak.bottom + window.innerHeight) / 2;
      let indeks = 0;
      for (const item of teks.children) {
        if (item.getBoundingClientRect().top <= tengah) indeks++;
      }
      setUrutan(Math.max(0, indeks - 1));
    }
    function jadwalkan() {
      if (!frame) frame = requestAnimationFrame(perbarui);
    }
    jadwalkan();
    window.addEventListener("scroll", jadwalkan, { passive: true });
    window.addEventListener("resize", jadwalkan);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", jadwalkan);
      window.removeEventListener("resize", jadwalkan);
    };
  }, []);

  return { daftar, visual, urutan };
}
