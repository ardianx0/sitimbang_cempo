# PROMPT UNTUK AI AGENT — Bangun Website "SiTimbang Cempo"

> Salin seluruh isi file ini sebagai instruksi awal ke AI agent (Claude Code / Cursor / dsb.).
> Taruh di root project: folder UI Stitch di `design/` dan file `armada_seed.json` di `seed/`.

---

## 0. PERAN & TUJUAN

Kamu adalah senior full-stack engineer. Bangun **website** sistem informasi penimbangan sampah
**SiTimbang Cempo** untuk **UPTD TPA Putri Cempo, Dinas Lingkungan Hidup Kota Surakarta**.

Fokus **sekarang hanya website**. Aplikasi desktop (Tauri/Electron) dibuat **belakangan**, jadi kode harus
disiapkan agar mudah dibungkus desktop nanti (lihat §9). **Jangan** membuat aplikasi desktop sekarang.

Bahasa antarmuka: **Bahasa Indonesia**. Zona waktu: **Asia/Jakarta (WIB)**. Locale `id-ID`.

---

## 1. TECH STACK (WAJIB)

| Lapisan | Pilihan |
|---|---|
| Framework | **Next.js** (App Router) + **TypeScript** strict |
| Styling | **Tailwind CSS** — token warna/font/radius diambil dari desain Stitch (§3) |
| Database | **PostgreSQL di Neon** (serverless). Akses lewat `.env` |
| ORM / migrasi | **Drizzle ORM** + `drizzle-kit` (migrasi SQL tersimpan di repo) |
| Validasi | **Zod** untuk semua input (form dan API) |
| Auth | Sesi cookie `httpOnly` ditandatangani (`jose`), password di-hash (`bcryptjs`/`argon2`). Tanpa NextAuth |
| Excel | `exceljs` (server-side) |
| Ikon | Material Symbols Outlined (sesuai desain) |
| Font | Inter + Source Code Pro (sesuai desain) |

Jangan menambah dependensi besar yang tidak perlu. Tidak ada MySQL/XAMPP lagi — itu hanya draft awal.

### `.env` (buat `.env.example` tanpa rahasia, dan pastikan `.env` ada di `.gitignore`)

```
# Neon — koneksi pooled untuk aplikasi, direct (unpooled) untuk migrasi
DATABASE_URL="postgresql://USER:PASS@HOST-pooler.neon.tech/DB?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://USER:PASS@HOST.neon.tech/DB?sslmode=require"

AUTH_SECRET="isi-dengan-string-acak-minimal-32-karakter"
SEED_ADMIN_USERNAME="admin.tpacempo"
SEED_ADMIN_PASSWORD="ganti-saya"

# Perangkat timbangan: simulated | disabled  (protokol asli belum ditentukan)
SCALE_MODE="simulated"
APP_TIMEZONE="Asia/Jakarta"
```

Semua akses database **hanya di server** (Route Handler / Server Action). Jangan pernah mengirim
`DATABASE_URL` ke client.

---

## 2. SUMBER DESAIN (WAJIB DIIKUTI)

Folder hasil Stitch ada di `design/stitch_sitimbang_cempo_weighbridge_system/`. Tiap layar berisi
`code.html` (Tailwind) yang menjadi **acuan visual dan struktur pixel-level**. Baca semuanya dulu.

| Folder desain | Route Next.js |
|---|---|
| `login_sitimbang_cempo` | `/login` |
| `dashboard_operasional` | `/dashboard` |
| `loket_penimbangan` + `loket_penimbangan_data_diterima` | `/loket` (dua state dari satu halaman) |
| `data_penimbangan` | `/data-penimbangan` |
| `detail_penimbangan` | `/data-penimbangan/[id]` (juga dipakai dari Riwayat; layout siap cetak) |
| `riwayat_penimbangan` | `/riwayat` |
| `data_kendaraan` | `/kendaraan` |
| `kelompok_armada` | `/kelompok-armada` |
| `pengaturan_akun` | `/pengaturan-akun` |

