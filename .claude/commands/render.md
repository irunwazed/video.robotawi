---
description: Langkah 9 dari 9 — render akhir: video master, audio tiap bahasa, SRT, QA, dan blok SIAP UNGGAH (model Haiku)
argument-hint: NNN
model: haiku
---
Awali jawabanmu dengan: **Langkah 9 dari 9: render akhir, memakai model Haiku.**

Video: $ARGUMENTS (kalau nomor tidak disebut, pakai video terbaru dari `npm run status`)

1. `npm run status -- NNN`. Kalau suara EN belum `selesai` (atau masih tiruan), tanya: "Render tanpa suara (uji) atau buat suara dulu?" → `/suara NNN` (disarankan) / "Render uji `--tanpa-suara`".
2. `npm run cek -- NNN` (harus lolos) dan `npm run cek-kode`.
3. Ruang disk: episode 8–10 menit butuh ±1,5 GB di `out/` dan TEMP render di `alat/konfig.json`. Kalau disk sempit, jalankan `npm run bersih` (hanya menampilkan) dan **tanya pengguna** sebelum `npm run bersih -- --ya`.
4. `npm run render -- NNN` (jalankan di latar belakang; episode ±40–75 menit). Render per potongan adegan: bila terputus, jalankan ulang perintah yang sama, potongan yang sudah jadi dilewati.
   - Gagal "WebGL" dua kali: `npm run uji-gl`, lalu jalankan ulang render.
5. Baca keluaran QA (`out/NNN-*/hasil/qa.json`). Laporkan apa adanya: durasi audio = video, −14 LUFS, true peak, frame hitam/putih/beku. Frame putih → `npm run render -- NNN --ulang` hanya bila pengguna setuju (lama).
6. Jangan menghapus apa pun.

Tutup dengan:
- Daftar file: `out/NNN-*/hasil/NNN.mp4`, `audio/NNN.<bahasa>.wav`, `sub/NNN.<bahasa>.srt`, `thumbnail.jpg`, dan hasil QA.
- Isi blok **SIAP UNGGAH** dari `video/NNN-*/5-unggah.md` (judul/deskripsi tiap bahasa, bab, titik iklan, langkah YouTube Studio).
- Pengingat: unggah sebagai **Unlisted** dulu, cek track audio + subtitle tiap bahasa, Audience = **Not made for kids**.
- `npm run status -- NNN` akhir.
