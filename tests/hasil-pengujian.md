# Pengujian SiTimbang Putri Cempo · 29 Desember 2026

Pengujian memakai salinan aplikasi, Chrome lokal dan PostgreSQL sementara. Pada salinan saja, pemeriksaan nama host Neon disesuaikan agar menerima localhost. Data produksi tidak digunakan. Build Next.js dengan Webpack dan pemeriksaan TypeScript berhasil. ESLint menemukan empat peringatan variabel tidak terpakai di skrip .github/modernize dan tidak menemukan error.

## Fungsi

37 tes Vitest dan 20 tes Playwright lulus. Sembilan skenario baru ada di [crud.spec.ts](e2e/crud.spec.ts).

| Area | Pemeriksaan |
| --- | --- |
| Akses | Login, pengalihan halaman privat, logout, profil, perubahan dan pemulihan sandi akun uji, ekspor tanpa sesi |
| Kendaraan | Tambah, cari pelat, ubah data dan status, pindah kelompok, hapus, pertahankan riwayat armada yang sudah bertransaksi |
| Kelompok dan tujuan | Tambah, ubah, nonaktifkan, hitung armada dan tonase, cek tujuan di loket dan kedua grafik |
| Loket | Simulasi, input manual, tara kosong, validasi netto, pelat ganda, 25 tiket paralel, 5 ritase paralel |
| Riwayat | Koreksi dan jejak audit, pencarian dan filter. Transaksi tidak menyediakan operasi hapus |
| Artikel | Draf, penerbitan, detail publik, sitemap, kembali ke draf, hapus, validasi pilihan PDF |
| Excel | Buka hasil ekspor kendaraan, transaksi, dashboard dan form harian dengan ExcelJS, cek lembar kerja dan baris |

Enam permintaan pendaftaran kendaraan sekaligus sempat menghasilkan nomor urut bentrok. Perbaikan mengunci alokasi nomor di dalam transaksi PostgreSQL untuk setiap kombinasi kelompok dan kecamatan. Pembuatan kode kelompok juga diserialkan. Tes regresi mencakup pendaftaran dan pemindahan enam kendaraan ke kelompok yang sama.

## Performa lokal

Data simulasi mencakup 316 armada, 5.390 transaksi selama rentang 46 hari dan enam koreksi. Pengukuran HTTP mencakup pembacaan seluruh respons setelah satu permintaan pemanasan per rute. P95 adalah waktu yang mencakup 95% permintaan tercepat. Uji gabungan menjalankan delapan klien dengan masing-masing 30 permintaan bergantian ke lima API.

| Rute | Permintaan | Median (ms) | P95 (ms) | Maksimum (ms) |
| --- | ---: | ---: | ---: | ---: |
| / | 30 | 2.5 | 5.8 | 7.2 |
| /publikasi | 30 | 1.2 | 1.4 | 1.6 |
| /analitik | 30 | 4.8 | 7.7 | 8.1 |
| /api/dashboard?periode=bulan | 30 | 5.4 | 6.5 | 7.5 |
| /api/armada/cari?plat=AD9012QA | 30 | 1.6 | 1.8 | 2.3 |
| /api/transaksi | 30 | 5.2 | 6.2 | 7.7 |
| /api/kelompok | 30 | 4.1 | 4.9 | 5.4 |
| /api/armada | 30 | 2.0 | 2.8 | 3.1 |
| Gabungan | 240 | 10.6 | 19.4 | 33.4 |

Waktu ekspor berikut berasal dari satu pengunduhan per jenis.

| Ekspor | Durasi (ms) |
| --- | ---: |
| /api/dashboard/export | 121 |
| /api/armada/export | 55 |
| /api/transaksi/export | 1045 |
| /api/laporan/form-harian?tanggal=2026-01-01 | 34 |

## Tampilan

Setiap halaman dibuka sekali per ukuran layar di Chrome pada tinggi 850 piksel. LCP mengukur kemunculan elemen konten terbesar dan CLS mengukur pergeseran tata letak. Observasi berakhir 850 ms setelah peristiwa load. Seluruh halaman mengembalikan HTTP 200 tanpa pengalihan, error JavaScript yang tidak tertangani atau luapan horizontal pada dokumen.

| Halaman | LCP 390px (ms) | CLS 390px | LCP 1440px (ms) | CLS 1440px |
| --- | ---: | ---: | ---: | ---: |
| / | 128 | 0.000 | 92 | 0.000 |
| /publikasi | 36 | 0.000 | 40 | 0.000 |
| /analitik | 304 | 0.000 | 312 | 0.000 |
| /dashboard | 60 | 0.017 | 56 | 0.006 |
| /loket | 44 | 0.003 | 40 | 0.002 |
| /data-penimbangan | 44 | 0.000 | 72 | 0.027 |
| /kendaraan | 120 | 0.001 | 116 | 0.021 |
| /riwayat | 44 | 0.000 | 72 | 0.027 |
| /kelompok-armada | 40 | 0.000 | 40 | 0.000 |
| /pengaturan-akun | 64 | 0.000 | 64 | 0.000 |
| /tujuan-sampah | 40 | 0.018 | 40 | 0.006 |
| /kelola-publikasi | 52 | 0.000 | 48 | 0.000 |

Sebelum penyesuaian ruang muat, CLS dashboard desktop tercatat 0,168 dan pengaturan akun seluler 0,148. Hasil ini merupakan pengamatan lokal. Kecepatan perangkat pengguna, jaringan seluler, latensi Neon, cold start Vercel, unduhan PDF dari bucket produksi dan koneksi timbangan RS232 fisik belum diukur.

Untuk menjalankan kembali tes fungsi, siapkan database uji kosong khusus sesuai README. Jalankan npm test, build dengan database uji yang sama, lalu npm run test:e2e. Playwright memerlukan TEST_DATABASE_URL dan port 3101 yang bebas. Tes mengubah data dan mengosongkan tabel transaksi.
