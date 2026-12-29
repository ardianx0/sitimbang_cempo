# SiTimbang Desktop 0.1.0

Aplikasi loket Windows x64 menggunakan Electron 45.8.2. Login membuka dashboard internal. Landing page dan publikasi tetap di web. Satu profil Windows di satu komputer terikat pada satu akun admin dan satu identitas loket. Jangan menyalin profil yang sama ke dua loket aktif.

## Sebelum memasang di loket

1. Siapkan cadangan database pusat. Uji migrasi `src/server/db/migrations/0005_desktop.sql` di cabang uji Neon dengan `npm run db:migrate` dari akar proyek. Migrasi menyiapkan daftar perangkat, tanda terima dan daftar perubahan delapan tabel operasional. Pemuatan awal membaca seluruh riwayat. Jadwalkan migrasi produksi saat beban rendah. Gunakan migrasi SQL agar trigger ikut terpasang.
2. Terapkan migrasi pada database tujuan dan rilis server Next.js yang menyertakan `/api/desktop` serta `/api/desktop/perangkat`. Installer mengarah ke [website SiTimbang](https://www.tpaputricempo.site). Selama versi server ini belum aktif, aktivasi pertama tidak dapat selesai. Database dan rahasia autentikasi pusat hanya dikonfigurasi pada server.
3. [Unduh SiTimbang-Setup-0.1.0-x64.exe](https://github.com/ardianx0/sitimbang_cempo/releases/download/desktop-v0.1.0/SiTimbang-Setup-0.1.0-x64.exe) dan [periksa SHA-256](https://github.com/ardianx0/sitimbang_cempo/blob/desktop-v0.1.0/README.md#cara-instalasi). Jalankan installer pada PC Windows x64 uji, pilih folder pemasangan, lalu ikuti petunjuk hingga selesai. Installer ini belum ditandatangani. Verifikasi penerbit dan tanda tangan pada distribusi resmi. Pembaruan otomatis memerlukan layanan rilis HTTPS, konfigurasi UPDATE_FEED saat build, metadata rilis dan penandatanganan. Build ini menggunakan pembaruan manual.
4. Pastikan jam komputer benar. Login online untuk mendaftarkan loket dan mengambil data master serta transaksi. Periksa identitas loket dan sinkronisasi terakhir dengan F8. Akses offline berlaku tujuh hari sejak login online terakhir. Setelah itu hubungkan internet dan login lagi dengan akun yang sama. Data antrean tetap di disk saat akses habis.
5. Di **Pengaturan Akun**, pilih port dan sesuaikan baud rate serta protokol timbangan. Uji di perangkat sebenarnya sebelum memakai data operasional. Untuk mencetak, buka detail tiket, pilih **Cetak Tiket**, gunakan driver printer Windows dengan kertas 80 mm dan nonaktifkan header serta footer. Lebar isi maksimal 70 mm.
6. Di **Pusat Sinkronisasi**, pilih folder backup pada media terpisah. Periksa waktu cadangan pertama. Pastikan media tersedia dan cukup ruang. Backup berjalan tiap 30 menit selama aplikasi aktif. Kelola retensi salinan secara berkala. Gunakan enkripsi disk dan batasi akses akun Windows serta media cadangan karena data operasional SQLite tidak dienkripsi oleh aplikasi. Token dan pemeriksa sandi dilindungi oleh penyimpanan kunci sistem pada build terpasang.
7. Uji putus internet, penimbangan manual, koreksi, cetak dan sambung kembali pada lingkungan uji. Pastikan tiket muncul satu kali di web. Admin web dapat menangguhkan dan mengaktifkan loket melalui **Pengaturan Akun**. Perangkat offline baru mengetahui penangguhan ketika tersambung kembali. Kontrol ini mengatur akses sinkronisasi, bukan penghapusan data dari jarak jauh.

## Operasional

- F2 membuka loket, F8 membuka sinkronisasi dan F11 beralih layar penuh. Tombol tutup menyembunyikan jendela ke tray. Gunakan **Keluar** di tray untuk menghentikan aplikasi. Keluar dari akun menghentikan sinkronisasi sampai login berikutnya.
- SQLite menyimpan salinan pusat, perubahan lokal dan penghitung tiket. PGlite di memori menjalankan aturan operasional yang sama dengan website. Saat dibuka ulang, aplikasi membangun kembali tampilan data dari SQLite. Pesan berhasil baru muncul setelah antrean, nomor tiket dan penghapusan draf disimpan dalam satu transaksi dengan WAL dan synchronous FULL. Draf membantu mencari ulang plat. Verifikasi ulang kendaraan, berat serta tujuan setelah pemulihan.
- Setiap tiket memiliki nomor per loket per tanggal WIB. Nomor ritase offline bersifat sementara sampai pusat mengalokasikannya. Pusat menetapkan ritase menurut urutan penerimaan dan menyimpan waktu penimbangan asli. Jangan gunakan nomor ritase offline sebagai nomor tiket.
- Sinkronisasi berjalan setelah perubahan dan setiap 20 detik selama login. Satu putaran mengirim maksimal 100 operasi secara berurutan. Setelah semua operasi berhasil, aplikasi menarik perubahan pusat per 300 baris. Pembaruan profil dan sandi perlu internet. Setelah perubahan sandi, login online kembali.
- Konflik menghentikan antrean agar data terkait tetap berurutan. Di F8, periksa operasi pertama, nilai asal dan nilai pusat. Perubahan master dapat dikirim ulang setelah konfirmasi jika nilai pusat tersedia. Salinan pusat bisa dipilih bila hanya tersisa satu operasi master. Saat tiket atau koreksi konflik, jangan hapus database atau paksa perubahan. Periksa data dengan admin pusat, cocokkan berdasarkan bukti penimbangan lalu ulangi sinkronisasi. Konflik yang tidak dapat direkonsiliasi di UI perlu pemeriksaan teknis. Simpan backup.
- File utama di folder userData Electron pada profil Windows bernama `loket.sqlite`. Jika komputer padam, buka kembali dengan profil yang sama. Jangan hapus file WAL atau SHM. Bila penyimpanan gagal, hentikan aplikasi termasuk tray dan amankan seluruh direktori asli. Pulihkan salinan terverifikasi ke direktori profil bersih sebagai `loket.sqlite` tanpa mencampur file pendamping lama. Login online, cek saldo antrean dan cocokkan nomor terakhir dengan pusat sebelum membuat tiket baru. Perubahan sesudah backup terakhir yang belum terkirim dapat hilang jika media rusak. Gunakan UPS.

## Pengembangan dan pengujian

Dengan Node.js 24, jalankan dari akar repository.

```sh
npm ci
npm --prefix desktop ci
npm --prefix desktop run build
npm --prefix desktop start
npm --prefix desktop run win
```

Perintah start dengan konfigurasi standar menghubungi layanan pusat. Untuk uji otomatis, gunakan server uji di loopback yang terhubung ke database uji terpisah dengan migrasi dan akun seed admin.tes. Tes membuat transaksi dan perangkat uji. Hindari menjalankan pada server lokal yang memakai database produksi.

```sh
export DESKTOP_TEST_SERVER=http://127.0.0.1:3293
npm --prefix desktop test
npm --prefix desktop run test:power
DESKTOP_TEST_ASAR=1 npm --prefix desktop run test:power
```

Tes power mematikan paksa proses Electron uji dengan profil sementara. Pengujian 29 Desember 2026 menggunakan PostgreSQL lokal dan server Next.js salinan dengan pemeriksaan hostname disesuaikan pada salinan. Tes mencakup pengiriman berulang setelah respons terputus, perubahan plat pusat, konflik tara, penangguhan perangkat, backup, penghentian paksa saat offline, login ulang, draf, tiket dan emulasi cetak. Arsip ASAR Windows juga dijalankan dengan runtime macOS. Pengujian ini belum mencakup listrik padam secara fisik, Keychain atau DPAPI produksi, instalasi Windows, timbangan dan printer fisik.
