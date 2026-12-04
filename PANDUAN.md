# Panduan Robotawi

Serial animasi 3D low-poly tentang robot di Bumi setelah manusia tidak ada. Dibuat dengan Remotion + Three.js, dikerjakan bersama Claude Code lewat perintah `/...`. Satu gambar untuk banyak bahasa: English (master) + Spanyol (Amerika Latin), Portugis (Brasil), Indonesia, Hindi.

## 1. Instalasi (sekali)
1. Node.js 22+ dan **ffmpeg** (ada di PATH: `ffmpeg -version`). Google Chrome terpasang.
2. `npm install` (±1,4 GB `node_modules`). Versi Remotion dikunci persis 4.0.548 (semua paket `@remotion/*` harus sama).
3. Salin `.env.example` menjadi `.env`, lalu isi sendiri `ELEVENLABS_API_KEY=...`. **Jangan pernah menempel key di chat**; skrip membacanya sendiri.
4. `alat/konfig.json`:
   - `tmp`: folder sementara render. Taruh di drive yang lega (bawaan `D:/remotion-tmp`).
   - `gl`: `angle`. Bila gambar putih/hitam terus, coba `swangle` (lambat).
5. Uji: `npm run uji-gl -- --dua` (WebGL jalan + gambar deterministik) dan `npm run cek-kode`.

## 2. Alur satu video
Ketik `/mulai` di Claude Code. Claude akan menunjukkan status dan langkah berikutnya. Jalankan `/clear` di antara langkah supaya hemat konteks.

| # | Perintah | Model | Hasil | Biaya |
|---|---|---|---|---|
| 0 | `/video-baru "judul" [lebar\|short]` | Haiku | folder `video/NNN-slug/` | — |
| 1 | `/naskah NNN` | Opus | `1-naskah.md`, draf `5-unggah.md` | — |
| 2 | `/adegan NNN` | Sonnet | `2-adegan.json` (blocking 3D) | — |
| 3 | `/pratinjau NNN` | Haiku | `pratinjau.png`, `periksa.png`, `pratinjau-kecil.mp4` | — |
| 4 | `/review NNN` (A) | Sonnet | gambar diperbaiki, **teks dikunci** | — |
| 5 | `/suara NNN` | Haiku | suara English tiap baris | **kredit, sesudah setuju** |
| 6 | `/review NNN` (B) | Sonnet | sinkron suara & gambar | — |
| 7 | `/bahasa NNN` | Opus | terjemahan, dubbing 4 bahasa, SRT, metadata | **kredit, sesudah setuju** |
| 8 | `/thumbnail NNN` | Sonnet | 3 thumbnail tanpa teks (opsional) | — |
| 9 | `/render NNN` | Haiku | MP4 + audio per bahasa + SRT + QA + SIAP UNGGAH | — |

Aset baru: `/robot-baru`, `/latar-baru`, `/properti-baru`, `/sfx-baru`.

## 3. Struktur folder
```
video/NNN-slug/        proyek.json · 1-naskah.md · 2-adegan.json · 3-bahasa.json · 4-thumbnail.json · 5-unggah.md
video/9NN-*            video uji (tidak ikut penomoran, tidak dibandingkan orisinal)
pustaka/               DUNIA · SERIES-BIBLE · EPISODE · RESEP-CERITA · PASAR · KATALOG (otomatis) · bahasa.json
  robot/ latar/ properti/   registri + model 3D        sfx/ musik/   daftar.json + audio/
  mesin/                     jadwal, aksi, kamera, LED, SRT (murni)   panggung/   Three.js, cahaya, render
alat/                  skrip npm
out/NNN-slug/          media/ (suara, sfx, musik)  hasil/ (MP4, audio, sub, thumbnail, qa.json)   — tidak ikut git
cache/suara/           TTS mentah yang SUDAH DIBAYAR (global; jangan dihapus, cadangkan sendiri)
```

