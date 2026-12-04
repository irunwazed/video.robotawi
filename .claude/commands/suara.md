---
description: Langkah 5 dari 9 — hitung biaya, minta persetujuan, lalu buat suara English tiap robot dengan ElevenLabs (model Haiku)
argument-hint: NNN
model: haiku
---
Awali jawabanmu dengan: **Langkah 5 dari 9: membuat suara English, memakai model Haiku.**

Video: $ARGUMENTS (kalau nomor tidak disebut, pakai video terbaru dari `npm run status`)

Suara dibuat sesudah teks dikunci di `/review` mode A, supaya kredit tidak terbuang. **Kredit ElevenLabs hanya dipakai sesudah pengguna menyetujui angka dari `cek`.**

1. `npm run status -- NNN`. Kalau `pratinjau` belum `selesai`, tanya: "Teks belum direview. Tetap buat suara?" → "Review dulu (/review, Sonnet)" (disarankan) / "Ya, lanjut".
2. **voice_id**: kalau `npm run suara -- NNN cek` melaporkan voice_id kosong:
   - `npm run suara -- daftar` (gratis) untuk suara di akun.
   - Per robot (maks 4 per pertanyaan), AskUserQuestion: "Suara untuk <Robot> (<arah dari pustaka/robot/suara.json>)?" dengan 3–4 suara paling cocok. Boleh juga mencari di Voice Library (`GET /v1/shared-voices?language=en&...`).
   - **Jangan pernah memakai atau membuat tiruan suara orang nyata.** Voice Design boleh.
   - Isi `voice_id` di `pustaka/robot/suara.json`.
3. `npm run suara -- NNN cek` (gratis). Tampilkan: baris yang ada, dari cache, dan **AKAN DIBAYAR (baris, karakter)**.
4. Episode pertama dengan suara baru / sebuah robot baru: usulkan **uji 1 adegan dulu** (`--adegan 1`, ±500 karakter) supaya suara dan efek robot bisa didengar sebelum semuanya.
5. AskUserQuestion: "Buat <n> baris (<k> karakter) sekarang?" → "Ya, buat" / "Uji 1 adegan dulu" / "Batal".
6. Sesudah disetujui: `npm run suara -- NNN --bayar [--adegan 1]`.
   - API key dibaca skrip dari `.env`. **Jangan membuka atau menampilkan `.env`.** Kalau key tidak ada: berhenti, minta pengguna mengisinya sendiri (jangan minta key ditempel di chat).
   - Efek robot (`efek` di suara.json) gratis diubah: TTS mentah tersimpan di `cache/suara/`, jalankan ulang `npm run suara -- NNN --bayar` hanya mengolah ulang (0 dibayar).
7. Jangan menghapus apa pun di `cache/` atau `out/*/media/suara/` (suara yang sudah dibayar).

Tutup dengan jumlah dibayar / diolah / tetap, lokasi `out/NNN-*/media/suara/en.json`, lalu:
"Langkah berikutnya: **`/clear`** lalu **`/review NNN`**, model **Sonnet** (mode B: sinkron suara & gambar)."
