# Atheef dan Matematik 🧟🎯

Permainan tembak orang-pertama (FPS) untuk belajar matematik sekolah rendah (KSSR Tahun 2–6).

- Soalan muncul di atas skrin. Sasaran bernombor terapung di depan. **Tembak jawapan yang betul.**
- Tembak jawapan **salah** → sasaran itu bertukar jadi **zombi** yang berjalan ke arah kamu.
  Sesetengah zombi (baju oren 🏃) **berlari** dua kali lebih laju!
- Kena gigit → hilang nyawa ❤️. Nyawa habis → permainan tamat.
- Selepas 2 kali salah, petunjuk diberi. Di akhir permainan, soalan yang salah dipaparkan untuk ulang kaji.

## Topik (boleh pilih lebih dari satu, atau "Campur semua")
| Topik | Contoh mengikut Tahun |
|---|---|
| ✖ Darab | Sifir pilihan; Tahun 4+: `23 × 4`; Tahun 5+: `37 × 100` |
| ➗ Bahagi | `56 ÷ 7`; Tahun 4+: `96 ÷ 4` |
| ➕ Tambah | Tahun 2: dalam 100; Tahun 3: dalam 1000; Tahun 4–6: ribu / puluh ribu |
| ➖ Tolak | Sama seperti tambah |
| ½ Pecahan | T2: ½ / ¼ daripada nombor; T3: pecahan setara, ringkaskan; T4: tambah/tolak penyebut sama; T5: penyebut berbeza, pecahan × nombor bulat; T6: pecahan ÷ nombor bulat |

Tahap: **Mudah** (tiada had masa), **Sederhana** (had masa), **Sukar** (had masa pendek, 3 nyawa, lebih banyak zombi berlari).

## Kawalan
- **Telefon:** gerakkan telefon (giroskop) atau leret skrin untuk membidik, tekan butang merah **TEMBAK**. Butang ⌖ tengahkan semula pandangan.
- **⚙ Tetapan:** kepekaan leret, giroskop hidup/mati, kepekaan giroskop, terbalikkan arah giro, bantuan membidik, bunyi.
- **Komputer:** klik skrin, gerak tetikus untuk bidik, klik / Space untuk tembak, Esc atau P untuk rehat.

## Cara pasang di Android
Setiap kali kod berubah, GitHub Actions membina `AtheefMatematik.apk` dan meletakkannya di Release **apk-latest**.
Muat turun di telefon, buka, dan benarkan "pasang dari sumber tidak diketahui".
Kunci tandatangan tetap (`android-debug.keystore`) digunakan supaya versi baru boleh dipasang terus di atas versi lama.

## Ubah suai
Semua kod ada dalam `www/index.html`: nama pemain (`PLAYER_NAME`), tetapan tahap (`DIFF`), kelajuan zombi berlari (`RUNNER_SPEED`), dan penjana soalan (`GEN`).

## Jalankan secara lokal
```
python3 -m http.server -d www 8000
# buka http://localhost:8000
```
