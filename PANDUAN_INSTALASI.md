# BUKU BAPAK – Rampa Estate (PWA + GitHub)
Dashboard by Cahyo Yulianto | Data awal 17 Desember 2026

Konfigurasi sesuai persetujuan: repository public `cahyoy4712345-sketch/buku-bapak-rpe`, branch main, data `database.json`.

## Publikasi
1. Ekstrak ZIP. Unggah isi folder `BUKU_BAPAK_RPE/` ke root repo, termasuk .nojekyll jika memungkinkan.
2. Buka Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save.
3. Tunggu GitHub menampilkan URL publikasi. Buka URL tersebut di Chrome atau Safari.
4. Database bersifat public, sehingga pengunjung dapat membaca tanpa token. Simpan/update hanya pengguna berizin tulis pada repo.

## Instalasi
- Android/Chrome: buka URL HTTPS, pilih Instal aplikasi atau menu ⋮ → Tambahkan ke layar utama.
- iPhone/Safari: Bagikan → Tambahkan ke Layar Utama.
- Laptop/Chrome atau Edge: ikon instal dari browser.
- Pemuatan pertama harus online sampai seluruh data dimuat. Offline hanya menggunakan data terakhir yang tersimpan di perangkat.

## Pembaruan data
- Admin: pilih Sinkron terlebih dahulu untuk mendapatkan versi GitHub.
- Buka Update Excel, gunakan workbook dengan template yang sama. Aplikasi memvalidasi dan membuat draft lokal.
- Pada Data & Sumber, pilih Hubungkan akun GitHub. Gunakan fine-grained PAT yang dibatasi pada repo ini dengan izin Contents: Read and write. Token dimasukkan pada aplikasi, bukan chat, tidak masuk kode, database, URL atau localStorage.
- Tekan Simpan draft ke GitHub, tinjau tanggal dan konfirmasi. Jika database berubah sejak draft dibuat, penyimpanan ditolak agar data pengguna lain tidak hilang. Unduh draft, batalkan draft, ambil data terbaru, lalu import Excel kembali.
- Pengunjung membaca versi baru setelah Sinkron atau saat aplikasi aktif berkala / koneksi kembali.
- Database berupa JSON dengan riwayat commit GitHub, bukan transaksi realtime. Draft offline tidak dikirim otomatis tanpa konfirmasi pengelola.

## Catatan
- Semua data produksi dalam database public dapat diakses internet, termasuk riwayat versi GitHub. Jangan memasukkan informasi rahasia atau Excel mentah ke repo.
- Hapus cache perangkat melalui Data & Sumber jika memakai perangkat bersama.
- Tahun sumber 2026 dan format sheet terlampir; tahun atau struktur berbeda perlu penyesuaian.
