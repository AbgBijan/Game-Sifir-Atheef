# Sifir Zombi 🧟🎯

Permainan tembak orang-pertama (FPS) untuk belajar **sifir (darab)**.

- Soalan seperti `6 × 7 = ?` muncul di atas skrin.
- Sasaran bernombor terapung di depan. **Tembak jawapan yang betul.**
- Tembak jawapan **salah** → sasaran itu bertukar jadi **zombi** yang berjalan ke arah kamu.
- Tembak zombi sebelum ia sampai. Kena gigit → hilang nyawa ❤️. Nyawa habis → permainan tamat.
- Pilih sifir (1–12) dan tahap (Mudah / Sederhana / Sukar). Tahap Sederhana & Sukar ada had masa setiap soalan.
- Selepas 2 kali salah, petunjuk diberi. Di akhir permainan, senarai sifir yang salah dipaparkan untuk ulang kaji, dan soalan yang salah akan diulang lebih kerap.

## Kawalan
- **Telefon:** leret skrin untuk membidik, tekan butang merah **TEMBAK**. Pusingkan telefon ke sisi.
- **Komputer:** klik skrin, gerak tetikus untuk bidik, klik / Space untuk tembak, Esc atau P untuk rehat.

## Cara pasang di Android
1. **APK:** Setiap kali kod berubah, GitHub Actions membina `SifirZombi.apk` dan meletakkannya di Release **apk-latest**
   (tab *Releases* repo ini). Muat turun di telefon, buka, dan benarkan "pasang dari sumber tidak diketahui".
2. **Tanpa APK (PWA):** hoskan folder `www/` (cth. GitHub Pages), buka di Chrome Android → menu ⋮ → *Add to Home screen*.
   Ia berfungsi tanpa internet selepas dibuka kali pertama.

## Ubah suai
Semua kod ada dalam `www/index.html`. Tukar nama pemain di `PLAYER_NAME`, dan tetapan tahap di `DIFF`.

## Jalankan secara lokal
```
python3 -m http.server -d www 8000
# buka http://localhost:8000
```
