---
description: Langkah 0 — buat folder video baru (episode lebar atau Short, bisa turunan episode) (model Haiku)
argument-hint: "judul kerja" [lebar|short] [--dari NNN --adegan 2,3]
model: haiku
---
Awali jawabanmu dengan: **Langkah 0: membuat video baru, memakai model Haiku.**

Argumen: $ARGUMENTS

1. Kalau judul kerja belum ada, tanya dengan AskUserQuestion (pengguna boleh mengetik): "Judul kerja (English, boleh sementara)?"
2. Kalau format belum disebut, tanya: "Episode lebar 8–10 menit (16:9)" / "Short ≤ 60 dtk (9:16)" / "Short turunan dari episode (memakai ulang adegan & suara, gratis)".
   - Turunan: tanya nomor episode sumber dan adegan yang dipakai (lihat `npm run status`).
3. Jalankan `npm run video-baru -- "<judul>" <lebar|short> [--dari NNN --adegan a,b]`.
4. Jangan menulis naskah di langkah ini.

Tutup dengan folder yang dibuat dan:
- Video baru: "Langkah berikutnya: **`/clear`** lalu **`/naskah NNN`**, model **Opus**."
- Short turunan (naskah dilewati, adegan disalin): "Langkah berikutnya: **`/clear`** lalu **`/adegan NNN`**, model **Sonnet** (bingkai ulang 9:16, potong jadi ≤ 60 dtk)."
