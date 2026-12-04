# Episode & Misteri

> Rencana musim 1 dan pelacak petunjuk "The Quiet". `/naskah` membaca ini; perbarui kolom **Status** dan **Video** sesudah episode dirilis.
> Episode lebar 8–10 menit (480–600 dtk). Struktur tetap ada di `RESEP-CERITA.md`.

## 1. Musim 1
| # | Judul kerja (EN) | Premis | Fakta nyata | Pemeran utama | Latar | Petunjuk | Status / Video |
|---|---|---|---|---|---|---|---|
| 1 | **Hello, I'm Tawi** | Lampu Depot padam saat malam karena konektor surya putus. Sambil Grit memperbaikinya, Tawi memperkenalkan semua robot dan mengenang malam The Quiet, malam saat seluruh kota gelap dalam beberapa jam. | Tanpa operator, jaringan listrik runtuh berantai dalam hitungan jam. | Tawi, Grit, Pip, Sema, Bow, Sprout (+Kraa) | depot, jalan-kota, arsip | P01 | pilot |
| 2 | **The River Under the City** | Pip tersesat di subway yang banjir. Grit dan Sprout membuat rakit dari pintu bus. | Pompa subway berhenti → terowongan banjir dalam ±36 jam. | Pip, Grit, Sprout, Tawi | (Flooded Line: baru) | P02 | |
| 3 | **The Falling Star** | "Bintang jatuh" mendarat di dekat kota, ternyata satelit. GPS Tawi melenceng, jadi Tawi belajar navigasi bintang. | Satelit orbit rendah jatuh tanpa dorongan orbit; GPS butuh koreksi stasiun bumi. | Tawi, Pip, Kraa | jalan-kota, (bukit: baru) | P03 | |
| 4 | **Green Light for Nobody** | Sema mengatur lalu lintas kosong, lalu belajar menyeberangkan rombongan rusa. | Hewan liar kembali ke kota kosong (Pripyat, lockdown 2020). | Sema, Warden, Tawi | jalan-kota | P04 | |
| 5 | **Dinner at Eight** | Bow menyiapkan makan malam untuk manusia seperti tiap malam. Teman-temannya diam-diam mengadakan "makan malam" cahaya matahari dan musik. | Mesin dan robot terus menjalankan program terakhirnya (contoh nyata: perangkat otomatis yang berjalan bertahun-tahun). | Bow, semua | (hotel: baru), depot | P05 | |
| 6 | **The Crow Who Stole the Sun** | Kraa mencuri konektor panel surya; Depot padam. Pip harus berunding dengan Kraa. | Gagak bisa memakai alat, mengenali wajah, dan barter. | Pip, Kraa, Grit | depot, (atap: baru) | P06 | |
| 7 | **The Factory That Never Stopped** | Pabrik bertenaga surya terus memproduksi bebek karet sampai jalanan banjir bebek. | Otomasi pabrik dan "lights-out factory". | Tawi, Warden, Sprout | (pabrik: baru), jalan-kota | P07 | |
| 8 | **The Rover Who Kept Going** | Baterai Grit melemah. Tawi menceritakan legenda rover Mars yang bertahan 15 tahun dari rencana 90 hari. | Opportunity (2004–2018). | Tawi, Grit, semua | arsip, depot | P08 | |
| 9 | **The Grass Always Wins** | Sema berperang melawan rumput yang memecah aspal, lalu berdamai dengan alam. | Akar dan siklus beku-cair memecah aspal dalam beberapa tahun. | Sema, Sprout | jalan-kota, (Rooftop Garden: baru) | P09 | |
| 10 | **The Signal** (akhir musim) | Antena Tawi menangkap sinyal berulang dari langit. Semua robot naik ke Tower of Lights. | Voyager masih mengirim data sejak 1977; sinyal radio menembus jarak antarplanet. | semua | (Tower of Lights: baru) | P10 | |