Aset logo: `image_523d18.png/screen.png` (logo DLH Kota Surakarta) dan `image_20f8f6.png/screen.png`
(lambang Kota Surakarta). Salin ke `public/` dengan nama jelas (`logo-dlh.png`, `lambang-surakarta.png`).

Aturan porting desain:
1. Pecah `code.html` menjadi komponen React yang dapat dipakai ulang: `AppShell` (sidebar + topbar + breadcrumb +
   jam WIB berjalan), `PageHeader`, `StatCard`, `DataTable`, `FilterBar`, `Modal`, `StatusBadge`, `Pagination`,
   `EmptyState`, `ConfirmDialog`.
2. Pindahkan blok `tailwind.config` dari HTML ke `tailwind.config.ts` (warna `deep-forest #14532D`,
   `brand-green #238B57`, `light-primary`, `light-secondary #1B6E44`, container success/warning/error/info,
   radius, durasi transisi `state-change`). Pertahankan semua nama token.
3. Pertahankan `darkMode: 'class'` pada konfigurasi, tetapi **mode gelap tidak wajib** diimplementasikan sekarang.
4. Tampilan harus responsif (sidebar menjadi drawer di layar kecil), fokus-visible dan kontras aksesibel seperti desain.
5. **Hapus semua angka dan label "Data Ilustrasi Prototipe"** — ganti dengan data nyata dari database. Jika data
   kosong, tampilkan `EmptyState` yang rapi, bukan angka palsu.
6. Jangan menambah halaman atau fitur di luar tabel di atas, kecuali yang disebut eksplisit di prompt ini.

---

## 3. MODEL DOMAIN — PERLU DIPAHAMI (hasil telaah)

Sistem asalnya adalah **formulir kertas harian** "Armada Angkutan Sampah Kelurahan". Desain Stitch
mengubahnya menjadi **transaksi tiket per ritase di jembatan timbang**. Keputusan final:

- **Satu transaksi = satu ritase = satu tiket** (`TKT-YYYYMMDD-NNNN`, nomor urut harian, reset tiap hari, unik).
  Satu armada boleh punya banyak transaksi per hari (multi-ritase).
- **Berat Netto adalah nilai utama dan diterima langsung dari perangkat timbangan.** Sistem **TIDAK**
  mengurangi berat kosong lagi. (Ini menjawab asumsi lama "bruto − kosong": tidak berlaku.)
  `berat_kosong` di master armada hanya **referensi**, dipakai untuk auto-isi dan sanity check, bukan untuk rumus.
- Bruto dan tara perangkat **opsional** (hanya informasi di halaman Detail bila perangkat mengirim).
- Sumber data transaksi: `TIMBANGAN` (otomatis), `MANUAL` (cadangan, **wajib alasan**), `IMPOR`.
- Status transaksi: `TERSIMPAN`, `MENUNGGU_VALIDASI`. Status audit pada Riwayat: `TERARSIP`, `TERKOREKSI`
  (diturunkan dari ada/tidaknya catatan koreksi).
- Akun: **satu akun pengelola (admin)** sesuai halaman Pengaturan Akun. Operator pada tiket hanya teks nama
  (default nama akun yang login).
- Kompatibilitas formulir kertas lama: sediakan laporan **"Form Harian"** (§6) yang menyajikan data per armada per
  hari dengan kolom JAM I–IV, BERAT 1–4, JMLH — dihitung dari transaksi (ritase ke-1 s.d. ke-4+).

---

## 4. SKEMA DATABASE (PostgreSQL / Drizzle)

Buat skema + migrasi untuk tabel berikut (nama kolom `snake_case`, PK `uuid` default `gen_random_uuid()`
kecuali disebut lain, semua waktu `timestamptz`):

**`kecamatan`** — `id serial`, `nama unique`. Isi: Banjarsari, Jebres, Pasar Kliwon, Serengan, Laweyan.

