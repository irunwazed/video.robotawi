---
description: Langkah 4 dan 6 dari 9 — review: periksa pratinjau, tampung catatan, perbaiki adegan; sebelum suara (A) dan sesudah suara (B) (model Sonnet)
argument-hint: NNN
model: sonnet
---
Video: $ARGUMENTS (kalau nomor tidak disebut, pakai video terbaru dari `npm run status`)

Jalankan `npm run status -- NNN` untuk menentukan mode, lalu awali jawabanmu dengan:
- `suara` belum `selesai` → mode A: **Langkah 4 dari 9: review pratinjau, memakai model Sonnet.**
- `suara: selesai` → mode B: **Langkah 6 dari 9: review sesudah suara, memakai model Sonnet.**

Baca HANYA: `pustaka/KATALOG.md`, `pustaka/RESEP-CERITA.md` bagian anti-slop (mode A), `video/NNN-*/2-adegan.json`, `video/NNN-*/1-naskah.md` (hook + petunjuk), `video/NNN-*/5-unggah.md`.

1. Kalau `pratinjau.png`/`periksa.png` belum ada atau lebih lama dari `2-adegan.json` (atau dari `out/NNN-*/media/suara/en.json` di mode B), jalankan `npm run pratinjau -- NNN --tanpa-video` dulu (gratis).
2. `npm run cek -- NNN`. Mode B juga `npm run suara -- NNN cek` (gratis): baris "AKAN DIBAYAR" berarti audio belum ada atau basi.
3. **Periksa diri dulu**, sebelum menunjukkan apa pun:
   - Lihat `periksa.png` (tiap 3 kotak = satu potongan: sebelum, sesudah, +0.5 dtk) lalu `pratinjau.png`. Untuk detail, ambil frame dari `pratinjau-kecil.mp4` dengan ffmpeg ke folder scratchpad.
   - Cari: robot terpotong tepi atau tertutup benda, kamera menembus dinding/pohon, wajah LED tidak terlihat saat bicara, lompatan posisi janggal di potongan, robot melayang/tenggelam, salah latar/waktu, layar gelap/putih, ekspresi tidak cocok.
   - Masalah **teknis** yang perbaikannya hanya memakai kolom "selalu boleh" (langkah 6) langsung diperbaiki sendiri → `npm run cek` + `npm run pratinjau -- NNN --tanpa-video` → lihat lagi. **Maksimal 3 putaran.** Teks dan cerita tidak diubah sendiri.
4. Daftar periksa:
   - Gambar berganti tiap ≤ 6 dtk; klimaks dibingkai besar; petunjuk "The Quiet" benar-benar terlihat (pakai `insert`).
   - Aksi terlihat (tangan sampai benda, robot berjalan, ubah-mode tampak).
   - **Tanpa tulisan di gambar.**
   - **Mode A:** teks final? Baris > 28 kata, kalimat janggal, slop, baris yang sulit diterjemahkan/dubbing (permainan kata) → bereskan **sekarang**, masih gratis. Skor anti-slop 5 dimensi.
   - **Mode B:** sinkron suara dan gambar, tempo, jeda. Minta pengguna mendengarkan `pratinjau-kecil.mp4` (`npm run pratinjau -- NNN` membuatnya bersuara) untuk salah ucap/nada.
5. Laporkan temuan singkat (id baris, masalah, usulan), apa yang sudah diperbaiki sendiri. Tanya dengan AskUserQuestion: "Perbaiki semua temuan" / "Sudah bagus, lanjut" / "Saya punya catatan dari video kecil".
6. Perbaikan, hanya di `2-adegan.json`:
   - Selalu boleh: `di`, `hadap`, `ke`, `kamera`, `aksi`, `durasi`, `jeda`, `transisi`, `sfx`, `musik`, `reaksi`, `simbol`, `waktu`, `cuaca`, `properti`, `bab`.
   - **Mode A** boleh juga `teks`, `ekspresi`, `nada`, menambah/membuang baris (lalu `npm run rapikan -- NNN`).
   - **Mode B:** `teks`, `ekspresi`, `nada` mengubah audio → `npm run suara -- NNN cek`, tampilkan baris & karakter, **minta persetujuan**, baru `npm run suara -- NNN --bayar --hanya <id,…>`. Sesudah itu terjemahan baris itu basi (`npm run bahasa -- NNN cek`).
   - Jangan pernah mengubah `id` baris yang sudah punya suara.
   - Masalah di kode pustaka → laporkan, jangan perbaiki sendiri.
7. Setelah pengguna puas: mode A `npm run status -- NNN pratinjau selesai`; mode B segarkan timestamp bab di `5-unggah.md` bila berubah.

Tutup dengan ringkasan perubahan, lalu:
- Mode A: "Langkah berikutnya: **`/clear`** lalu **`/suara NNN`**, model **Haiku**."
- Mode B: "Langkah berikutnya: **`/clear`** lalu **`/bahasa NNN`**, model **Opus** (atau `/thumbnail` / `/render` bila dubbing dilewati)."
