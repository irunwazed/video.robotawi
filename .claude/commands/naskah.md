---
description: Langkah 1 dari 9 — naskah: fakta nyata, ide, hook, dialog & narasi English (terjemahan Indonesia untuk dibaca) (model Opus)
argument-hint: NNN [ide atau tema singkat]
model: opus
---
Awali jawabanmu dengan: **Langkah 1 dari 9: menulis naskah, memakai model Opus.**

Video: $ARGUMENTS (kalau nomor tidak disebut, pakai video terbaru dari `npm run status`)

Baca HANYA: `pustaka/RESEP-CERITA.md`, `pustaka/SERIES-BIBLE.md`, `pustaka/EPISODE.md` (daftar episode + petunjuk "The Quiet" yang sudah terungkap), `pustaka/KATALOG.md` (robot, gaya bicara, latar, properti), `video/NNN-*/proyek.json`, `video/NNN-*/1-naskah.md`. Jangan membaca kode.

Bahasa kerja (penjelasan, pertanyaan) Indonesia. **Dialog dan narasi English**, dengan terjemahan Indonesia di bawah tiap baris supaya pengguna bisa membaca.

## 1. Bahan
- Jalankan `npm run orisinal` (gratis) dan catat tema yang sudah sering dipakai.
- Kalau EPISODE.md sudah menentukan episode ini, pakai premis dan fakta nyatanya. Kalau belum, jalankan 2–3 WebSearch (mode `standard`) untuk **satu fakta sains/sejarah nyata** tentang dunia tanpa manusia, energi, robot nyata, atau alam yang mengambil alih. Catat sumbernya.
- Aturan dunia (DUNIA/SERIES-BIBLE): energi adalah segalanya, tanpa internet/GPS, robot tetap menjalankan tugas lamanya, benda manusia disalahpahami, tanpa kekerasan berdarah/horor.

## 2. Pilihan (satu AskUserQuestion, maksimal 4 pertanyaan)
1. **Premis** (3 opsi, beda jauh; masing-masing 1 kalimat + fakta nyatanya). Pengguna boleh mengetik ide sendiri.
2. **Pemeran utama** (multiSelect, 2–4 robot; Tawi selalu ada sebagai narator).
3. **Rasa** episode: lucu sitkom / petualangan / haru / misteri.
4. **Petunjuk "The Quiet"** episode ini: 2–3 opsi kecil yang belum pernah dipakai (cek EPISODE.md).

## 3. Hook dan struktur
- Tiga calon cold open (0–30 dtk; frame pertama sudah terjadi sesuatu, kalimat pertama ≤ 12 kata). Tanya dengan AskUserQuestion, `preview` berisi 4–6 baris.
- Struktur tetap (8–10 menit, ±6–7,5 ribu karakter dialog EN): cold open → "Archive Log #N. If any human is still out there… hello." (≤ 15 dtk) → babak 1 masalah → babak 2 komplikasi + fakta nyata → babak 3 penyelesaian → penutup Tawi (petunjuk + satu pertanyaan untuk penonton) → end screen 20 dtk. Tujuan kecil baru tiap 60–90 dtk.
- Short: 20–45 dtk, dialog minimal 1–3 kalimat pendek, gag visual yang jalan tanpa suara.

## 4. Tulis `1-naskah.md`
Isi semua bagian templat. Format dialog:
```
ADEGAN n — latar · waktu · cuaca
**TOKOH** (ekspresi) [aksi]: "English line"
_id: terjemahan Indonesia_
```
- Hanya robot, latar, ekspresi, simbol, properti dari KATALOG. Aset baru → bagian "Aset yang dibutuhkan".
- Tiap robot bicara dengan gayanya (KATALOG "Gaya bicara"): Sema mengutip "Rule N", Pip kalimat pendek cepat, Grit blak-blakan, Bow sopan kuno, Warden birokratis, Kraa hanya "Kraa!" + 1–3 kata.
- **Tanpa tulisan di gambar.** Emosi lewat ekspresi LED, simbol (! ? ♥ …), dan aksi.
- Humor visual dan universal (tanpa permainan kata khas satu bahasa, tanpa rujukan budaya lokal), supaya dubbing ke 4 bahasa tetap lucu.
- Narasi Tawi ditandai `(narasi)`. Nada ElevenLabs `{nada: [whispers]}`.
- 3 calon judul English (≤ 60 karakter, rumus RESEP-CERITA) dan draf `5-unggah.md` (judul, deskripsi English 2–3 paragraf, tag, komentar tersemat berupa pertanyaan).

## 5. Kritik diri (wajib, sebelum ditunjukkan)
1. Periksa dialog dengan daftar anti-slop RESEP-CERITA (frasa khas AI, "not just X but Y", tiga serangkai, robot menyebut emosinya, ritme seragam). Edit minimal.
2. Skor 5 dimensi RESEP-CERITA; di bawah 35/50 revisi (maks 2 putaran).
3. Jalankan `npm run orisinal -- NNN`. Premis mirip episode lain → ubah sudut pandang atau sebutkan ke pengguna.
4. Perkirakan durasi (±150 kata/menit) dan karakter EN.

Lalu `npm run status -- NNN naskah selesai`.

Tutup dengan: premis 1 kalimat, fakta nyata + sumber, hook, petunjuk "The Quiet", perkiraan durasi & karakter, skor anti-slop, lalu:
"Langkah berikutnya: **`/clear`** lalu **`/adegan NNN`**, model **Sonnet**."
