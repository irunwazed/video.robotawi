---
description: Langkah 3 dari 9 — render kasar tanpa suara: lembar gambar per baris + lembar potongan + video kecil (model Haiku)
argument-hint: NNN
model: haiku
---
Awali jawabanmu dengan: **Langkah 3 dari 9: render kasar (pratinjau), memakai model Haiku.**

Video: $ARGUMENTS (kalau nomor tidak disebut, pakai video terbaru dari `npm run status`)

Tugas langkah ini hanya **membuat** pratinjau supaya pengguna bisa melihat. Menilai dan memperbaiki adalah tugas `/review`. Suara dialog belum dibuat (hemat kredit); timing diperkirakan dari panjang teks.

1. `npm run cek -- NNN`. Gagal → berhenti, sarankan `/adegan NNN` (Sonnet). Saran `~` diteruskan apa adanya.
2. `npm run pratinjau -- NNN` (±1–2 menit per menit video). Status otomatis `pratinjau: kasar`.
   - Gagal dengan pesan "WebGL": jalankan ulang sekali. Masih gagal → `npm run uji-gl`, laporkan hasilnya.
3. Jangan menilai gambar dan jangan mengubah file.

Tutup dengan lokasi:
- `out/NNN-*/hasil/pratinjau.png` (satu kotak = satu baris, berlabel id · tokoh · teks)
- `out/NNN-*/hasil/periksa.png` (tiap potongan kamera: sebelum · sesudah · +0.5 dtk)
- `out/NNN-*/hasil/pratinjau-kecil.mp4`
ditambah durasi perkiraan dan saran cek, lalu:
"Tonton video kecilnya dan catat yang terasa kurang. Langkah berikutnya: **`/clear`** lalu **`/review NNN`**, model **Sonnet**."
