# Katalog Pustaka Robotawi

> DIBUAT OTOMATIS oleh `npm run katalog`. Jangan diedit manual.
> Baca file ini (bukan kode sumber) saat menulis naskah atau 2-adegan.json. Satuan meter; kamera depan di +z.

## Robot

| id | Nama | Gerak | Tinggi | Tangan | Sifat | Gaya bicara (English) |
|---|---|---|---|---|---|---|
| `tawi` | Tawi (T-4W1) | roda | 0.6 m | ya | Narator dan pengarsip. Kubus krem 60 cm, penasaran, hangat, humor kering. Mengumpulkan petunjuk tentang manusia di Arsip. | Calm, curious, precise. Short observations, then a small dry joke. Calls viewers 'humans'. Opens every log with 'Archive Log #N.' |
| `sema` | Sema | meluncur | 2.25 m | — | Robot lampu lalu lintas. Taat aturan, tepat waktu, mengatur rusa dan daun. Lampu di kepalanya ikut suasana hati (merah = marah, kuning = ragu, hijau = senang). | Formal and rule-bound. Quotes numbered rules ('Rule 14:'). Never uses contractions. Says 'Proceed.' and 'Halt.' |
| `pip` | Pip | terbang (melayang 1.45 m) | 0.4 m | ya | Drone antar paket kecil berwarna kuning. Hiperaktif, nekat, suka gosip, pengintai kelompok. Punya kait pengantar di bawah badan. | Fast, excited, tiny sentences. Exclamations. Repeats words. Gossips. 'Big news! Huge!' |
| `sprout` | Sprout | kaki | 1.45 m | ya | Robot kebun berkaki empat dengan kubah rumah kaca di punggung. Lembut, sabar, sedikit pelupa. Merawat kebun atap dan hewan. | Slow and gentle. Plant metaphors. Long pauses... Forgets the end of sentences. |
| `grit` | Grit | kaki | 0.95 m | ya | Montir berkaki enam dengan visor las dan banyak lengan alat. Galak dan sinis, diam-diam peduli. Menjaga panel surya Depot tetap hidup. | Blunt, short, grumpy. No small talk. 'Fixed it.' Hides kindness behind complaints. |
| `bow` | Bow | roda | 1.62 m | ya | Pelayan hotel beroda satu dengan dasi kupu-kupu logam. Tiap malam masih menyiapkan meja untuk 'tamu manusia'. Nostalgik, lucu sekaligus haru. | Overly polite, old-fashioned. 'Madam', 'Sir', 'If I may'. Apologises constantly. Long courteous sentences. |
| `warden` | Warden | terbang (melayang 1.95 m) | 0.7 m | — | Drone keamanan dengan lampu sirine dan megafon. Masih menegakkan aturan manusia: menilang mobil berkarat. Antagonis jenaka. | Bureaucratic, loud, by-the-book. Violation codes ('VIOLATION 7-B'). Speaks to everyone as 'Citizen'. |
| `kraa` | Kraa | loncat | 0.32 m | ya | Burung gagak cerdik, rival Pip. Mencuri baut berkilau. Hanya bersuara gagak (dan kadang meniru 1–3 kata). | Crow sounds only: 'Kraa!' Sometimes mimics one to three words it heard, badly. |

Contoh kalimat:
- **Tawi (T-4W1)**: "Archive Log #1. If any human is still out there... hello." · "Observation: the lights went out. Hypothesis: someone forgot to pay the bill." · "I have filed this under 'Things Humans Left Behind'. It is a very big file."
- **Sema**: "Rule 14: all pedestrians must wait for the green light." · "The deer did not wait. I have issued a polite warning." · "Proceed. Carefully. And in an orderly line."
- **Pip**: "Big news! Huge! The bridge fell down!" · "Not me. Wasn't me. Probably wasn't me." · "Delivery for... nobody. Again."
- **Sprout**: "Every crack in the road... is just a door for a seed." · "Patience. Tomatoes do not hurry." · "I was going to say something wise. It has... wilted."
- **Grit**: "Broken. Again. Who touched it?" · "Fine. I fixed it. Do not thank me." · "Rust never sleeps. Neither do I."
- **Bow**: "Good evening. Your table is ready, as it has been for some time." · "If I may, sir, the soup has been waiting since... a while." · "My deepest apologies. I polished the wrong moon."
- **Warden**: "Citizen. You are parked in a no-parking zone. For eleven years." · "VIOLATION 7-B: unauthorised happiness." · "This area is closed. It has always been closed."
- **Kraa**: "Kraa!" · "Kraa. Shiny. Kraa!" · "Mine! Kraa!"