**`kelompok_armada`** — `id serial`, `kode unique` (KLP-01..06), `nama`, `keterangan`, `tipe` enum(KELURAHAN, INSTANSI, UMUM),
`aktif bool default true`.

**`jenis_kendaraan`** — `id serial`, `kode unique`, `nama`, `berat_kosong_standar_kg int null`.

**`armada`** (= halaman Data Kendaraan)
`id`, `kelompok_id fk`, `kecamatan_id fk null`, `jenis_id fk null`, `urutan int`,
`no_pol text null` (**bukan unique**), `no_pol_norm text null` (huruf besar tanpa spasi, untuk pencarian, **index**),
`nama_rute text null`, `kelurahan_asal text null`, `sopir text null`, `alamat_asal text null`,
`berat_kosong_kg int null`, `status` enum(AKTIF, PERAWATAN) default AKTIF, `keterangan text null`,
`perlu_verifikasi bool default false`, `catatan_verifikasi text[] default '{}'`, `created_at`, `updated_at`.

**`perangkat_timbang`** — `id`, `kode unique` (mis. `WB-PC-01`), `nama` (`Jembatan Timbang Utama 01`),
`protokol text null`, `status` enum(TERHUBUNG, TERPUTUS, MENUNGGU_KONFIGURASI) default MENUNGGU_KONFIGURASI.

**`users`** — `id`, `username unique`, `password_hash`, `nama`, `email null`, `telepon null`, `unit_kerja null`,
`role` enum(ADMIN) default ADMIN, `aktif`, `created_at`.

**`transaksi_timbang`**
`id`, `no_tiket text unique`, `tanggal date`, `ritase_ke int` (urutan armada pada tanggal itu),
`armada_id fk`, **snapshot saat transaksi** (`no_pol`, `sopir`, `kelompok_nama`, `kecamatan_nama`, `kelurahan_asal`, `jenis_nama`),
`berat_netto_kg int not null CHECK > 0`, `berat_bruto_kg int null`, `berat_tara_kg int null`, `berat_kosong_ref_kg int null`,
`sumber` enum(TIMBANGAN, MANUAL, IMPOR), `alasan_manual text null` (wajib bila MANUAL — CHECK constraint),
`status` enum(TERSIMPAN, MENUNGGU_VALIDASI), `waktu_perangkat timestamptz`, `waktu_server timestamptz default now()`,
`perangkat_id fk null`, `operator_nama text`, `audit_id text unique` (`AUD-YYYYMMDD-NNNN`), `created_by fk users`.
Index: `(tanggal)`, `(armada_id, tanggal)`, `(no_pol)`.

**`koreksi_transaksi`** (jejak audit, tidak pernah dihapus)
`id`, `transaksi_id fk`, `berat_lama_kg`, `berat_baru_kg`, `alasan not null`, `dikoreksi_oleh`, `waktu`.
Koreksi mengubah `berat_netto_kg` pada transaksi **dan** menulis baris di sini dalam satu transaksi DB.

**`tiket_counter`** — `tanggal date PK`, `terakhir int`. Penomoran tiket **atomik**:
`INSERT ... ON CONFLICT (tanggal) DO UPDATE SET terakhir = tiket_counter.terakhir + 1 RETURNING terakhir`
di dalam transaksi DB yang sama dengan insert transaksi (hindari nomor ganda).

Sediakan **view/query** agregat (Drizzle `sql` atau view SQL): total netto per hari/7 hari/bulan, per kecamatan,
per kelompok armada, jumlah ritase, jumlah kendaraan unik bertransaksi, dan view "Form Harian".

Skrip npm: `db:generate`, `db:migrate`, `db:seed` (master + admin), `db:seed:demo` (opsional, transaksi contoh
**diberi tanda jelas sebagai demo** dan tidak dijalankan otomatis).

---

## 5. SEED DATA MASTER

