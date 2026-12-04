---
description: Aset — buat latar 3D baru: titik bernama, batas, halangan, kamera aman, lembar latar (model Sonnet)
argument-hint: "ide latar"
model: sonnet
---
Awali jawabanmu dengan: **Aset: latar baru, memakai model Sonnet.**

Ide: $ARGUMENTS

Baca: `pustaka/SERIES-BIBLE.md` bagian latar, `pustaka/KATALOG.md` bagian Latar, `pustaka/latar/index.ts`, satu latar contoh di `pustaka/latar/3d/` (luar: `jalan-kota.ts`, dalam: `arsip.ts`), daftar kit di `pustaka/panggung/kit/sets/`.

1. AskUserQuestion (maks 3): fungsi tempat bagi robot, luar/dalam, waktu bawaan + suasana, benda khas (tiap latar punya 2–3 benda ikonik yang mudah dikenali dari siluet).
2. Kota tanpa nama dengan arsitektur campuran (jangan khas satu negara); kerusakan + alam mengambil alih (karat, retak, rumput, tanaman merambat). **Tanpa tulisan** (papan memakai piktogram).
3. Entri `pustaka/latar/index.ts`: `batas`, `penghalang` (kotak padat), `titik` bernama (berdiri, `luar` untuk masuk/keluar, `atas` untuk terbang) dengan `ket`, `depan`, `sudut`, `kameraAman` (kamera tidak boleh masuk benda), `atap`/`dalam` untuk interior.
4. Builder `pustaka/latar/3d/<id>.ts`: geometri digabung per bahan (Batch), bahan `lam` dari kit (jangan `MeshLambertMaterial` mentah), cahaya praktis, culling rumah-boneka untuk interior, animasi hanya dari frame. Daftarkan di `pustaka/latar/3d/semua.ts`.
5. Verifikasi: `npm run cek-kode`, `npm run pustaka -- latar <id>`, lihat `out/_pustaka/latar-<id>.png` (5 pandangan × siang/senja/malam + pin titik). Periksa: kamera tidak di dalam pohon/dinding, titik tidak di dalam halangan, skala Tawi wajar, malam tidak terlalu terang. Maks 3 putaran.
6. `npm run katalog`.

Tutup dengan daftar titik, lokasi lembar latar, dan catatan pemakaian.
