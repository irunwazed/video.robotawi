---
description: Langkah 8 dari 9 (opsional) — thumbnail 3D tanpa teks, 3 varian untuk Test & Compare (model Sonnet)
argument-hint: NNN
model: sonnet
---
Awali jawabanmu dengan: **Langkah 8 dari 9: thumbnail, memakai model Sonnet.**

Video: $ARGUMENTS (kalau nomor tidak disebut, pakai video terbaru dari `npm run status`)

Baca HANYA: `pustaka/KATALOG.md`, `pustaka/RESEP-CERITA.md` bagian thumbnail, `video/NNN-*/1-naskah.md` (hook), `video/NNN-*/4-thumbnail.json` (bila ada), `video/NNN-*/5-unggah.md` (judul).

Prinsip: satu ide yang terbaca dalam 1 detik di ukuran kecil; wajah LED besar dan ekspresif; kontras warna; benda/situasi yang memancing penasaran dan **melengkapi** judul (bukan mengulangnya). **Tanpa teks** secara bawaan (berlaku untuk semua negara).

1. Tanya dengan AskUserQuestion: 3 konsep (masing-masing: robot + ekspresi + benda/situasi + latar/waktu + sudut kamera), `preview` sketsa ASCII komposisi. Pengguna boleh mengetik ide sendiri.
2. Tulis `4-thumbnail.json` (`varian[]`: `id`, `latar`, `waktu`, `cuaca`, `robot` dengan `di`/`hadap`/`ekspresi`/`mode`/`pegang`, `properti`, `kamera` {preset `close`/`medium`/`lowHero`/`twoShot`, `on`, `sudut`, `jarak`, `tinggi`}, `simbol`; `pilihan`). Robot tanpa `hadap` otomatis menghadap kamera.
   - Varian berteks per bahasa hanya bila pengguna meminta: `teks: { "en": "…", "es-419": "…" }` (≤ 3 kata), `sisiTeks`.
3. `npm run thumbnail -- NNN`. Lihat `out/NNN-*/hasil/thumbnail/_banding.jpg`. Perbaiki komposisi sendiri bila wajah terpotong/tertutup atau terlalu kecil (maks 2 putaran, `--varian <id>`).
4. Tanya varian pilihan; isi `pilihan`, jalankan ulang hanya bila perlu. Semua varian tetap dipakai untuk Test & Compare YouTube.

Tutup dengan daftar file `thumbnail-*.jpg`, lalu:
"Langkah berikutnya: **`/clear`** lalu **`/render NNN`**, model **Haiku**."
