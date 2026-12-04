---
description: Aset — rancang robot (atau hewan) baru: desain, sifat, gaya bicara, model 3D, wajah LED, suara, lembar pemeran (model Opus)
argument-hint: "ide robot"
model: opus
---
Awali jawabanmu dengan: **Aset: robot baru, memakai model Opus.**

Ide: $ARGUMENTS

Baca: `pustaka/SERIES-BIBLE.md`, `pustaka/KATALOG.md` (robot yang sudah ada), `pustaka/robot/index.ts`, satu model contoh di `pustaka/robot/3d/` (yang paling mirip cara geraknya), `pustaka/robot/suara.json`.

1. AskUserQuestion (maks 4): tugas lama → sekarang, bentuk dasar & cara gerak (roda/kaki/terbang/meluncur/loncat), sifat & gaya bicara, warna khas. Beri 3 opsi masing-masing dengan `preview` sketsa siluet ASCII.
2. **Cek kemiripan (wajib):** siluet, warna, dan sifat harus berbeda jelas dari pemeran lain DAN dari robot terkenal (WALL-E, EVE, BB-8, R2-D2, Baymax, Laputa robot, Three Robots, Roz/The Wild Robot, dll.). Sebutkan apa yang membedakan.
3. Tambah entri di `pustaka/robot/index.ts` (`InfoRobot`: ukuran, gerak, wajah, tangan, laju, sifat, gaya, contoh English).
4. Buat `pustaka/robot/3d/<id>.ts` mengikuti pola contoh: primitif low-poly, bahan `lam` dari kit, wajah LED, gerak deterministik dari frame (tanpa `Math.random`/`useFrame`). Daftarkan di file `semua`.
5. Suara: entri di `pustaka/robot/suara.json` (`arah`, `nada`, `efek` ffmpeg; `voice_id` diisi di `/suara`). **Tanpa meniru suara orang nyata.**
6. Verifikasi: `npm run cek-kode`, `npm run pustaka -- robot <id>`, lihat `out/_pustaka/robot-<id>-flat.png` (4 sudut, gerak, ekspresi). Perbaiki sampai rapi (maks 3 putaran). `npm run pustaka -- sama <id>` untuk determinisme.
7. `npm run katalog`.

Tutup dengan ringkasan desain, pembeda dari robot terkenal, lokasi lembar pemeran, dan pengingat memilih voice_id di `/suara` berikutnya.
