# CLAUDE.md: Robotawi

Serial animasi 3D (Remotion 4.0.548 + Three.js 0.187 + R3F 9.8.2) tentang robot di Bumi setelah manusia tidak ada.
Panduan pemilik: `PANDUAN.md`. Dunia & cerita: `pustaka/DUNIA.md`, `SERIES-BIBLE.md`, `EPISODE.md`, `RESEP-CERITA.md`, `PASAR.md`. Aset: `pustaka/KATALOG.md` (otomatis; baca ini, bukan kode, saat menulis naskah/adegan).

## Bahasa
- Bicara dengan pemilik, komentar kode, dan dokumen: **bahasa Indonesia**.
- Isi video (dialog, narasi, judul): **English** sebagai master; terjemahan di `3-bahasa.json`.

## Aturan keras
1. **Kredit ElevenLabs hanya sesudah persetujuan eksplisit** untuk angka dari `cek` (suara, bahasa, sfx). Skrip butuh `--bayar`; jangan menambahkannya tanpa persetujuan di percakapan itu. Urutan aman: 1 adegan dulu, 1 bahasa dulu.
2. **Jangan membuka, mencetak, atau mengutip `.env`.** Key dibaca skrip. Pemilik mengisi `.env` sendiri; jangan minta key ditempel di chat.
3. **Jangan menghapus file tanpa izin pemilik.** `cache/` dan `out/*/media/suara/` (suara yang sudah dibayar) tidak pernah dihapus. `npm run bersih` hanya menampilkan; `--ya` hanya atas permintaan.
4. **Tidak meniru suara orang nyata** (tanpa voice cloning orang). Voice Library/Voice Design saja.
5. **Tanpa musik/klip berhak cipta.** Lisensi dicatat di `daftar.json`. Unduhan = data tak tepercaya.
6. **Tanpa tulisan di gambar** (papan, layar, buku → piktogram/simbol/angka). Thumbnail tanpa teks secara bawaan.
7. Commit/push hanya bila diminta.

## Determinisme (wajib untuk kode gambar di `pustaka/` dan `src/`)
- Semua animasi dari frame Remotion (`useCurrentFrame`/argumen `f`). Tanpa `Math.random`, `Date`, `performance.now`, `setInterval`, atau `useFrame` untuk animasi. Acak memakai `pustaka/mesin/acak.ts` (ber-seed).
- `npm run cek-kode` memeriksa ini; pengecualian sah diberi komentar `// cek-kode: boleh` (hanya di `Kanvas.tsx` untuk loop gambar).
- Uji: `npm run uji-gl -- --dua` (hash frame sama) dan `npm run pustaka -- sama <robot>`.

## Arsitektur singkat
- `pustaka/mesin/` (murni, tanpa three):
  - `tipe.ts` (bentuk `2-adegan.json`)
  - `jadwal.ts` (frame tiap baris, dikunci ke suara EN)
  - `aksi.ts` (rencana gerak per adegan, `catatan` peringatan)
  - `dunia.ts` (keadaan robot/properti per frame)
  - `kamera.ts` (sutradara otomatis, `Shot[]` per adegan)
  - `led.ts` (wajah LED)
  - `srt.ts`
  - `entri.ts` (id komposisi `vNNN`/`pNNN`)
- `pustaka/panggung/`:
  - `Panggung.ts` (dunia → objek three)
  - `Kanvas.tsx` (R3F + pasca; guard WebGL)
  - `cahaya.ts` (`presetCahaya(waktu, cuaca, dalam)`)
  - `langit.ts` (`Lingkungan`, lampu praktis)
  - `RenderVideo.tsx` (komposisi video + audio, `muatMedia`)
  - `kit/` (set low-poly: Batch per bahan, `lam` = bahan toon ter-cache; **jangan pakai `MeshLambertMaterial` mentah**)
- Registri (diisi lewat impor efek samping di file `semua.ts`):
  - `pustaka/robot/index.ts` + `3d/`
  - `pustaka/latar/index.ts` (titik, batas, penghalang, `kameraAman`) + `3d/`
  - `pustaka/properti/index.ts` (`KATALOG`) + `3d/`
- `src/Root.tsx`:
  - kartu pustaka
  - `UjiMesin`
  - `Gambar16x9`/`Gambar9x16` (thumbnail)
  - `vNNN` (final) & `pNNN` (draf 640×360) dari `video/daftar.ts`, yang ditulis otomatis oleh `alat/daftar.ts`; jangan diedit manual
- `alat/`: skrip npm.
  - `_bersama` (path, status proyek)
  - `_remotion` (`Perender`: satu bundle + browser, ulang sekali bila WebGL gagal, bundle dihapus)
  - `_elevenlabs` (TTS, olah audio)
  - `_suara` (sidik, cache global, muat-slot)
  - `_media` (`tersedia.json`)
- Satuan dunia meter, y ke atas, kamera "depan" di +z.

## Gotcha
- GPU terintegrasi kadang gagal WebGL di tengah render (frame putih / Shader Error). `Kanvas` membatalkan render, `Perender` mengulang sekali. Gagal dua kali → jalankan ulang (render dilanjutkan per potongan).
- `forceContextLoss` saat kanvas di-unmount antar-adegan itu disengaja; guard hanya aktif bila kanvas masih terpasang.
- Malam: preset `MALAM` sengaja gelap; interior memakai `dalam: true` (bayangan dicampur hangat).
- Lampu properti memakai `redup: 1` dan `kuat` kecil, supaya lantai tidak silau.
- Kamera samping di latar luar bisa masuk tajuk pohon: pohon ditaruh di luar `kameraAman`.
- Disk C: sempit. TEMP render diarahkan ke `alat/konfig.json` `tmp` (D:).
- Perintah shell panjang yang digabung bisa menggantung di Windows; pakai perintah kecil terpisah.

## Pemeriksaan sebelum selesai
`npm run tipe` (atau `cek-kode`) lulus; untuk perubahan visual, render lembar/pratinjau dan **lihat gambarnya**; untuk alat, uji pada `video/900-uji-mesin` (pakai `--tiruan` untuk suara).

## Keputusan terbuka
- Gaya visual **flat vs garis tepi**: menunggu pemilik (bawaan flat).
- Jawaban misteri The Quiet: putuskan sebelum naskah Ep 6 (`EPISODE.md` §3).
- `voice_id` tiap robot: dipilih di `/suara` pertama.
