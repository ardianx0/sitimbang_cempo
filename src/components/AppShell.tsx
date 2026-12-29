"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { apiFetch } from "@/lib/api";
import { formatWaktuWIB } from "@/lib/format";

const WEB_NAV = [
  { grup: "Dashboard", item: [{ href: "/dashboard", label: "Dashboard Overview", ikon: "dashboard" }] },
  {
    grup: "Operasional",
    item: [
      { href: "/loket", label: "Loket Penimbangan", ikon: "monitor_weight" },
      { href: "/data-penimbangan", label: "Data Penimbangan", ikon: "receipt_long" },
      { href: "/tujuan-sampah", label: "Tujuan Sampah", ikon: "alt_route" },
      { href: "/riwayat", label: "Riwayat Penimbangan", ikon: "history" },
    ],
  },
  {
    grup: "Manajemen Armada",
    item: [
      { href: "/kendaraan", label: "Data Kendaraan", ikon: "local_shipping" },
      { href: "/kelompok-armada", label: "Kelompok Armada", ikon: "groups" },
    ],
  },
  { grup: "Konten Publik", item: [{ href: "/kelola-publikasi", label: "Kelola Publikasi", ikon: "article" }] },
  { grup: "Pengaturan", item: [{ href: "/pengaturan-akun", label: "Pengaturan Akun", ikon: "manage_accounts" }] },
];

function Jam() {
  const [t, setT] = useState("");
  useEffect(() => {
    const tick = () => setT(formatWaktuWIB(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant" aria-label="Waktu sekarang WIB">
      <Icon name="schedule" className="text-[16px] text-brand-green" />
      <span className="font-mono text-mono-md text-light-on-surface tabular-nums min-w-[200px]" suppressHydrationWarning>{t || "\u00a0"}</span>
    </div>
  );
}

export function AppShell({ children, desktop }: { children: ReactNode; desktop?: ReactNode }) {
  const NAV = desktop ? WEB_NAV.map(group => group.grup === "Konten Publik"
    ? { grup: "Perangkat", item: [{href:"/sinkronisasi",label:"Pusat Sinkronisasi",ikon:"cloud_sync"}] }
    : group) : WEB_NAV;
  const path = usePathname();
  const router = useRouter();
  const [buka, setBuka] = useState(false);

  const grup = NAV.find((g) => g.item.some((i) => path === i.href || path.startsWith(i.href + "/")));
  const aktif = grup?.item.find((i) => path === i.href || path.startsWith(i.href + "/"));
  const detail = aktif && path !== aktif.href;

  async function keluar() {
    try { await apiFetch("/api/auth/logout", { method: "POST" }); } finally { router.replace("/login"); }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {buka && <div className="fixed inset-0 z-30 bg-text-primary/50 lg:hidden no-print" onClick={() => setBuka(false)} aria-hidden="true" />}
      <aside id="appSidebar" className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-light-surface border-r border-light-outline-variant flex flex-col justify-between overflow-y-auto transition-transform duration-surface-enter ease-surface-enter lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shrink-0 ${buka ? "translate-x-0" : "-translate-x-full"}`}>
        <div>
          <div className="p-4 border-b border-light-outline-variant flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="w-9 h-9 p-1 rounded border border-light-outline-variant bg-pure-white flex items-center justify-center" title="Dinas Lingkungan Hidup Kota Surakarta">
                  <Image src="/aset/logo-dlh.png" alt="Logo DLH Kota Surakarta" width={28} height={28} className="w-7 h-7 object-contain" />
                </div>
                <div className="w-9 h-9 p-1 rounded border border-light-outline-variant bg-pure-white flex items-center justify-center" title="Pemerintah Kota Surakarta">
                  <Image src="/aset/lambang-surakarta.png" alt="Lambang Kota Surakarta" width={28} height={28} className="w-7 h-7 object-contain" />
                </div>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-lg text-deep-forest truncate">SiTimbang Cempo</span>
                <span className="font-label text-label-sm text-light-on-surface-variant truncate">TPA Putri Cempo</span>
              </div>
            </div>
            <button type="button" aria-label="Tutup menu navigasi" onClick={() => setBuka(false)} className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low">
              <Icon name="close" className="text-[20px]" />
            </button>
          </div>
          <nav aria-label="Navigasi utama" className="flex flex-col gap-5 p-3">
            {NAV.map((g) => (
              <div key={g.grup} className="flex flex-col gap-1">
                <span className="px-3 py-1 font-label text-label-sm text-light-on-surface-variant uppercase tracking-wider">{g.grup}</span>
                {g.item.map((i) => {
                  const on = aktif?.href === i.href;
                  return (
                    <Link key={i.href} href={i.href} onClick={() => setBuka(false)} aria-current={on ? "page" : undefined} className={`flex items-center gap-2.5 px-3 py-2 rounded transition-colors duration-state-change ${on ? "bg-light-primary-container text-light-on-primary-container" : "text-light-on-surface hover:bg-light-surface-container-low"}`}>
                      <Icon name={i.ikon} className={`text-[18px] ${on ? "" : "text-light-on-surface-variant"}`} />
                      <span className={`font-label text-label-md ${on ? "font-semibold" : ""}`}>{i.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-light-on-surface-variant min-w-0">
            <button type="button" aria-label="Buka menu navigasi" aria-controls="appSidebar" aria-expanded={buka} onClick={() => setBuka(true)} className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant hover:bg-light-surface-container-low">
              <Icon name="menu" className="text-[20px]" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0">
              <span className="font-label text-label-md hidden sm:inline">{grup?.grup ?? "SiTimbang"}</span>
              <Icon name="chevron_right" className="text-[16px] hidden sm:inline" />
              <span className={`font-label text-label-md truncate ${detail ? "" : "text-light-on-surface font-semibold"}`}>{aktif?.label ?? "Halaman"}</span>
              {detail && (<><Icon name="chevron_right" className="text-[16px]" /><span className="font-label text-label-md text-light-on-surface font-semibold">Detail</span></>)}
            </nav>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {desktop}
            <Jam />
            <button type="button" onClick={keluar} aria-label="Keluar dari sistem" title="Keluar" className="inline-flex items-center gap-1.5 px-3 py-2 rounded border border-light-outline-variant bg-light-surface text-error hover:bg-error-container">
              <Icon name="logout" />
              <span className="hidden sm:inline font-label text-label-md">Keluar</span>
            </button>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 flex flex-col gap-6">{children}</main>
      </div>
    </div>
  );
}
