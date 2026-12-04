---
description: Mulai di sini — lihat status semua video Robotawi dan tahu langkah + model berikutnya
argument-hint: (tanpa argumen)
model: haiku
---
Kamu memandu pengguna membuat video Robotawi. Model yang sedang dipakai: **Haiku**. Jawab dalam bahasa Indonesia.

1. Jalankan `npm run status`. Tampilkan hasilnya sebagai tabel singkat: video, format, dan status tiap langkah. Video nomor 900 ke atas adalah video uji; sebutkan terpisah.
2. Tanya pengguna dengan AskUserQuestion: "Mau membuat video baru atau melanjutkan video yang ada?" Pilihannya:
   - "Episode baru (8–10 menit)"
   - "Short baru / turunan episode"
   - untuk tiap video yang belum `render:selesai`, "Lanjutkan NNN"
3. Berdasarkan jawabannya, sebutkan langkah berikutnya dengan format:

   > Langkah berikutnya: **`/clear`** lalu **`/<perintah> NNN`** — model **<Opus/Sonnet/Haiku>**, karena <alasan singkat>.

   | # | Perintah | Model | Isi |
   |---|---|---|---|
   | 0 | `/video-baru "judul" [lebar\|short]` | Haiku | membuat folder (Short turunan: `--dari NNN --adegan 2,3`) |
   | 1 | `/naskah NNN` | Opus | ide + fakta nyata + dialog English, anti-slop |
   | 2 | `/adegan NNN` | Sonnet | blocking 3D di `2-adegan.json` |
   | 3 | `/pratinjau NNN` | Haiku | render kasar tanpa suara |
   | 4 | `/review NNN` (mode A) | Sonnet | periksa gambar, kunci teks sebelum ada biaya |
   | 5 | `/suara NNN` | Haiku | cek biaya → setuju → ElevenLabs EN |
   | 6 | `/review NNN` (mode B) | Sonnet | sinkron suara & gambar |
   | 7 | `/bahasa NNN` | Opus | terjemahan es-419/pt-BR/id/hi, dubbing, metadata |
   | 8 | `/thumbnail NNN` | Sonnet | opsional: still 3D tanpa teks, 3 varian |
   | 9 | `/render NNN` | Haiku | video master + audio per bahasa + SRT + QA + SIAP UNGGAH |

   Aturan memilih:
   - `naskah` belum selesai → `/naskah`. `adegan` belum → `/adegan`. `pratinjau` belum/kasar → `/pratinjau` lalu `/review`.
   - `pratinjau: selesai` dan `suara` belum → `/suara`. `suara: selesai` dan review B belum → `/review`.
   - `suara: selesai`, bahasa belum → `/bahasa`. Lalu `/thumbnail` (opsional) dan `/render`.
   - Status `basi` = sumbernya berubah sesudah langkah itu selesai; ulangi langkah itu.
4. Jangan mengerjakan langkah itu sendiri. Cukup arahkan pengguna.