Episode di luar daftar boleh disisipkan (fakta nyata baru, robot baru), asal premisnya lolos `npm run orisinal`.

## 2. Petunjuk "The Quiet"
Aturan:
- Satu petunjuk per episode, kecil, dan **visual** (piktogram/benda, tanpa tulisan).
- Diperlihatkan dengan shot `insert`, tidak pernah dijelaskan.
- Tawi menebak di penutup, sering salah atau lucu, lalu bertanya ke penonton.
- Isi kolom `petunjuk` di `2-adegan.json` dengan id-nya.

| id | Petunjuk (yang terlihat) | Tebakan Tawi | Dipakai di |
|---|---|---|---|
| P01 | Semua jam dinding di Arsip berhenti di jam yang sama | "Maybe humans all went to the same meeting?" | Ep 1 |
| P02 | Papan jadwal subway: semua kereta bertanda ✓ "selesai", tidak ada yang "batal" | | Ep 2 |
| P03 | Pecahan satelit membawa piktogram roket + banyak orang kecil | | Ep 3 |
| P04 | Lampu lalu lintas diatur ke mode "kedip kuning" dengan rapi, bukan rusak | | Ep 4 |
| P05 | Buku tamu Bow: kartu reservasi dengan angka besar "10" + banyak figur orang | | Ep 5 |
| P06 | Di sarang Kraa: kunci rumah berlabel piktogram rumah + ✓ (dikunci rapi, bukan ditinggal panik) | | Ep 6 |
| P07 | Lantai pabrik: cangkir-cangkir dicuci dan dibalik, kursi didorong rapi | | Ep 7 |
| P08 | Gambar anak di Arsip: menara tinggi + bintang + garis putus-putus ke langit | | Ep 8 |
| P09 | Wadah benih di Kebun Atap dengan piktogram jam pasir + benih + tangan manusia | | Ep 9 |
| P10 | Sinyal berulang: tiga nada + jeda, sama dengan ketukan pintu Bow tiap malam | | Ep 10 |

## 3. Ruang penulis (RAHASIA: jangan pernah diucapkan di video)
Semua petunjuk sengaja **ambigu**, menunjukkan kepergian yang **teratur** (bukan bencana): rapi, terjadwal, dan berniat kembali. Jawaban pasti belum dikunci. Opsinya:
- **A. Kepergian teratur ke orbit/luar angkasa** (sementara, sambil Bumi pulih). Sinyal di Ep 10 adalah mereka. Paling cocok dengan P03, P05, P08, dan P10. Rekomendasi awal.
- **B. Tidur panjang di bawah tanah/arsip benih manusia.** Cocok dengan P06, P09, dan "10".
- **C. Tidak pernah dijawab**, ala *Lost*. Hanya dipakai bila channel berlanjut tanpa batas.

**Keputusan pemilik dibutuhkan sebelum naskah Ep 6.** Sampai saat itu, petunjuk harus tetap cocok untuk A dan B.

## 4. Shorts (20–45 dtk, dialog minimal, gag visual)
**Seri "Robots vs Human Things"**, satu benda yang disalahpahami per Short:

| Short | Gag |
|---|---|
| Pip vs tongsis | dikira tombak/antena |
| Bow vs anjing liar | Bow melayaninya sebagai tamu VIP |
| Grit vs kubus Rubik | Grit membongkarnya jadi 26 bagian, lalu bangga |
| Sema vs payung | dikira "lampu lalu lintas portabel" |
| Warden vs balon | menilang balon karena "terbang tanpa izin" |
| Sprout vs bunga plastik | menyiramnya bertahun-tahun |
| Tawi vs piringan hitam | dikira "roda yang menyanyi" |
| Kraa vs kunci mobil | bunyi *bip* membuatnya ketagihan |

**Potongan episode:** momen terbaik dibingkai ulang ke 9:16 dengan `npm run video-baru -- "judul" short --dari NNN --adegan a,b`. Suaranya diambil dari cache, jadi gratis.
