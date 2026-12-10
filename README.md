# SiTimbang Cempo

Sistem Informasi Penimbangan Sampah **UPTD TPA Putri Cempo** — Dinas Lingkungan Hidup Kota Surakarta.
Mencatat **berat netto** tiap ritase kendaraan pengangkut sampah, mengelola master armada, dan menyajikan dashboard + laporan.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL (Neon) + Drizzle ORM · Zod · jose + bcryptjs · ExcelJS · Vitest · Playwright.

## Fitur (9 halaman)

| Halaman | Rute |
|---|---|
| Login | `/login` |
| Dashboard Operasional (agregat nyata, periode Hari/7 Hari/Bulan) | `/dashboard` |
| Loket Penimbangan (cari plat → baca timbangan → simpan tiket; input manual) | `/loket` |
| Data Penimbangan (filter, tambah manual, Export Excel/PDF, Form Harian) | `/data-penimbangan` |
| Detail Penimbangan (cetak tiket, koreksi netto + jejak audit) | `/data-penimbangan/[id]` |
| Riwayat Penimbangan (arsip lintas tanggal) | `/riwayat` |
| Data Kendaraan (CRUD master 316 armada) | `/kendaraan` |
| Kelompok Armada | `/kelompok-armada` |
| Pengaturan Akun (profil + ganti kata sandi) | `/pengaturan-akun` |

Aturan inti: **netto = angka dari timbangan apa adanya** (berat kosong hanya referensi, tidak dikurangkan); nomor tiket `TKT-YYYYMMDD-NNNN` dan ID audit `AUD-YYYYMMDD-NNNN` dibuat **atomik** per hari (WIB); transaksi **tidak pernah dihapus** — hanya dikoreksi dengan jejak audit.

## Setup

Prasyarat: Node.js ≥ 20, akun [Neon](https://neon.tech) (atau PostgreSQL 14+ biasa).

```bash
npm install
cp .env.example .env.local          # isi DATABASE_URL, DATABASE_URL_UNPOOLED, AUTH_SECRET, SEED_ADMIN_*
npm run db:migrate                  # terapkan migrasi (pakai DATABASE_URL_UNPOOLED)
npm run db:seed                     # 6 kelompok, 5 kecamatan, jenis kendaraan, 316 armada, perangkat, admin
npm run dev                         # http://localhost:3000
```

Masuk dengan `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD`. Seed **idempoten** (aman diulang; tidak menimpa data/sandi yang sudah diubah).
Verifikasi seed: 316 armada (18 bertanda *perlu verifikasi* — dibiarkan apa adanya), 6 kelompok, 5 kecamatan.

> Data contoh opsional untuk demo: `npm run db:seed:demo` (±5.000 transaksi 46 hari, ditandai `[DEMO]`); hapus dengan `npm run db:seed:demo -- --hapus`.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` / `build` / `start` | Pengembangan / build produksi / jalankan build |
| `npm run lint` · `npm run typecheck` | ESLint · `tsc --noEmit` |
| `npm run db:generate` · `db:migrate` · `db:studio` | Drizzle Kit |
| `npm run db:seed` · `db:seed:demo` | Seed master · data contoh |
| `npm test` | Vitest (unit + integrasi DB; butuh `TEST_DATABASE_URL`, kalau kosong tes DB dilewati) |
| `npm run test:e2e` | Playwright (butuh `npm run build` dan `TEST_DATABASE_URL`; login `admin.tes` / `Sandi-Tes-123` dibuat oleh setup tes) |

Tes DB memakai database terpisah — **jangan** arahkan `TEST_DATABASE_URL` ke database produksi (tes mengosongkan tabel transaksi). Di Neon, buat *branch* khusus tes.

## Struktur

```
design/      Desain Stitch (acuan visual, 9 layar)      seed/      armada_seed.json
src/app/     Halaman ((auth)/login, (app)/*) + Route Handler /api/*
src/components/   AppShell, DataTable, FilterBar, Modal, Pagination, StatCard, StatusBadge, …
src/server/  db (schema, migrasi) · services (logika bisnis, TANPA import next/*) · scale (ScaleAdapter) · validators (Zod)
src/lib/     format id-ID/WIB, konstanta, klien API, sesi (cookie), pembungkus route handler
src/proxy.ts Proteksi halaman/API (Next 16: "middleware" → "proxy")
tests/       Vitest + e2e Playwright          scripts/   seed, seed-demo
```

## API (ringkas)

Semua respons error berbentuk `{ "error": { "code", "message", "details?" } }`. Mutasi dilindungi cek `Origin` (CSRF) + cookie sesi `HttpOnly`/`SameSite=Lax`.
`/api/auth/{login,logout,me}` · `/api/akun` (+`/password`) · `/api/master` · `/api/armada` (+`/cari`, `/export`, `/[id]`) · `/api/kelompok` (+`/[id]`) ·
`/api/timbangan/{status,baca}` · `/api/transaksi` (+`/[id]`, `/[id]/koreksi`, `/export`, `/tiket-berikut`) · `/api/dashboard` (+`/export`) · `/api/laporan/form-harian?tanggal=`.
Tidak ada endpoint `DELETE` untuk transaksi.

## Timbangan

`SCALE_MODE=simulated` (default): bacaan netto **stabil** per (armada, tanggal, ritase) dan ditandatangani server (token) sehingga klien tidak dapat memalsukan angka “dari timbangan”; UI menandai **Simulasi Data Aktif**.
`SCALE_MODE=disabled`: tombol baca dinonaktifkan, hanya input manual (alasan wajib). Protokol perangkat asli belum ditentukan — cukup implementasikan interface `ScaleAdapter` di `src/server/scale`.

## Rencana Desktop (belum diimplementasikan)

- **Tauri + sidecar Node**: aplikasi ringan; `next start` (mode standalone) dijalankan sebagai sidecar, UI di webview. Adapter timbangan serial/TCP ditulis di sisi Rust/Node lalu menyuntikkan `ScaleAdapter`. Cocok bila ukuran/rasa native penting.
- **Electron (bundel Next)**: Node sudah ada di proses utama, port serial (`serialport`) langsung dipakai; paling sedikit perubahan, tetapi bundel lebih besar.
- Kedua opsi sudah dimungkinkan: logika di `server/services` tidak bergantung Next, UI memanggil `/api/*` lewat `NEXT_PUBLIC_API_BASE_URL`, font di-host sendiri (siap offline). Bila origin UI ≠ origin API, tambahkan `ALLOWED_ORIGINS` dan CORS.

## Catatan Next.js 16

`middleware` kini `proxy`; `params` route bersifat `Promise`. Lihat `node_modules/next/dist/docs/` dan `AGENTS.md`.
