# Resep Cerita Robotawi

> Cara menulis episode 8–10 menit dan Short yang ditonton sampai habis, lucu di semua bahasa, dan tidak terasa buatan AI.
> Dibaca `/naskah`, `/review`, `/bahasa`, dan `/thumbnail`. Contoh dialog dalam English (bahasa master).

## 1. Struktur episode (8–10 menit)
| Bagian | Waktu | Isi |
|---|---|---|
| Cold open | 0:00–0:30 | Frame pertama **sudah terjadi sesuatu** (lampu padam, Pip menabrak, benda aneh jatuh). Kalimat pertama ≤ 12 kata. Pertanyaan terbuka yang membuat orang bertahan. |
| Archive Log | ≤ 0:15 | *"Archive Log number N. If any human is still out there… hello."* + satu kalimat janji episode. Pendek, jangan bertele-tele. |
| Babak 1: masalah | ±2 menit | Tujuan robot jelas dan kecil. Halangan pertama. |
| Babak 2: komplikasi + fakta nyata | ±3–4 menit | Masalah membesar. Tawi menjelaskan **fakta nyata** lewat narasi + visual (≤ 30 dtk, bukan kuliah). Twist kecil di tengah (±4:00–5:00). |
| Babak 3: penyelesaian | ±2 menit | Robot menyelesaikannya dengan sifat khasnya (bukan kebetulan). Satu momen haru kecil. |
| Penutup Tawi | ±30 dtk | Petunjuk The Quiet (insert, tanpa penjelasan) + tebakan Tawi + **satu pertanyaan untuk penonton** + *"Tawi, signing off. Stay charged."* |
| End screen | 20 dtk | Gambar tenang (Depot senja) tanpa dialog penting. |

**Retensi:**
- Tujuan kecil baru tiap **60–90 dtk**.
- Gambar berganti tiap ≤ 6 dtk.
- Lelucon visual minimal tiap 30 dtk.
- Jangan ada bagian 20 dtk tanpa robot bergerak atau bicara.
- Pergantian adegan menjadi titik jeda iklan yang alami (`render` mengusulkannya); jangan menaruh momen penting tepat sesudah pergantian adegan pertama di menit 1–2.

**Bab YouTube:** minimal 3, judul bab English pendek di kolom `bab` adegan.

## 2. Short (20–45 dtk)
- Gag visual yang tetap lucu **tanpa suara**. Dialog 1–3 kalimat pendek.
- Detik 0: sesuatu sudah terjadi. Akhir: punchline visual atau loop (frame akhir menyambung ke frame awal).
- Satu benda, satu salah paham, satu reaksi.

## 3. Humor yang jalan di semua negara
- **Visual dan situasi**, bukan permainan kata. Lelucon yang bergantung pada bunyi kata English akan hilang saat dubbing.
- Sumber andalan: robot salah paham benda manusia; robot tetap menjalankan tugas lama yang tidak berguna; perbedaan sifat (Grit vs Bow); komedi fisik (jatuh, tersangkut, baling-baling kusut); kesabaran Sprout vs kecepatan Pip.
- Hindari: rujukan budaya/merek satu negara, politik, agama, lelucon yang mengejek manusia atau kelompok.
- **Tunjukkan, jangan katakan:** emosi lewat ekspresi LED + aksi + simbol. Robot tidak berkata "I'm sad".

## 4. Dialog English yang mudah di-dubbing
- Kalimat pendek (≤ 12 kata ideal; maksimal 28 kata per baris, karena `cek` memberi saran di atasnya).
- Tiap robot terdengar seperti dirinya (lihat SERIES-BIBLE). Uji: tutup nama tokoh; kalau kalimatnya bisa diucapkan siapa saja, tulis ulang.
- Hindari idiom yang sulit diterjemahkan ("break a leg", "piece of cake"); kalau dipakai, harus bisa diganti padanan di 4 bahasa.
- Angka dan nama mudah diucapkan. Nama robot tidak diterjemahkan.
- Beri ruang: baris penting diikuti jeda/aksi, karena terjemahan biasanya 10–20% lebih panjang.
- Nada ElevenLabs (`nada`) dipakai untuk momen khusus: `[whispers]`, `[laughs]`, `[gasps]`, `[sighs]`, `[excited]`. Satu atau dua tag, jangan berlebihan.

## 5. Fakta nyata
- Satu fakta utama per episode, akurat, dengan sumber di `1-naskah.md`.
- Disampaikan Tawi seperti menemukan arsip: *"According to my archive…"*. Visual menunjukkan, narasi ≤ 30 dtk.
- Jangan membesar-besarkan angka. Kalau sumber berbeda pendapat, pakai yang konservatif atau katakan "about".

