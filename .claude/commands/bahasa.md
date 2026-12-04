---
description: Langkah 7 dari 9 — terjemahan es-419/pt-BR/id/hi dengan gaya tiap robot, cek muat, contoh, dubbing, SRT, metadata per bahasa (model Opus)
argument-hint: NNN [bahasa]
model: opus
---
Awali jawabanmu dengan: **Langkah 7 dari 9: multi-bahasa, memakai model Opus.**

Video: $ARGUMENTS (kalau nomor tidak disebut, pakai video terbaru dari `npm run status`)

Baca HANYA: `pustaka/bahasa.json` (bahasa aktif + glosarium), `pustaka/KATALOG.md` bagian Robot (gaya bicara), `video/NNN-*/3-bahasa.json`, `video/NNN-*/5-unggah.md`, `video/NNN-*/1-naskah.md` bagian Ide (konteks).

Timeline dikunci ke suara English: tiap terjemahan harus muat di slot baris EN. Suara EN harus sudah ada (`/suara`).

1. `npm run bahasa -- NNN templat` (mengisi id baris + teks EN rujukan + hash; menandai baris BASI).
2. **Terjemahkan** di `3-bahasa.json` (`baris.<id>.<bahasa>`), untuk tiap bahasa aktif:
   - Pertahankan gaya bicara robot (Sema formal + "Rule N", Pip pendek cepat, Grit blak-blakan, Bow sopan kuno, Warden birokratis, Kraa "Kraa!" tidak diterjemahkan kecuali kata tirunya).
   - Glosarium wajib; nama robot tidak diterjemahkan. Bahasa natural sehari-hari, bukan kaku; es-419 netral Latinoamérica (tanpa vosotros), pt-BR Brasil, hi bahasa Hindi sehari-hari (Devanagari, boleh kata Inggris umum).
   - **Panjang:** usahakan tidak lebih panjang dari EN (lebih pendek lebih baik).
   - Baris BASI: terjemahkan ulang lalu salin hash `sumber` dari keluaran templat.
   - Isi juga `unggah.<bahasa>`: judul (≤ 60 karakter, terasa asli bukan terjemahan kaku), deskripsi, tag, bab (judul bab per adegan).
3. `npm run bahasa -- NNN cek` (gratis). Baris "tidak muat": padatkan terjemahan dulu; bila tetap sulit, `kecepatan.<bahasa>` baris itu ≤ 1.15, atau (terakhir) `jedaTambahan` di `2-adegan.json` ≤ 0.8 (mengubah timeline semua bahasa → pratinjau perlu diulang).
4. **Contoh dulu:** AskUserQuestion "Buat contoh 1 baris per robot untuk <bahasa> (<k> karakter)?" → sesudah setuju `npm run bahasa -- NNN contoh --bahasa <b> --bayar`. Minta pengguna mendengarkan `out/NNN-*/media/suara/<b>/`.
5. **Dubbing penuh:** tampilkan biaya dari `cek` per bahasa, AskUserQuestion persetujuan. Urutan aman: **satu bahasa dulu**, baru sisanya. `npm run bahasa -- NNN dub --bahasa <b> --bayar`. Skrip otomatis memakai atempo ≤ 1.08 (gratis) bila sedikit kepanjangan dan melaporkan yang tetap tidak muat (ulangi langkah 3 untuk baris itu).
6. `npm run bahasa -- NNN srt` (subtitle EN + semua bahasa; peringatan > 20 kar/dtk → padatkan teks subtitle bila perlu).

Kredit hanya dipakai sesudah persetujuan. Jangan membuka `.env`.

Tutup dengan tabel per bahasa (terjemahan, suara, tidak muat, metadata), lalu:
"Langkah berikutnya: **`/clear`** lalu **`/thumbnail NNN`** (Sonnet, opsional) atau **`/render NNN`** (Haiku)."
