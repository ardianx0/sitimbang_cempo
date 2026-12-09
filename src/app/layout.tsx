import type { Metadata } from "next";
import { Inter, Source_Code_Pro } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  subsets: ["latin"],
  variable: "--font-source-code-pro",
  weight: ["500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "SiTimbang Cempo — TPA Putri Cempo Surakarta",
  description:
    "Sistem Informasi Penimbangan Sampah UPTD TPA Putri Cempo, Dinas Lingkungan Hidup Kota Surakarta",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} ${sourceCodePro.variable}`}>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
        />
      </head>
      <body className="min-h-screen bg-light-background text-light-on-surface font-body antialiased">
        {children}
      </body>
    </html>
  );
}
