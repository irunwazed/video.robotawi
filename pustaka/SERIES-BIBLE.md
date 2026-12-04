# Series Bible: Robotawi

> Siapa, di mana, dan bagaimana rasanya. Ini draf yang boleh diubah, tapi perubahannya harus dicatat di sini dulu sebelum dipakai di naskah.
> Data teknis tiap robot (ukuran, gerak, contoh kalimat) ada di `KATALOG.md`; dunia dan aturannya di `DUNIA.md`.

## 1. Inti
- **Logline (EN):** *Seven years after humans went quiet, a curious cube robot named Tawi broadcasts Archive Logs to any human who might still be listening, while Tawi's solar-powered friends keep the city running in their own strange ways.*
- **Bingkai "Archive Log":** tiap video adalah siaran Tawi untuk manusia yang mungkin masih menonton. Penonton diperlakukan sebagai "manusia yang hilang", supaya mereka ikut berkomentar ("We're here, Tawi!").
- **Rasa:** sitkom hangat + fakta sains nyata + sedikit misteri. Lucu dulu, haru sesekali, tidak pernah sinis atau menakutkan.
- **Penonton:** umum 10+ dan dewasa yang suka *WALL-E*, *The Wild Robot*, dan video "what if humans disappeared". Di YouTube diset **Not made for kids** tapi tetap ramah keluarga.
- **Pembeda:** bingkai Archive Log, fakta nyata di tiap episode, low-poly 3D khas, misteri berseri, dan mulut LED (dubbing ke bahasa apa pun terlihat pas).
- **Menjauh dari** WALL-E (tidak ada robot sampah, tidak ada kisah cinta robot sebagai inti), Laputa, *Three Robots* (tidak sinis, tidak mengejek manusia), dan Roz (*The Wild Robot*).

## 2. Narator: TAWI (T-4W1)
- **Bentuk:** kubus ±60 cm bersudut tumpul, krem dengan aksen teal. Sisi depannya layar LED (mata pil + bar mulut). Panel surya kecil di atas.
- **Mode** (modul meluncur keluar, ada SFX servo):
  - `kubus`: diam, intro, avatar
  - `roda`: jalan rata
  - `kaki`: tangga, reruntuhan
  - `tangan`: capit 3 jari
  - `antena`: menyala saat siaran/narasi
  - bisa digabung, mis. `roda+tangan+antena`
- **Sifat:** pengarsip yang penasaran, hangat, humor kering, sedikit terlalu teliti. Suka mengoleksi petunjuk tentang manusia dan kadang salah menebak gunanya.
- **Pembuka tetap:** *"Archive Log number N. If any human is still out there… hello."*
- **Penutup tetap:** satu petunjuk The Quiet + satu pertanyaan untuk penonton, lalu *"Tawi, signing off. Stay charged."*
- **Peran:** narator voice-over (`narasi`), host yang bicara ke kamera (`ke: "kamera"`), sekaligus tokoh di dalam cerita.

## 3. Pemeran
| Robot | Siluet & warna | Tugas lama → sekarang | Sifat | Gaya bicara (EN) |
|---|---|---|---|---|
| **SEMA** | tiang ramping, kepala lampu lalu lintas, dua lengan bendera; kuning-abu | mengatur lalu lintas → mengatur rusa, daun, dan teman-temannya | taat aturan, tepat waktu, diam-diam lembut | formal, menyebut aturan: *"Rule fourteen: no rolling in the rain."* |
| **PIP** | bola kuning kecil, 4 baling-baling | drone paket → pengintai dan pengantar pesan | hiperaktif, nekat, suka gosip | pendek, cepat, berulang: *"Tawi! Tawi! Big news!"* |
| **SPROUT** | kotak lebar berkaki 4, kubah rumah kaca di punggung, lengan penyiram; hijau | robot kebun → kebun atap dan hewan | sabar, lembut, pelupa | pelan, perumpamaan tanaman: *"Patience. Even moss gets there."* |
| **GRIT** | badan segi enam, 6 kaki laba-laba, lengan alat, visor las; oranye | montir → menjaga panel surya Depot | galak, sinis, diam-diam peduli | singkat, blak-blakan: *"Fifth. I count my bolts."* |
| **BOW** | kerucut ramping beroda satu, dasi kupu-kupu logam; biru tua | pelayan hotel → tiap malam masih menyiapkan meja untuk "tamu manusia" | nostalgik, lucu-haru | sopan berlebihan, kuno: *"Dinner is served, honoured guests."* |
| **WARDEN** (antagonis jenaka) | drone kotak, lampu sirine, megafon; putih-abu | penegak aturan → menilang mobil berkarat, memasang "dilarang masuk" | kaku, sok berkuasa, bisa diajak kompromi | birokratis, keras: *"VIOLATION 7-B. Unauthorized joy."* |
| **KRAA** (hewan) | burung gagak hitam | mencuri baut berkilau | cerdik, rival Pip | hanya "Kraa!" dan meniru 1–3 kata |

**Hubungan:**
- Tawi ↔ Grit: sahabat yang saling menggerutu.
- Pip ↔ Kraa: rival.
- Sema ↔ Warden: sama-sama "petugas", beda hati.
- Bow menganggap semua robot "tamu".
- Sprout ibu kebun bagi semuanya.

**Suara:** satu suara ElevenLabs per robot (Voice Library/Voice Design, **tidak meniru orang nyata**), dipakai untuk semua bahasa. Efek robot ringan diatur di `pustaka/robot/suara.json`. Mulut LED mengikuti kerasnya suara.

## 4. Tempat
| Tempat | Latar mesin | Isi |
|---|---|---|
| **The Depot** | `depot` | Terminal bus beratap surya; bus tua berlumut, bengkel Grit, bantalan isi daya, kebun pot Sprout. Rumah bersama. |
| **City Street** | `jalan-kota` | Perempatan, deret toko kosong, mobil berkarat ditumbuhi pohon, lampu lalu lintas Sema, lampu jalan surya yang berkedip. |
| **The Archive** | `arsip` | Perpustakaan dua lantai; jendela atap dengan berkas cahaya, papan petunjuk Tawi, sarang Kraa di rak atas. |
| Rooftop Garden, Flooded Line, Tower of Lights, hotel Bow | (belum) | Dibuat dengan `/latar-baru` saat episode membutuhkannya. |

## 5. Gaya visual
- 3D low-poly flat (bayangan dua tingkat), warna hangat, kabut lembut. Pilihan gaya **flat vs garis tepi** masih menunggu keputusan; sementara dipakai flat.
- Wajah = layar LED. Ekspresi dan simbol tanpa tulisan.
- Kamera sinematik tapi tenang: hard cut, push-in pelan, `insert` untuk petunjuk, `drone`/`estab` untuk pembuka.
- Waktu dan cuaca sebagai warna emosi: fajar = harapan, siang = sibuk, senja = haru, malam = misteri, hujan = masalah.

## 6. Misteri "The Quiet"
Lihat `EPISODE.md` bagian "Ruang penulis". Aturan: tiap episode hanya **satu** petunjuk kecil; petunjuk tidak pernah dijelaskan; Tawi menebak dan sering salah, penonton ikut menebak di komentar.
