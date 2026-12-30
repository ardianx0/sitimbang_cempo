import { SITE } from "@/lib/site";
import type { Metadata } from "next";
import type { ReactNode } from "react";
// Font di-host sendiri (tanpa Google Fonts saat build/jalan) → siap dipakai offline di aplikasi desktop nanti.
import "@fontsource-variable/inter";
import "@fontsource/source-code-pro/500.css";
import "@fontsource/source-code-pro/600.css";
import "@fontsource/material-symbols-outlined/400.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  icons: { icon: "/putri-cempo/icon.png" },
  title: "SiTimbang Cempo TPA Putri Cempo Surakarta",
  description: "Sistem Informasi Penimbangan Sampah UPTD TPA Putri Cempo, Dinas Lingkungan Hidup Kota Surakarta",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-light-background text-light-on-surface font-body antialiased">{children}</body>
    </html>
  );
}