## 4. Perintah npm
| Perintah | Kegunaan |
|---|---|
| `npm run status [-- NNN [langkah nilai]]` | status semua/satu video; ubah status langkah |
| `npm run video-baru -- "judul" [lebar\|short] [--dari NNN --adegan a,b]` | folder baru / Short turunan |
| `npm run cek -- NNN` | validasi `2-adegan.json` + catatan mesin + anti-slop + durasi |
| `npm run rapikan -- NNN` | beri id tetap ke baris baru |
| `npm run orisinal [-- NNN]` | kemiripan premis & susunan adegan antar-episode |
| `npm run pratinjau -- NNN [--tanpa-video]` | lembar pratinjau + video kecil |
| `npm run suara -- NNN cek` | hitung biaya suara (gratis) |
| `npm run suara -- NNN --bayar [--adegan 1] [--hanya b004]` | buat suara English |
| `npm run suara -- NNN --tiruan` | suara tiruan (uji, gratis) |
| `npm run bahasa -- NNN templat\|cek\|contoh\|dub\|srt [--bahasa x] [--bayar\|--tiruan]` | multi-bahasa |
| `npm run thumbnail -- NNN [--varian a,b]` | thumbnail |
| `npm run render -- NNN [--tanpa-suara] [--bahasa en,id] [--ulang] [--draf]` | render akhir (bisa dilanjutkan bila terputus) |
| `npm run qa -- NNN` | QA hasil render |
| `npm run sfx [-- buat [--bayar]]` | pustaka SFX |
| `npm run pustaka -- robot\|latar\|properti\|led\|sama ...` | lembar pustaka untuk dicek mata |
| `npm run katalog` | tulis ulang `pustaka/KATALOG.md` |
| `npm run studio` | Remotion Studio (lihat komposisi `vNNN`, `pNNN`) |
| `npm run cek-kode`, `npm run uji-gl` | tsc + aturan determinisme; uji WebGL |
| `npm run bersih [-- --ya]` | tampilkan/hapus file sementara (tidak pernah menyentuh suara) |

## 5. Biaya ElevenLabs
- Semua skrip yang memakai kredit **berhenti dan menampilkan hitungan** tanpa `--bayar`.
- Hemat:
  - Teks dikunci di review A.
  - Suara yang teksnya sama dipakai ulang dari `cache/suara` (juga untuk Short turunan).
  - Mengubah efek robot gratis.
  - Uji 1 adegan dulu, dubbing 1 bahasa dulu.
- Perkiraan: episode 8–10 menit ±6–7,5 ribu karakter English; 5 bahasa ±35–45 ribu karakter termasuk retake.

## 6. Masalah umum
| Gejala | Penyebab / solusi |
|---|---|
| Render gagal "WebGL", gambar putih | GPU terintegrasi kadang gagal sesaat; render otomatis mengulang sekali. Jalankan ulang perintahnya (potongan yang sudah jadi dilewati). Masih gagal: `npm run uji-gl`, lalu `gl: "swangle"` di `alat/konfig.json`. |
| Disk penuh | `npm run bersih` (lihat dulu), hapus hanya sesudah yakin (`--ya`). Bundle Remotion dihapus otomatis tiap selesai render. |
| `cek` gagal "titik tidak ada" | Lihat nama titik di `pustaka/KATALOG.md` bagian Latar. |
| Suara "basi" / bahasa "basi" | Teks/timeline English berubah sesudah langkah itu; ulangi langkahnya (`cek` menunjukkan biayanya). |
| Dubbing tidak muat | `npm run bahasa -- NNN cek`: padatkan terjemahan / `kecepatan` / `jedaTambahan`. |
| Remotion selesai tanpa file | Versi Node belum didukung; pakai Node LTS. |

## 7. Aturan tetap
- Jangan menghapus file tanpa keputusan pemilik; **`cache/` dan `out/*/media/suara/` tidak pernah dihapus** (suara berbayar).
- Isi `.env` tidak pernah dibuka atau ditampilkan.
- Tidak meniru suara orang nyata. Tidak memakai musik/klip berhak cipta.
- Tanpa tulisan di gambar.