Mode Tawi: `kubus` atau gabungan `roda`/`kaki` + `tangan` + `antena` dengan `+` (roda dan kaki tidak bersamaan), mis. `roda+tangan+antena`.

## Ekspresi LED

Semua tanpa tulisan; pola LED dan simbol saja.

- `netral`: mata pil, mulut datar: bawaan, mendengarkan
- `senang`: mata ^ ^, senyum kecil: ramah, lega
- `gembira`: mata ^ ^, mulut terbuka lebar: girang, menang, tertawa
- `sedih`: mata turun di sisi luar, mulut cemberut: kecewa, rindu
- `marah`: mata miring ke dalam, mulut kaku: kesal, tegas
- `kaget`: mata cincin O O, mulut o: terkejut (SFX otomatis)
- `bingung`: satu mata besar, satu garis: tidak paham (cocok dengan simbol ?)
- `takut`: mata kecil bergetar, mulut bergelombang: cemas, gentar
- `cinta`: mata hati: terharu, sayang
- `ngantuk`: mata setengah tertutup: lelah, bosan, baterai hampir habis
- `error`: mata X berkedip, mulut zigzag: rusak, korsleting, tak masuk logika
- `curiga`: mata pipih menyipit: tidak percaya, menyelidik
- `lemah`: LED redup berdenyut: tenaga lemah (cocok dengan simbol baterai)
- `fokus`: mata menyipit kecil: memindai, berpikir keras

## Simbol (gelembung di atas kepala)

- `!`: sadar tiba-tiba, ide, peringatan
- `?`: bertanya, bingung
- `!?`: kaget sekaligus bingung
- `hati`: sayang, terharu
- `centang`: setuju, beres, benar
- `silang`: tidak, salah, ditolak
- `zzz`: tidur, mode hemat daya
- `nada`: bersenandung, gembira
- `baterai`: baterai lemah
- `baut`: butuh suku cadang, sedang memperbaiki
- `bintang`: kagum, terpesona
- `tetes`: gugup, keringat dingin

## Latar

### `depot` — The Depot

Terminal bus beratap panel surya, rumah bersama para robot. Bus tua berlumut, bengkel Grit, kebun Sprout, bantalan isi daya.

Waktu bawaan siang. Batas jalan [x -8..8, z -3..3.6]. Sudut kamera aman -75°..75° dari depan.

| titik | [x, z] | hadap | keterangan |
|---|---|---|---|
| `panggung` | [0, 0.6] | — | tengah depot, tempat berkumpul |
| `bangku` | [-1.6, -2.15] | 0 | di depan bangku halte |
| `colokan` | [2.6, 0.2] | — | bantalan isi daya bercahaya |
| `bengkel` | [5, -1.1] | 90 | di depan meja kerja Grit (sisi kanan) |
| `kebun` | [-5.5, 1.3] | -90 | di depan bedeng kebun Sprout (sisi kiri) |
| `bus-tua` | [-3.4, -2.6] | 20 | di depan pintu bus tua |
| `papan-jadwal` | [1, -2.2] | 0 | di bawah papan jadwal bergambar |
| `gerbang` | [7.2, 1.2] | -90 | pintu masuk depot (kanan) |
| `atap-surya` | [0.5, -0.6] y 4.45 | — | (hanya terbang) di atas atap panel surya (robot terbang) |
| `luar-kanan` | [11.5, 1.2] | — | (luar layar) di luar layar, kanan |
| `luar-kiri` | [-11.5, 1] | — | (luar layar) di luar layar, kiri |

Halangan: bus tua, meja bengkel, bedeng kebun, bangku, tiang atap, tiang atap, tiang atap, tiang rambu halte, tiang papan jadwal, tiang papan jadwal, tumpukan ban, tiang colokan, pilar gerbang, pilar gerbang, pagar kanan, pagar kanan, pagar kiri, pagar kiri.

### `jalan-kota` — City Street