## 6. Judul (English)
- ≤ 60 karakter, rasa penasaran + konkret. Rumus:
  - **Pertanyaan "what if":** *What Robots Do When the Lights Go Out*
  - **Situasi aneh:** *This Robot Still Sets Dinner for Humans Who Left*
  - **Angka/fakta:** *Built for 90 Days, It Lasted 15 Years*
  - **Seri:** *Archive Log #3: The Falling Star* (sebagai subjudul/bab, bukan judul utama, sampai channel dikenal)
- Tanpa clickbait palsu: yang dijanjikan judul harus ada di video.
- Judul per bahasa ditulis ulang agar natural (bukan terjemahan kata per kata), di `3-bahasa.json`.

## 7. Deskripsi, tag, komentar tersemat
- Deskripsi:
  - 2 kalimat hook
  - 1 paragraf isi
  - "Real fact in this episode:" + sumber
  - bab
  - 3–5 hashtag (#robots #animation #whatif)
- Komentar tersemat: pertanyaan Tawi dari penutup (*"Where do you think the humans went? Tawi is listening."*).

## 8. Thumbnail
- Satu wajah LED besar dengan ekspresi kuat + satu benda/situasi aneh + kontras warna (teal/oranye, senja/malam).
- Melengkapi judul, bukan mengulanginya. Terbaca di ukuran 160 px.
- **Tanpa teks** secara bawaan. Varian berteks (≤ 3 kata per bahasa) hanya untuk uji.
- Tiga varian berbeda konsep untuk YouTube Test & Compare.

## 9. Anti-slop: dialog yang tidak terasa buatan AI
Diadaptasi dari [no-ai-slop](https://github.com/petergyang/no-ai-slop) dan [stop-slop](https://github.com/hardikpandya/stop-slop). Penonton menutup video bukan karena tahu itu AI, tapi karena dialognya generik.

### 9a. Dibuang (dicek otomatis `npm run cek`, saran `slop`)
| Pola | Contoh buruk | Perbaikan |
|---|---|---|
| Kata khas AI | "Let's delve into…", "a testament to", "tapestry", "embark on a journey" | Kata biasa: "Let's look." |
| Kontras "not X, it's Y" | "It's not about power. It's about friendship." | Langsung Y, atau tunjukkan saja. |
| Tiga serangkai | "Bolts, wires, and screws are gone." | Dua hal, atau satu yang paling lucu. |
| Menyebut emosi | "I feel so sad." | Ekspresi `sedih` + aksi; kalimat tentang hal lain. |
| Menjelaskan lelucon/perasaan | "That's why Grit is grumpy." | Hapus. |
| Moral di akhir | "The lesson is: teamwork matters." | Akhiri dengan reaksi/gambar dan pertanyaan Tawi. |
| Penghubung tulisan | "Furthermore", "Moreover", "Ultimately" | "And", "Also", atau buang. |
| Em dash di dialog | "I found it — the bolt." | Titik atau koma. |

### 9b. Dicek manual
- **Ritme seragam** (saran `ritme`): 4+ baris berurutan sama panjang. Selingi seruan ("Wait. What?!"), kalimat terpotong, atau aksi tanpa bicara.
- **Pembuka berulang** (saran `pembuka`): semua baris dibuka "Oh," atau "Well,".
- **Uji pindah episode:** kalimat yang cocok ditempel ke episode lain = generik. Ganti dengan detail spesifik (angka baut, nama tempat Depot, benda nyata).
- **Kalimat kutipan/motivasi:** buang.
- **Edit minimal:** kalimat yang sudah lucu dan khas jangan dihaluskan.

### 9c. Skor naskah (dipakai `/naskah` dan `/review`)
Nilai 1–10 tiap dimensi; **di bawah 35/50 revisi**.
1. **Langsung:** sesuatu terjadi di detik pertama.
2. **Ritme:** panjang kalimat bervariasi; ada seruan, potongan, jeda aksi.
3. **Percaya penonton:** tidak ada yang menjelaskan lelucon, petunjuk, atau perasaan.
4. **Autentik:** tiap robot terdengar seperti dirinya.
5. **Padat:** tidak ada baris yang bisa dihapus tanpa merusak cerita.

### 9d. Orisinalitas (kebijakan YouTube soal konten berulang, Juli 2026)
- `npm run orisinal -- NNN`:
  - Premis mirip (≥ 0,12) → ubah fakta, konflik, atau sudut pandang.
  - Susunan adegan mirip (≥ 0,7) → ganti latar, waktu, atau pasangan robot.
- Tiap episode wajib punya cerita, fakta, lokasi/waktu, dan komposisi yang berbeda. Bingkai Archive Log boleh tetap, isinya tidak.