File `seed/armada_seed.json` berisi hasil ekstraksi formulir asli: `kecamatan`, `grup_armada` (6 kelompok KLP-01..06
sesuai desain), `jenis_kendaraan`, dan **316 armada**. Baca JSON ini lewat skrip `db:seed` (idempoten, boleh dijalankan ulang).

Catatan penting tentang data:
- **18 armada ditandai `perlu_verifikasi: true`** (plat ganda, plat kosong, berat kosong kosong, plat tidak lengkap).
  Seed **apa adanya**, jangan "memperbaiki" sendiri. Tampilkan badge kecil "Perlu verifikasi" di tabel Data Kendaraan
  dan beri filter cepat untuk menampilkannya (satu-satunya tambahan UI yang diizinkan).
- `no_pol` **tidak unik**. Ada plat ganda nyata (AD 8406 XA, AD 8239 XA, AD 8060 XA, AD 1735 KP) dan banyak plat
  dengan angka sama tetapi huruf belakang beda (mis. AD 9579 CU/BU/DU).
- Beberapa armada **tanpa plat** (mis. Gajahan 2, Kerten 3, Pajang 6, tiga armada "kotoran" Dinas Perdagangan,
  satu L300 Umum). Mereka tetap sah di master dan harus bisa dipilih lewat pencarian nama/rute/sopir.
- `berat_kosong_kg` bisa `null` (Manahan 3, Pajang 6). Jangan crash; tampilkan "—".
- Admin awal dibuat dari `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD` (jangan hard-code password di repo).
- Perangkat awal: `WB-PC-01`, "Jembatan Timbang Utama 01", status `MENUNGGU_KONFIGURASI`.

---

## 6. FITUR PER HALAMAN

**Login** — form username + password, "Ingat sesi saya", pesan error generik, rate-limit sederhana per IP/username,
redirect ke `/dashboard`. Semua halaman lain dilindungi `middleware` (redirect ke `/login`).

**Dashboard** — kartu: Total Berat Netto Hari Ini (+ pembanding kemarin), Total Data Penimbangan (ritase), Total Kendaraan
Bertransaksi (+ rata-rata ritase/kendaraan), Total Armada Terdaftar, Total Sampah Bulan Ini (+ pembanding bulan lalu),
Status Perangkat Timbangan (+ tombol "Buka Stasiun" → `/loket`). Grafik: tren netto 7 hari dan volume bulanan tahun berjalan.
Filter periode (Hari Ini / 7 Hari / Bulan Ini), tombol Segarkan, Ekspor Laporan (Excel). Semua dari query nyata; nol bila kosong.

**Loket Penimbangan** (halaman inti) — alur:
1. Input nomor polisi → normalisasi (huruf besar, abaikan spasi/strip) → **Muat Data Kendaraan**.
2. Jika **satu** cocok: isi otomatis Jenis, Kelompok Armada, Kecamatan·Asal, Sopir, Berat Kosong (referensi).
   Jika **lebih dari satu** cocok (plat ganda): tampilkan daftar pilihan (nama rute / sopir / kelompok) dan wajib memilih satu.
   Jika **tidak ada**: pesan jelas + pencarian alternatif berdasarkan nama rute/sopir (untuk armada tanpa plat).
3. Panel Pembacaan Timbangan: status sistem (Terhubung / Terputus / Menunggu Konfigurasi / Menunggu Data / Data Diterima /
   Menunggu Validasi / Transaksi Tersimpan). Bila `SCALE_MODE=simulated`, tampilkan badge **"Simulasi Data Aktif"** dan
   hasilkan bacaan netto simulasi yang stabil; bila `disabled`, tampilkan "Menunggu Konfigurasi".
4. Pratinjau Tiket + nomor tiket berikutnya → tombol **Validasi & Simpan Tiket**.
5. Panel **Input Berat Netto Manual (cadangan)**: netto (kg) + alasan wajib → simpan dengan `sumber=MANUAL`.
   Netto dicatat langsung **tanpa** pengurangan berat kosong.
