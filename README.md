# SiTimbang Cempo

Sistem Informasi Penimbangan Sampah **UPTD TPA Putri Cempo** — Dinas Lingkungan Hidup Kota Surakarta.
Mencatat **berat netto** tiap ritase kendaraan pengangkut sampah, mengelola master armada, dan menyajikan dashboard + laporan.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL (Neon) + Drizzle ORM · Zod · jose + bcryptjs · ExcelJS · Vitest · Playwright.

## Unduh SiTimbang Desktop untuk Windows

**[Unduh installer Windows x64 (.exe, 125 MB)](https://github.com/ardianx0/sitimbang_cempo/releases/download/desktop-v0.1.0/SiTimbang-Setup-0.1.0-x64.exe)** · [Halaman rilis](https://github.com/ardianx0/sitimbang_cempo/releases/tag/desktop-v0.1.0) · [Panduan lengkap](desktop/README.md)

Versi **0.1.0** untuk uji coba loket. Installer belum ditandatangani secara digital. Aktivasi pertama memerlukan internet, API desktop yang sudah terpasang di server dan migrasi database `0005_desktop`. Admin dapat mengikuti [panduan persiapan server](desktop/README.md#sebelum-memasang-di-loket).

### Cara instalasi

1. Unduh `SiTimbang-Setup-0.1.0-x64.exe` di komputer Windows 64-bit. Periksa file dengan langkah verifikasi di bawah.
2. Jalankan installer, pilih folder pemasangan dan ikuti petunjuk hingga selesai. Jika Windows memblokir installer, hubungi admin TI.
3. Buka **SiTimbang** saat terhubung ke internet. Masuk dengan akun admin loket untuk mendaftarkan perangkat dan mengunduh data awal.
4. Tekan **F8** untuk membuka **Pusat Sinkronisasi**. Periksa waktu sinkronisasi terakhir, lalu pilih folder cadangan pada media terpisah.
5. Atur port timbangan di **Pengaturan Akun**. Tekan **F2** untuk membuka loket. Akses offline berlaku hingga tujuh hari sejak login online terakhir. Transaksi tertunda disinkronkan otomatis saat koneksi kembali dan akun masih aktif.

<details>
<summary>Verifikasi SHA-256 installer</summary>

Buka PowerShell di folder unduhan dan jalankan perintah berikut.

```powershell
Get-FileHash -Algorithm SHA256 .\SiTimbang-Setup-0.1.0-x64.exe
```

Cocokkan hasilnya dengan [checksum rilis](https://github.com/ardianx0/sitimbang_cempo/releases/download/desktop-v0.1.0/SHA256SUMS.txt). Jika berbeda, jangan jalankan file.

```text
bd9fbb26fcf72e88424ddb0062f3350a1db082ae8bb228cbef3e7dcc989e28bd
```

</details>

## Fitur website

| Halaman | Rute |
|---|---|
| Landing page publik **TPA Putri Cempo** | `/` |
| Login | `/login` |
| Dashboard Operasional (agregat nyata, periode Hari/7 Hari/Bulan) | `/dashboard` |
| Loket Penimbangan (plat → data kendaraan → berat otomatis RS232 / manual → simpan → popup) | `/loket` |
| Data Penimbangan (filter, tambah manual, Export Excel/PDF, Form Harian) | `/data-penimbangan` |
| Detail Penimbangan (cetak tiket, koreksi netto + jejak audit) | `/data-penimbangan/[id]` |
| Riwayat Penimbangan (arsip lintas tanggal) | `/riwayat` |
| Data Kendaraan (CRUD master 316 armada) | `/kendaraan` |
| Kelompok Armada | `/kelompok-armada` |
| Pengaturan Akun (profil, ganti sandi, **koneksi timbangan RS232**: port, baud, tes koneksi, keterangan manual bawaan) | `/pengaturan-akun` |

Aturan inti: angka dari timbangan = **berat kotor (bruto)**; **netto = kotor − berat kosong** kendaraan (data master). Bila berat kosong belum terdata, Loket meminta operator mengisinya (popup) dan menyimpannya ke data kendaraan; nomor tiket `TKT-YYYYMMDD-NNNN` dan ID audit `AUD-YYYYMMDD-NNNN` dibuat **atomik** per hari (WIB); transaksi **tidak pernah dihapus** — hanya dikoreksi dengan jejak audit.

## Setup

Prasyarat: Node.js ≥ 20, akun [Neon](https://neon.tech). Gunakan endpoint pooled untuk `DATABASE_URL` dan endpoint direct cabang yang sama untuk `DATABASE_URL_UNPOOLED`. Aplikasi tidak memakai PostgreSQL lokal sebagai cadangan.

```bash
npm install
cp .env.example .env.local          # isi DATABASE_URL, DATABASE_URL_UNPOOLED, AUTH_SECRET, SEED_ADMIN_*
npm run db:migrate                  # terapkan migrasi (pakai DATABASE_URL_UNPOOLED)
npm run db:seed                     # 6 kelompok, 5 kecamatan, jenis kendaraan, 316 armada, perangkat, admin
node --env-file=.env.local scripts/seed-pin.mjs  # isi tahapan cerita yang belum ada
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
| `npm run test:e2e` | Playwright (butuh `npm run build` dan `TEST_DATABASE_URL`; login `admin.tes` / `Sandi-Tes-123` dibuat oleh setup tes; memakai mode simulasi) |

Tes DB memakai database terpisah — **jangan** arahkan `TEST_DATABASE_URL` ke database produksi (tes mengosongkan tabel transaksi). Di Neon, buat *branch* khusus tes.

## Struktur

```
design/      Desain Stitch (acuan visual, 9 layar)      seed/      armada_seed.json
src/app/     Halaman ((auth)/login, (app)/*) + Route Handler /api/*
src/components/   AppShell, DataTable, FilterBar, Modal, Pagination, StatCard, StatusBadge, …
src/server/  db (schema, migrasi) · services (logika bisnis, TANPA import next/*) · validators (Zod)
src/lib/     timbangan (parser RS232 + pengaturan), format id-ID/WIB, konstanta, klien API, sesi (cookie), pembungkus route handler
src/proxy.ts Proteksi halaman/API (Next 16: "middleware" → "proxy")
tests/       Vitest + e2e Playwright          scripts/   seed, seed-demo
```

## API (ringkas)

Semua respons error berbentuk `{ "error": { "code", "message", "details?" } }`. Mutasi dilindungi cek `Origin` (CSRF) + cookie sesi `HttpOnly`/`SameSite=Lax`.
`/api/auth/{login,logout,me}` · `/api/akun` (+`/password`) · `/api/master` · `/api/armada` (+`/cari`, `/export`, `/[id]`) · `/api/kelompok` (+`/[id]`) ·
`/api/timbangan/{status,pratinjau}` · `/api/transaksi` (+`/[id]`, `/[id]/koreksi`, `/export`, `/tiket-berikut`) · `/api/dashboard` (+`/export`) · `/api/laporan/form-harian?tanggal=`.
Tidak ada endpoint `DELETE` untuk transaksi.

## Loket & Timbangan (RS232)

Alur Loket: **1)** ketik nomor polisi (otomatis setelah 0,5 detik atau langsung dengan Enter) → **2)** data kendaraan tampil (asal, waktu masuk, sopir, berat kosong, jenis, ritase, nomor tiket) → **3)** berat:
- **Timbangan terhubung** → berat kotor terbaca otomatis, ada indikator Stabil/Belum stabil; operator memvalidasi lalu **Simpan**. Netto = kotor − berat kosong.
- **Belum terhubung** → nomor polisi tetap sama, berat kotor diinput operator; kolom **Keterangan** terisi bawaan “Perangkat bermasalah” (diubah di Pengaturan Akun, bisa diubah per transaksi); disimpan sebagai sumber *Manual*.
- **Berat kosong belum terdata** → popup meminta berat kosong (opsional disimpan ke data kendaraan).
- Setelah simpan, fokus otomatis kembali ke nomor polisi. Ringkasan tiket dan tautan **Detail & Cetak** tampil sampai petugas mulai mengetik pelat berikutnya.

Koneksi memakai **Web Serial API** (Chrome/Edge desktop, `https` atau `localhost`): browser menampilkan daftar port (mis. COM3) saat menekan *Pilih Port & Hubungkan*. Pengaturan (baud, parity, pola baca, auto-connect, keterangan bawaan) tersimpan **per komputer** (localStorage). Panel *Tes Koneksi* menampilkan data mentah, bacaan stabil/tidak, dan uji format baris. Parser mengenali format umum (`ST,GS,+0012340kg`, `WT:001234 kg`, satuan gram, penanda `US`/`M`), dengan pola regex kustom bila format indikator berbeda.
Mode **Simulasi** (Pengaturan Akun → Sumber Data) menghasilkan bacaan contoh untuk demo/uji tanpa perangkat. Protokol indikator asli perlu dicocokkan di lapangan (baud/format) — kirim contoh baris data bila perlu penyesuaian parser.

## Rencana Desktop (belum diimplementasikan)

- **Tauri + sidecar Node**: aplikasi ringan; `next start` (mode standalone) dijalankan sebagai sidecar, UI di webview. Serial dapat dibaca langsung oleh shell desktop dan diteruskan ke UI menggantikan Web Serial. Cocok bila ukuran/rasa native penting.
- **Electron (bundel Next)**: Node sudah ada di proses utama, port serial (`serialport`) langsung dipakai; paling sedikit perubahan, tetapi bundel lebih besar. (Pada web, Web Serial sudah cukup untuk Chrome/Edge.)
- Kedua opsi sudah dimungkinkan: logika di `server/services` tidak bergantung Next, UI memanggil `/api/*` lewat `NEXT_PUBLIC_API_BASE_URL`, font di-host sendiri (siap offline). Bila origin UI ≠ origin API, tambahkan `ALLOWED_ORIGINS` dan CORS.

## Catatan Next.js 16

`middleware` kini `proxy`; `params` route bersifat `Promise`. Lihat `node_modules/next/dist/docs/` dan `AGENTS.md`.

## Aset publik di Neon

Beranda memakai foto, ilustrasi, logo, dan ikon lokal dari `public/`. PDF dan tautan aset lama tetap disajikan melalui `/aset/<nama>`. Server membaca objek dari `AWS_ENDPOINT_URL_S3/sitimbang-publik/v1/<nama>`. Saat deploy, isi `AWS_ENDPOINT_URL_S3` sesuai cabang Neon di lingkungan server. Bucket ini dapat dibaca publik. Simpan hanya materi publik di sini. Aplikasi tidak membutuhkan kunci tulis.

Jika Neon tidak tersedia, foto dan logo memakai salinan lokal di `public/`. PDF hanya tersedia dari bucket. Periksa header `X-Asset-Source` pada respons `/aset/` untuk melihat sumber berkas. Peta masih menggunakan iframe Google Maps. Pengaturan ini terpisah dari koneksi PostgreSQL melalui `DATABASE_URL`.

| Objek di v1 | Sumber |
| --- | --- |
| kawasan.jpg | [Kompas.com](https://regional.kompas.com/read/2023/07/30/180251978/pltsa-putri-cempo-menanti-teknologi-baru-pengelolaan-sampah-kota-solo?page=all) |
| kunjungan.jpg | [Pemkot Surakarta, April 2025](https://surakarta.go.id/detail-berita/menteri-lhk-tinjau-pltsa-putri-cempo-apresiasi-inovasi-pengelolaan-sampah-kota-surakarta-1942) |
| peninjauan.jpg | [Pemkot Surakarta, November 2026](https://surakarta.go.id/detail-berita/wamen-lh-tinjau-tpa-putri-cempo-soroti-operasional-pltsa-dan-mitigasi-kebakaran-3057) |
| cempo-diagram.pdf | [Jurnal Bengawan Solo](https://jurnal.surakarta.go.id/index.php/jbs/article/download/23/42/132) |
| cempo-kajian.pdf | [BRIDA Surakarta](https://brida.surakarta.go.id/e-riset/uploads/riset/Laporan_Akhir_PLTSa_Surakarta_2023.pdf) |

## Publikasi Putri Cempo

Jalankan `npm run db:migrate` dengan koneksi Neon yang dikonfigurasi untuk membuat tabel `sitimbang_artikel`. Admin aktif dapat membuka `/kelola-publikasi` untuk membuat, mengedit, menerbitkan, menarik, atau menghapus artikel. Pilih status Draf untuk menyembunyikan artikel dari daftar dan halaman detail publik. Daftar di `/publikasi` diurutkan berdasarkan tanggal terbit terbaru.

## Google Search Console

Integrasi ini berjalan di komputer pengelola dan hanya meminta izin baca. Gunakan akun Google yang memiliki akses ke properti domain `tpaputricempo.site` atau awalan URL `https://www.tpaputricempo.site/`.

1. Aktifkan Search Console API pada proyek Google Cloud dan buat klien OAuth bertipe **Desktop app**.
2. Simpan JSON klien di `.credentials/google-search-console.json`. Simpan folder ini di komputer lokal, di luar Git dan paket distribusi.
3. Jalankan `npm run gsc:login` dan setujui akses melalui browser di komputer yang sama. Setelah berhasil, token untuk memperbarui akses disimpan di `.credentials/gsc-token.json`. Ulangi login jika akses kedaluwarsa atau dicabut.

| Perintah | Hasil |
| --- | --- |
| `npm run gsc:overview` | Klik, tayangan, CTR dan posisi rata-rata di Google Web selama 28 hari hingga tiga hari lalu |
| `npm run gsc:keywords` | Hingga 20 kueri dengan klik terbanyak pada periode yang sama |
| `npm run gsc:pages` | Hingga 20 URL dengan klik terbanyak pada periode yang sama |
| `npm run gsc:sitemap` | Status sitemap yang terdaftar untuk properti terpilih |
| `npm run gsc:inspect -- /publikasi/1` | Status indeks URL menurut Google, termasuk waktu perayapan terakhir bila tersedia |

Laporan pencarian menggunakan tanggal zona waktu Pasifik. Inspeksi membaca indeks Google dan tidak mengirim permintaan pengindeksan.