Persimpangan kota yang ditumbuhi rumput: mobil berkarat dengan pohon tumbuh di dalamnya, halte, deretan toko kosong, gang.

Waktu bawaan siang. Batas jalan [x -10..10, z -6..4]. Sudut kamera aman -70°..70° dari depan.

| titik | [x, z] | hadap | keterangan |
|---|---|---|---|
| `persimpangan` | [0, 0] | — | tengah persimpangan (tempat Sema bertugas) |
| `zebra` | [4.2, 0.6] | — | zebra cross |
| `mobil-pohon` | [-3.5, 0.4] | 0 | di depan mobil berkarat yang ditumbuhi pohon |
| `halte` | [5.4, -4.4] | 0 | di depan halte bus |
| `gang` | [-6.6, -5.4] | 30 | mulut gang di antara toko |
| `toko` | [1.8, -6.8] | 0 | di depan etalase toko kosong |
| `luar-kanan` | [13.5, 0.4] | — | (luar layar) di luar layar, kanan |
| `luar-kiri` | [-13.5, 0.4] | — | (luar layar) di luar layar, kiri |
| `luar-jauh` | [-6.6, -16] | — | (luar layar) jauh di ujung gang (belakang) |

Halangan: mobil berkarat, halte, deret toko kiri, deret toko kanan, tiang lampu lalu lintas, tiang lampu lalu lintas, lampu jalan, lampu jalan, hidran, tiang rambu halte, pagar depan kiri, pagar depan kanan, dinding gang, dinding gang, tong sampah gang, peti gang.

### `arsip` — The Archive

Perpustakaan tua tempat Tawi menyimpan petunjuk: rak tinggi, meja baca, jendela atap pecah dengan berkas cahaya, papan petunjuk.

Waktu bawaan siang, interior. Batas jalan [x -6.2..6.2, z -5..2.4]. Sudut kamera aman -65°..65° dari depan.

| titik | [x, z] | hadap | keterangan |
|---|---|---|---|
| `tengah` | [0, 0.9] | — | tengah ruang baca |
| `meja-baca` | [0.2, 0] | 180 | di depan meja baca (membelakangi kamera depan) |
| `papan-petunjuk` | [-5.1, -2.2] | -90 | di depan papan petunjuk misteri (dinding kiri) |
| `rak-a` | [-2.2, -4.2] | 180 | di depan rak belakang kiri |
| `rak-b` | [2.2, -4.2] | 180 | di depan rak belakang kanan |
| `jendela-atap` | [0.6, -2.9] | — | di bawah berkas cahaya jendela atap |
| `tangga` | [5.4, -3.8] | 180 | kaki tangga ke balkon |
| `pintu` | [5.8, 0.6] | -90 | pintu masuk (dinding kanan) |
| `luar-pintu` | [9, 0.6] | — | (luar layar) di luar pintu (luar layar) |

Halangan: meja baca, rak c, rak d, tangga, dinding belakang, dinding kiri, dinding kanan, dinding kanan, rak belakang kiri, rak belakang kanan, lemari katalog, pilar balkon, pilar balkon, pilar balkon, kursi, kursi, kursi baca, lampu berdiri, semak.

## Properti