Validasi: netto bilangan bulat > 0 dan ≤ batas wajar (konstanta, mis. 60.000 kg). Jika netto jauh di luar kewajaran
terhadap jenis kendaraan, tampilkan **peringatan** yang bisa dikonfirmasi, bukan blokir.

**Data Penimbangan** — tabel transaksi hari/periode terpilih dengan filter (cari, kecamatan, kelompok, status, tanggal),
paginasi (10/25/50), Export Excel, Export PDF (cukup halaman cetak dengan print-CSS), modal **Tambah Transaksi Manual**
(plat + netto + alasan), tautan Detail.

**Detail Penimbangan** — tiket siap cetak (header instansi, nomor tiket, netto sebagai nilai utama, bruto/tara opsional,
identitas armada & asal, waktu perangkat vs waktu server, perangkat, sumber, operator, ID audit). Tombol Cetak.
Tambahan wajib: tombol **Koreksi Berat Netto** (alasan wajib) yang menulis `koreksi_transaksi`, dan daftar riwayat koreksi.

**Riwayat Penimbangan** — arsip lintas tanggal dengan filter sumber (Timbangan/Manual/Impor), catatan (Asli/Dengan Koreksi),
rentang tanggal, ringkasan (total ritase, total netto, jumlah terkoreksi), Export Excel/PDF.

**Data Kendaraan** — CRUD armada (Tambah, Ubah, ubah status Aktif/Perawatan; hapus = **nonaktifkan**, bukan delete bila sudah
punya transaksi). Filter kelompok, kecamatan, status, pencarian; ringkasan (total, siap operasi, perawatan); Export Excel.
Form menerima plat kosong dan berat kosong kosong.

**Kelompok Armada** — kartu 6 kelompok dengan jumlah armada dan tonase bulan ini (hitung nyata), Tambah/Ubah kelompok,
tautan "Lihat Kendaraan" (filter di `/kendaraan`).

**Pengaturan Akun** — ubah profil (nama, email dinas, telepon, unit kerja) dan ganti kata sandi
(verifikasi sandi lama, minimal 8 karakter, konfirmasi cocok).

**Laporan "Form Harian"** (tambahan, tanpa layar Stitch): di Dashboard/Data Penimbangan sediakan Ekspor Excel
"Form Harian" per tanggal, meniru formulir kertas: baris per armada dikelompokkan per kecamatan (Banjarsari, Jebres,
Pasar Kliwon, Serengan, Laweyan) lalu Sie Angkutan, Sie Kebersihan, Sie Taman, Dinas Perdagangan, Armada Umum; kolom
`NO | NO POL | KELURAHAN/SOPIR | BERAT KOSONG | JAM I–IV | BERAT 1–4 | JMLH`, serta baris **JUMLAH** per kecamatan dan per kelompok.
Pada laporan ini BERAT 1–4 = netto tiap ritase dan JMLH = jumlah netto.

---

## 7. ARSITEKTUR KODE

```
src/
  app/                    # route + layout (tipis)
  components/             # UI hasil porting Stitch
  server/
    db/                   # drizzle client, schema, migrations, seed
    services/             # LOGIKA BISNIS murni TS (tiket, transaksi, armada, laporan, auth)
    scale/                # ScaleAdapter (interface) + SimulatedAdapter + DisabledAdapter
    validators/           # skema Zod bersama
  lib/                    # format tanggal/angka id-ID, util plat, konstanta
design/                   # folder Stitch (jangan diubah)
seed/armada_seed.json
```

- Bisnis logic **hanya** di `server/services` (tanpa import dari `next/*`), dipanggil oleh Route Handler `/api/*` (REST/JSON).
- UI berbicara ke server lewat `/api/*` dengan base URL dari konfigurasi, bukan dengan Server Action yang mengunci ke Next.
  Alasannya: desktop nanti harus bisa memakai API yang sama (§9).
