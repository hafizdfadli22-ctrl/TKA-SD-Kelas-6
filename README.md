# TKA SD Kelas 6

Aplikasi latihan dan ujian online TKA SD kelas 6 untuk guru dan murid, dirancang untuk Web dan APK Android.

## Status pengembangan
- Android WebView dan workflow build APK sudah tersedia.
- Skema database Supabase awal tersedia di `supabase/schema.sql`.
- Integrasi login, kelas, ujian, dan sinkronisasi aplikasi memerlukan URL proyek serta publishable key Supabase.
- Prototipe soal lokal yang lama masih dipertahankan sampai integrasi online selesai.

## Menyiapkan Supabase
1. Buka Supabase Dashboard dan pilih proyek yang sudah dimiliki.
2. Buka **SQL Editor**, tempel seluruh isi `supabase/schema.sql`, lalu jalankan.
3. Buka **Project Settings > API Keys** dan salin **Project URL** serta **Publishable key** (atau `anon` key pada proyek lama).
4. Jangan pernah menaruh **Secret key** atau `service_role` key di aplikasi, browser, APK, atau repository.
5. Buat akun pengguna melalui Supabase Auth. Trigger membuat profil awal dengan role `student`. Untuk akun guru/admin, ubah kolom `role` melalui SQL Editor setelah akun dibuat. Isi kelas murid melalui Dashboard sesuai kebutuhan.

## Akses data
Tabel yang disiapkan: `profiles`, `classes`, `exams`, `questions`, `attempts`, dan `answers`. Row Level Security (RLS) diaktifkan untuk membatasi data berdasarkan akun, kelas, dan kepemilikan ujian.

**Penting:** skema ini adalah fondasi backend. Jangan gunakan untuk ujian sungguhan sebelum integrasi aplikasi, pengujian kebijakan RLS, dan alur penilaian server-side selesai.

## Build APK
Buka tab **Actions**, pilih workflow **Build APK**, lalu jalankan. APK dan laporan verifikasi tanda tangan akan tersedia sebagai artifact setelah workflow berhasil.

## Dokumen
- Skema Supabase: [supabase/schema.sql](supabase/schema.sql)
