-- Jalankan sekali setelah migrasi. Jangan menimpa perubahan editor.
INSERT INTO public.sitimbang_artikel (judul, ringkasan, isi, lampiran)
SELECT
  'Kajian BRIDA 2023 tentang PLTSa Putri Cempo Surakarta',
  'Bagaimana ketersediaan sampah dan kerja sama antarwilayah memengaruhi operasional PLTSa Putri Cempo? Kajian BRIDA Surakarta membahas pertanyaan ini beserta dampak sosial, ekonomi, dan lingkungan.',
  $isi$Laporan akhir tahun 2023 ini mengulas peran Pembangkit Listrik Tenaga Sampah (PLTSa) di TPA Putri Cempo dalam pengelolaan sampah Kota Surakarta. Salah satu pertanyaan yang dikaji adalah seberapa besar pasokan sampah yang tersedia dari wilayah sekitar, termasuk Sukoharjo, Karanganyar, dan Boyolali.

Kajian ini juga membahas dampak pembangunan pembangkit bagi masyarakat dan lingkungan, serta peran pemerintah daerah dan pihak lain dalam menjaga keberlanjutan operasionalnya.

Untuk memahami proses gasifikasi, pembaca dapat membuka halaman 12 pada berkas PDF. Laporan lengkap yang tersedia melalui BRIDA Surakarta terdiri dari 208 halaman.$isi$,
  'cempo-kajian.pdf'
WHERE NOT EXISTS (
  SELECT 1 FROM public.sitimbang_artikel
  WHERE lampiran = 'cempo-kajian.pdf' OR judul = 'Kajian BRIDA 2023 tentang PLTSa Putri Cempo Surakarta'
);
