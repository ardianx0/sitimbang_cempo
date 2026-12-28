# Catatan Keputusan

Keputusan di luar spesifikasi (dipilih opsi paling sederhana yang konsisten dengan desain Stitch).

## Teknis
1. **Next 16**: `middleware.ts` → `proxy.ts`; `cacheComponents`/`partialPrefetching` dimatikan (tidak diperlukan, menambah kerumitan pada halaman yang seluruhnya dinamis).
2. **Tailwind**: token dipindah ke `tailwind.config.ts` (dimuat lewat `@config`), plugin `@tailwindcss/postcss` menggantikan `@tailwindcss/turbopack` yang tidak lazim.
3. **Font self-host** (`@fontsource*`: Inter, Source Code Pro, Material Symbols) alih-alih `next/font/google`/CDN → build tidak butuh internet, siap offline untuk desktop.
4. **Auth**: `services/auth.ts` murni TS (tanpa `next/*`); cookie ditangani `lib/session.ts`. JWT HS256, sesi 8 jam atau 7 hari bila “Ingat sesi saya”. Rate-limit login **in-memory** (10 gagal/15 menit per IP+user) — cukup untuk satu instance; ganti ke store bersama bila multi-instance.
5. **UI memanggil `/api/*`** (bukan Server Action) lewat `lib/api.ts` agar bisa dipakai klien desktop; halaman berupa Client Component + `useApi`.
6. **CSRF**: tolak mutasi bila `Origin` ≠ host (atau `Sec-Fetch-Site: cross-site`); tanpa header Origin (klien non-browser) diizinkan.
7. **Timbangan RS232 via Web Serial di browser** (bukan server): port serial fisik ada di PC loket. Konsekuensi: berat dikirim klien ke server (operator dipercaya; sumber dicatat TIMBANGAN/MANUAL). Adapter & token server versi awal dihapus. Pengaturan koneksi disimpan per komputer (localStorage), bukan di database.
8. **Ritase & tiket**: `ritase_ke` = maks hari itu + 1 dengan `pg_advisory_xact_lock` per (armada, tanggal) + unique index; nomor tiket lewat `INSERT … ON CONFLICT DO UPDATE … RETURNING` pada `tiket_counter` di transaksi yang sama (rollback tidak meninggalkan lubang). Diuji paralel (25 tiket, 5 ritase).
9. **Seed idempoten**: kunci alami armada = (kelompok, kecamatan, urutan) lewat unique index `armada_posisi_uq`; baris yang sudah ada tidak ditimpa; sandi admin tidak ditimpa saat seed ulang.
10. **Hapus armada** = dinonaktifkan (status Perawatan) bila sudah punya transaksi; dihapus sungguhan bila belum.
11. **Armada berstatus Perawatan** tetap dapat ditimbang (hanya ditandai) agar operasi lapangan tidak terblokir.
12. **Netto = bruto − tara (BERUBAH dari spesifikasi awal “netto apa adanya”, atas permintaan operasional)**: timbangan mengirim berat kotor; server menghitung netto dari berat kosong data kendaraan. Bruto, tara, dan netto disimpan di transaksi (tara = snapshot saat itu). Tanpa tara → error `TARA_KOSONG`, UI meminta operator mengisi (opsional disimpan ke master). Bruto ≤ tara ditolak. Input manual juga berupa berat KOTOR. Koreksi mengubah netto langsung (bruto/tara tetap, ditandai “netto telah dikoreksi”).
12b. **Peringatan netto**: blokir bila netto ≤ 0, bukan bilangan bulat, atau > 60.000 kg; *peringatan yang bisa dikonfirmasi* bila < 50 kg atau > 3× tara (20.000 kg bila tanpa tara). Berlaku juga untuk koreksi.
13. **Tanggal “hari ini” = WIB** (Asia/Jakarta), bukan UTC; kolom `tanggal` bertipe `date`.
14. **Dashboard**: periode memengaruhi kartu netto/ritase/kendaraan + sebaran kelompok/kecamatan/jam; “Total Sampah Bulan Ini” dan tren selalu tetap. Pembanding bulan dihitung pada rentang hari yang sama dengan bulan lalu. “Kendaraan Baru Terdaftar” = armada dibuat > 1 jam setelah gelombang seed awal (agar 316 armada seed tidak tampil sebagai “baru”). Aktivitas per jam diringkas per 2 jam (04–20 WIB).
15. **Form Harian**: dikelompokkan Kecamatan (Banjarsari, Jebres, Pasar Kliwon, Serengan, Laweyan) lalu Sie Angkutan, Sie Kebersihan, Sie Taman, Dinas Perdagangan, Armada Umum; semua armada tampil (baris kosong bila tidak bertransaksi), ritase ke-4 dan seterusnya **dijumlahkan** pada kolom BERAT 4, JAM IV = jam ritase ke-4; ditambah baris JUMLAH per seksi dan JUMLAH KESELURUHAN.
16. **Export PDF** = halaman cetak (`window.print()` + CSS `print:`/`.no-print`), sesuai spesifikasi; **Excel** via ExcelJS dari filter aktif.
17. **Loket** mencari berdasarkan pelat secara otomatis. Jika pelat ganda, petugas memilih kendaraan. Jika belum terdaftar, kendaraan dapat ditambahkan langsung dari loket. Armada tanpa pelat dapat dicari melalui Tambah Transaksi Manual di Data Penimbangan.
18. **Bagian desain yang diperluas**: Modal “Tambah Transaksi Manual”, sidebar menjadi *drawer* di layar < lg, pencarian global topbar tidak dibuat (tidak ada di spesifikasi). Mode gelap belum (kelas `dark` disiapkan).
19. **Tes** memakai `TEST_DATABASE_URL` terpisah dan global-setup otomatis migrasi + seed; tanpa variabel itu tes DB dilewati.
20. Folder desain & seed dipindah ke `design/` dan `seed/` sesuai struktur prompt; `.gitignore` dikoreksi agar `.env.example` ikut ter-commit.

21. **Landing page** di `/` (publik; konten di `src/lib/site.ts`). Alamat “Mojosongo, Jebres” perlu diverifikasi DLH; kontak dikosongkan.
22. **Dashboard** menampilkan status koneksi timbangan milik komputer yang sedang dipakai (server tidak mengetahui koneksi serial di PC lain).

## Belum dikerjakan / catatan
- Protokol timbangan fisik, mode gelap, aplikasi desktop (hanya rencana di README).
- Role selain admin (kolom `role` ada, belum ada pembedaan hak akses).
