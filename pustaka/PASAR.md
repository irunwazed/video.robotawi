# Pasar, Bahasa, dan Unggah

> Untuk siapa Robotawi dibuat, dalam bahasa apa, dan cara mengunggahnya ke YouTube.
> Angka per 2026; cek ulang tiap 6 bulan karena fitur dan kebijakan YouTube berubah.

## 1. Negara dan bahasa
| Tingkat | Bahasa | Alasan |
|---|---|---|
| Master | English `en` | CPM tertinggi (AS ±$14,7, Australia ±$13,3, UK, Kanada). Juga dipahami di India, Filipina, Nigeria. |
| 1: dubbing sendiri | Spanyol `es-419`, Portugis `pt-BR`, Indonesia `id`, Hindi `hi` | Audiens YouTube terbesar: Meksiko/Amerika Latin, Brasil, Indonesia, India (518 juta pengguna). *The Wild Robot*: Meksiko pasar internasional terbesar. |
| 2: sesudah ada data Analytics | Jepang `ja`, Jerman `de`, Prancis `fr`, Korea `ko`, Arab `ar` | CPM tinggi atau budaya robot kuat. Tambahkan bila Analytics menunjukkan penonton dari sana. Masing-masing ±36 ribu karakter/bulan. |
| Lainnya | Auto-dubbing YouTube + subtitle otomatis | Gratis (auto-dub tersedia untuk semua kreator sejak Februari 2026, 27 bahasa). |

Bahasa aktif diatur di `pustaka/bahasa.json` (`aktif`) dan per video di `3-bahasa.json`.

## 2. Satu gambar, banyak bahasa
- Gambar dirender **sekali**; timeline dikunci ke suara English. Tiap bahasa mendapat track audio sendiri (.wav) dan subtitle sendiri (.srt).
- Tanpa tulisan di gambar dan thumbnail tanpa teks, jadi satu unggahan cocok untuk semua negara.
- Dubbing harus muat di slot English. Urutan bila tidak muat:
  1. atempo ≤ 1,08 (gratis, otomatis)
  2. terjemahan dipadatkan
  3. `kecepatan` ElevenLabs ≤ 1,15 (bayar ulang)
  4. `jedaTambahan` (mengubah timeline semua bahasa)
- Musik + SFX dipakai bersama semua bahasa (M&E); hanya dialog yang berbeda.

## 3. Monetisasi dan kebijakan
- **Audience: "No, it's not made for kids".**
  - Video *made for kids* tidak mendapat iklan personal (RPM jauh lebih rendah) dan komentar mati.
  - Nada tetap ramah keluarga.
- **Episode ≥ 8 menit** supaya iklan mid-roll aktif. `render` mengusulkan titik iklan di pergantian adegan (≥ 2 menit terpisah).
- **Konten berulang/inauthentic (klarifikasi YouTube Juli 2026):** konten templat massal tidak dimonetisasi. Penangkalnya:
  - tiap episode punya cerita, fakta, lokasi, dan komposisi berbeda (`npm run orisinal`)
  - keputusan kreatif dibuat pemilik di tiap langkah
- **Pengungkapan AI:** suara dibuat dengan AI (ElevenLabs).
  - Suara tokoh animasi fiksi biasanya tidak wajib ditandai "altered or synthetic content" (bukan orang nyata, bukan kejadian nyata).
  - Ikuti panduan YouTube terbaru saat unggah. Bila ragu, centang.
- **Hak cipta:** hanya musik/SFX milik sendiri, Eleven Music/SFX berbayar, atau YouTube Audio Library. Lisensinya dicatat di `daftar.json`. Tanpa potongan lagu, film, atau kreator lain.

## 4. Fitur YouTube yang dipakai
- **Multi-language audio:** satu video, banyak track audio.
  - Akses diberikan bertahap ke channel.
  - Sebelum akses ada, pakai subtitle + judul/deskripsi per bahasa + auto-dub.
  - Bila mengunggah track sendiri, hapus dulu auto-dub bahasa yang sama.
- **Judul & deskripsi per bahasa** (Studio → Languages).
- **Subtitle per bahasa:** unggah `.srt`, jangan dibakar ke gambar.
- **Test & Compare thumbnail:** 3 varian dari `/thumbnail`.
- **Bab:** dari kolom `bab` (minimal 3, bab pertama 0:00).

## 5. Checklist unggah (per video)
1. `npm run render -- NNN`; QA lolos (`qa.json`).
2. Unggah `NNN.mp4` sebagai **Unlisted**:
   - judul, deskripsi, bab, dan tag English dari blok SIAP UNGGAH
   - thumbnail
   - kategori Film & Animation
   - bahasa video English
   - Not made for kids
3. Studio → Languages: tambah es-419, pt-BR, id, hi, lalu untuk tiap bahasa:
   - judul dan deskripsi
   - subtitle `.srt`
   - track audio `.wav` (bila akses ada)
4. Unggah SRT English juga (bukan hanya auto-caption).
5. Test & Compare dengan 3 thumbnail.
6. Tonton versi tiap bahasa sekilas di HP: audio sinkron, subtitle benar.
7. Jadwalkan Public. Tulis komentar tersemat (pertanyaan Tawi).
8. Sesudah rilis, catat di EPISODE.md (Status / Video).

## 6. Kalender
- **1 episode/minggu** (Sabtu) + **3–4 Shorts/minggu** (Senin, Rabu, Jumat, Minggu).
- Siapkan **stok 2 episode** sebelum jadwal mingguan dimulai.

| Hari | Pekerjaan |
|---|---|
| Senin–Selasa | naskah + adegan |
| Rabu | pratinjau + review A |
| Kamis | suara + review B |
| Jumat | bahasa + thumbnail + render (±1–1,5 jam render) |
| Sabtu | unggah |

- **Kredit ElevenLabs Pro (±500 ribu karakter/bulan):** ±4 episode × 5 bahasa ≈ 160 ribu, + retake dan Shorts orisinal. Shorts turunan gratis (cache).

## 7. Yang diukur (YouTube Analytics, tiap 4 minggu)
- Retensi 30 dtk pertama (target > 70%) dan rata-rata durasi tonton (target > 45%).
- CTR thumbnail (target 4–8%).
- Penonton per bahasa audio (Analytics → Audio track): bahasa dengan penonton sedikit boleh dihentikan; bahasa tingkat 2 yang muncul di Geography → tambahkan.
- Komentar yang menebak The Quiet. Teori penonton boleh jadi bahan, tapi jangan sampai jawaban berubah karena tekanan komentar.