- Format angka `4.280 kg`, tanggal `30 Nov 2026 · 14:22:08 WIB`, tiket `TKT-20261130-0039`. Kumpulkan formatter di `lib/format.ts`.
- Semua tanggal "hari ini" dihitung pada **Asia/Jakarta**, bukan UTC server (cegah tiket salah hari di sekitar 00:00).
- Error handling konsisten (bentuk `{ error: { code, message } }`), loading dan empty state di setiap tabel.

---

## 8. KEAMANAN & KUALITAS

- Semua input divalidasi Zod di server; query selalu terparameter (Drizzle), tanpa SQL string manual dari input.
- Cookie sesi `httpOnly`, `sameSite=lax`, `secure` di produksi. Proteksi CSRF untuk mutasi (cek `Origin`/token).
- Transaksi tidak boleh dihapus; hanya dikoreksi (jejak audit). Tidak ada endpoint DELETE untuk `transaksi_timbang`.
- Jangan log kata sandi/token. Jangan commit `.env`.
- Tes: unit test untuk normalisasi plat, penomoran tiket (termasuk uji konkurensi), validasi netto, dan ringkasan agregat.
  Minimal satu e2e (Playwright): login → loket → simpan tiket → muncul di Data Penimbangan.
- `npm run lint`, `tsc --noEmit`, dan `build` harus lulus.

---

## 9. KESIAPAN DESKTOP (Tauri/Electron — NANTI, jangan dibuat sekarang)

Hanya pastikan desainnya tidak menghalangi:
- Interface `ScaleAdapter { connect(); onReading(cb); disconnect(); status() }` agar nanti dapat diisi adapter
  **serial/TCP** di sisi desktop (browser web tidak bisa membuka port serial/TCP mentah).
- Logika bisnis di `server/services` tidak bergantung pada Next, dan UI memakai `/api/*` dengan `API_BASE_URL` yang dapat diganti.
- Hindari asumsi bahwa halaman hanya dibuka dari browser (mis. jangan mengandalkan `window.location.origin` untuk memanggil API).
- Tulis di README bagian "Rencana Desktop" singkat: opsi Tauri (sidecar Node) vs Electron (bundel Next) tanpa mengimplementasikannya.

---

## 10. URUTAN KERJA & DEFINISI SELESAI

Kerjakan bertahap dan **commit per tahap**. Setelah tiap tahap, jalankan lint/typecheck.

1. Inisialisasi project, Tailwind token, `AppShell`, aset, font. Baca seluruh `design/`.
2. Skema Drizzle + migrasi ke Neon + `db:seed` dari `seed/armada_seed.json` (verifikasi: 316 armada, 6 kelompok, 5 kecamatan).
3. Auth: login, middleware, Pengaturan Akun.
4. Data Kendaraan + Kelompok Armada.
5. **Loket Penimbangan** + penomoran tiket atomik + `ScaleAdapter` simulasi.
6. Data Penimbangan + Detail (cetak) + Koreksi + Riwayat.
7. Dashboard (agregat nyata) + Export Excel + "Form Harian".
8. Tes, README (setup Neon, `.env`, perintah), perapian responsif/aksesibilitas.

**Selesai bila:** seluruh 9 halaman berjalan dengan data nyata dari Neon; tidak ada angka ilustrasi tersisa; simpan tiket (otomatis-simulasi
dan manual) menghasilkan nomor tiket berurutan tanpa ganda; plat ganda memunculkan pemilihan; armada tanpa plat tetap bisa ditimbang
lewat pencarian nama; koreksi tercatat di Riwayat sebagai "Terkoreksi"; semua cek kualitas lulus.

Bila ada keputusan yang tidak tercakup di sini, pilih opsi paling sederhana yang konsisten dengan desain Stitch, lalu catat di
`DECISIONS.md` — jangan berhenti untuk bertanya kecuali menyangkut kehilangan data.