| id | Nama (EN) | Ukuran (m) | Menyala | Keterangan |
|---|---|---|---|---|
| `baut` | bolt | 0.12 × 0.06 × 0.06 | — | baut heksagon besar berkilau (rebutan Grit dan Kraa) (berkilau: incaran Kraa) |
| `sel-baterai` | battery cell | 0.09 × 0.2 × 0.09 | ya | sel baterai silinder bertutup hijau dengan indikator daya (menyala = terisi) |
| `senter` | flashlight | 0.06 × 0.06 × 0.24 | ya | senter tua kuning; menyala = berkas cahaya ke depan |
| `lentera` | solar lantern | 0.16 × 0.3 × 0.16 | ya | lentera tenaga surya bertangkai (lampu malam para robot) |
| `buku` | book | 0.16 × 0.04 × 0.22 | — | buku bersampul kain merah tua (koleksi Arsip) |
| `foto` | photograph | 0.14 × 0.11 × 0.05 | — | foto pudar berbingkai putih: siluet keluarga manusia (petunjuk Hari Hening) |
| `kunci-inggris` | wrench | 0.08 × 0.02 × 0.3 | — | kunci inggris baja (alat Grit) |
| `penyiram` | watering can | 0.3 × 0.24 × 0.16 | — | gembor siram hijau tosca (milik Sprout) |
| `radio` | radio | 0.28 × 0.18 × 0.1 | ya | radio transistor tua; menyala = skala jarum berpendar + lampu sinyal |
| `paket` | parcel | 0.22 × 0.16 × 0.18 | — | kotak paket kardus bertali (yang masih diantar Pip) |
| `cangkir` | teacup | 0.12 × 0.07 × 0.12 | — | cangkir teh porselen + tatakan (Bow menyajikan untuk tamu yang tak datang) |
| `bola-lampu` | light bulb | 0.07 × 0.12 × 0.07 | ya | bola lampu kaca; menyala = filamen berpendar (motif lampu padam) |
| `pot-bunga` | flower pot | 0.16 × 0.3 × 0.16 | — | pot tanah liat dengan bunga kuning |
| `peta` | map | 0.32 × 0.05 × 0.05 | — | peta kota tergulung (dibuka = lembar bergambar jalan dan tanda X) |

## Aksi

- `ke-titik`: jalan/meluncur/terbang ke `ke` (titik, [x,z], robot, properti); `lewat` untuk menghindari halangan
- `masuk`: muncul dari titik luar (`dari`) lalu ke `ke`
- `keluar`: pergi ke titik luar terdekat (atau `ke`) lalu hilang
- `toleh`: menghadap `ke` (robot, properti, titik, atau "kamera")
- `lompat`: lompat di tempat (`tinggi`)
- `terbang`: naik ke `tinggi` (robot terbang)
- `mendarat`: turun ke lantai
- `ambil`: ambil `properti` (butuh tangan; Tawi perlu modul tangan)
- `taruh`: taruh benda yang dipegang di `ke`
- `beri`: berikan benda yang dipegang ke robot `ke`
- `tunjuk`: menunjuk `ke`
- `pencet`: menekan `properti`/`ke`
- `angguk`: mengangguk
- `geleng`: menggeleng
- `getar`: bergetar (kaget, kedinginan, rusak)
- `jatuh`: terjatuh/terguling
- `ubah-mode`: khusus Tawi: `mode` baru, mis. "roda+tangan" (modul meluncur keluar + SFX)
- `padam`: robot (tanpa `properti`) kehabisan daya, atau `properti` dimatikan
- `nyala`: robot hidup lagi, atau `properti` dinyalakan
- `lambai`: melambai

Semua aksi: `oleh` (bawaan tokoh baris), `mulai` (detik sesudah baris mulai), `durasi`, `kecepatan`.

## Kamera, waktu, cuaca

Preset: `estab` `wide` `full` `medium` `close` `insert` `twoShot` `ots` `lowHero` `highDown` `pov` `follow` `orbit` `drone`.
Rinci: `{ preset, on, ke, sudut, jarak, tinggi, dorong, luncur }`. Kosong = sutradara otomatis.

Waktu: `fajar` `siang` `senja` `malam`. Cuaca: `cerah` `mendung` `hujan` `badai` `kabut`.

## SFX

Efek:
- `cicit-senang`: 
- `cicit-gembira`: 
- `bip-sedih`: 
- `dengung-marah`: 
- `bip-kaget`: 
- `bip-tanya`: 
- `getar-takut`: 
- `bip-cinta`: 
- `bip-ngantuk`: 
- `glitch-error`: 
- `bip-curiga`: 
- `daya-turun`: 
- `daya-naik`: 
- `servo-keluar`: 
- `servo-masuk`: 
- `servo-pendek`: 
- `roda-gelinding`: 
- `langkah-logam`: 
- `pegas-lompat`: 
- `dentang-mendarat`: 
- `jatuh-logam`: 
- `capit`: 
- `taruh-benda`: 
- `klik-tombol`: 
- `getar-logam`: 
- `pop-simbol`: 
- `whoosh-lembut`: 
- `baling-baling-kecil`: 
- `baling-baling-besar`: 

Suasana:
- `suasana-depot`: 
- `suasana-kota`: 
- `suasana-arsip`: 

## Musik

_Belum ada (`pustaka/musik/daftar.json`)._
