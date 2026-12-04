---
description: Langkah 2 dari 9 — ubah naskah menjadi blocking 3D di 2-adegan.json lalu cek (model Sonnet)
argument-hint: NNN
model: sonnet
---
Awali jawabanmu dengan: **Langkah 2 dari 9: menyusun adegan 3D, memakai model Sonnet.**

Video: $ARGUMENTS (kalau nomor tidak disebut, pakai video terbaru dari `npm run status`)

Baca HANYA: `pustaka/KATALOG.md` (latar + titik, robot, properti, aksi, kamera), `video/NNN-*/1-naskah.md`, `video/NNN-*/2-adegan.json`, `video/NNN-*/proyek.json`. Jangan mengubah kode `pustaka/` atau `src/`.

Tanya dulu dengan AskUserQuestion hanya bila perlu (maks 3): latar/waktu/cuaca adegan yang belum jelas; untuk Short turunan, adegan mana yang dipertahankan.

Tulis `2-adegan.json` (bentuk: `pustaka/mesin/tipe.ts` diringkas di KATALOG):
- **Satu adegan per tempat/waktu.** `latar`, `waktu`, `cuaca`, `bab` (judul bab English di adegan yang membuka bab; minimal 3 bab untuk episode), `transisi` bila perlu.
- **Robot:** `di` memakai **nama titik** latar (lebih aman dari [x, z]). Tawi: `mode` sesuai kebutuhan (`roda` untuk jalan rata, `kaki` untuk tangga/reruntuhan, `+tangan` untuk ambil/beri, `+antena` saat narasi siaran). Robot yang masuk belakangan: `tersembunyi: true` + aksi `masuk`.
- **Baris:** `tokoh`, `teks` (English persis dari naskah), `ekspresi`, `reaksi`, `simbol`, `nada`, `ke` (lawan bicara atau `"kamera"` untuk bicara ke penonton), `narasi: true` + `lihat` untuk voice-over Tawi.
- **Aksi:** ubah `[…]` di naskah jadi `aksi` (`ke-titik`, `masuk`, `keluar`, `toleh`, `ambil`, `beri`, `taruh`, `pencet`, `ubah-mode`, `padam`, `nyala`, …). Pakai `mulai` supaya aksi pas di kata yang tepat, `lewat` bila jalur menembus halangan.
- **Kamera:** biarkan otomatis (sutradara). Isi `kamera` hanya untuk momen khusus (`insert` benda petunjuk, `lowHero`, `drone` pembuka, `orbit` klimaks). Gambar berganti tiap ≤ 6 dtk.
- **Properti** yang dipakai ditaruh di `properti` adegan (`id`, `jenis`, `di`, `y` di atas meja).
- **SFX:** emote robot otomatis; tambahkan `sfx` hanya untuk kejadian (lihat KATALOG SFX). **Musik** per adegan dari pustaka musik (kosongkan bila belum ada).
- **Format short:** 1–3 adegan, ≤ 60 dtk, `buka` pendek.

Lalu:
1. `npm run rapikan -- NNN` (memberi id tetap `b001…` ke baris baru; id lama tidak diubah).
2. `npm run cek -- NNN`. Perbaiki semua kesalahan (`-`). Baca saran (`~`): catatan mesin (jalur menembus halangan, sasaran tidak dikenal), durasi, slop.
3. `npm run status -- NNN adegan selesai`.

Tutup dengan jumlah adegan, baris, durasi perkiraan, daftar latar, lalu:
"Langkah berikutnya: **`/clear`** lalu **`/pratinjau NNN`**, model **Haiku** (render kasar tanpa suara)."
