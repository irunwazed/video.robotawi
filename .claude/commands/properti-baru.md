---
description: Aset — buat properti 3D baru (benda manusia yang dipakai/disalahpahami robot) + lembar properti (model Sonnet)
argument-hint: "nama benda"
model: sonnet
---
Awali jawabanmu dengan: **Aset: properti baru, memakai model Sonnet.**

Benda: $ARGUMENTS

Baca: `pustaka/KATALOG.md` bagian Properti, `pustaka/properti/index.ts`, `pustaka/properti/3d/benda.ts` (pola `bangun()` dan `lampuBenda`).

1. Kalau belum jelas, AskUserQuestion: bentuk/era benda, bisa digenggam?, bisa menyala?, berkilau (incaran Kraa)?
2. Entri `KATALOG` di `pustaka/properti/index.ts`: `id`, `nama` (English), `ket`, `ukuran` [l, t, d] meter yang realistis, `genggam`, `nyala`/`lampu` (pakai `redup: 1`, `kuat` kecil supaya lantai tidak silau), `berkilau`.
3. Builder low-poly di `pustaka/properti/3d/benda.ts` (atau file baru yang didaftarkan di `semua.ts`): bahan `lam`, **tanpa tulisan/logo merek** (piktogram boleh), detail cukup terbaca di shot `insert`.
4. Verifikasi: `npm run cek-kode`, `npm run pustaka -- properti`, lihat `out/_pustaka/properti.png` (padam/menyala). Maks 3 putaran.
5. `npm run katalog`.

Tutup dengan ringkasan benda dan contoh pemakaian di `2-adegan.json` (`properti` + aksi `ambil`/`beri`/`pencet`).
