// Membuat pustaka/KATALOG.md: ringkasan semua aset untuk dibaca saat menulis naskah/2-adegan.json
// (lebih hemat daripada membaca kode sumber). Pakai: npm run katalog
import fs from "fs";
import path from "path";
import { ROBOT } from "../pustaka/robot";
import { LATAR } from "../pustaka/latar";
import { KATALOG as PROPERTI } from "../pustaka/properti";
import { DAFTAR_EKSPRESI, DAFTAR_SIMBOL, INFO_EKSPRESI, INFO_SIMBOL } from "../pustaka/mesin/led";
import { DAFTAR_AKSI, DAFTAR_CUACA, DAFTAR_PRESET, DAFTAR_WAKTU } from "../pustaka/mesin/tipe";
import { AKAR } from "./_bersama";

const baca = (rel: string) => {
  const f = path.join(AKAR, rel);
  return fs.existsSync(f) ? (JSON.parse(fs.readFileSync(f, "utf8")) as Record<string, Record<string, { ket?: string; teks?: string; suasana?: string; lisensi?: string }>>) : null;
};
const sfx = baca("pustaka/sfx/daftar.json");
const musik = baca("pustaka/musik/daftar.json");

const KET_AKSI: Record<string, string> = {
  "ke-titik": "jalan/meluncur/terbang ke `ke` (titik, [x,z], robot, properti); `lewat` untuk menghindari halangan",
  masuk: "muncul dari titik luar (`dari`) lalu ke `ke`",
  keluar: "pergi ke titik luar terdekat (atau `ke`) lalu hilang",
  toleh: "menghadap `ke` (robot, properti, titik, atau \"kamera\")",
  lompat: "lompat di tempat (`tinggi`)",
  terbang: "naik ke `tinggi` (robot terbang)",
  mendarat: "turun ke lantai",
  ambil: "ambil `properti` (butuh tangan; Tawi perlu modul tangan)",
  taruh: "taruh benda yang dipegang di `ke`",
  beri: "berikan benda yang dipegang ke robot `ke`",
  tunjuk: "menunjuk `ke`",
  pencet: "menekan `properti`/`ke`",
  angguk: "mengangguk",
  geleng: "menggeleng",
  getar: "bergetar (kaget, kedinginan, rusak)",
  jatuh: "terjatuh/terguling",
  "ubah-mode": "khusus Tawi: `mode` baru, mis. \"roda+tangan\" (modul meluncur keluar + SFX)",
  padam: "robot (tanpa `properti`) kehabisan daya, atau `properti` dimatikan",
  nyala: "robot hidup lagi, atau `properti` dinyalakan",
  lambai: "melambai",
};

const B: string[] = [];
const tulis = (...xs: string[]) => B.push(...xs);
tulis("# Katalog Pustaka Robotawi", "", "> DIBUAT OTOMATIS oleh `npm run katalog`. Jangan diedit manual.", "> Baca file ini (bukan kode sumber) saat menulis naskah atau 2-adegan.json. Satuan meter; kamera depan di +z.", "");

tulis("## Robot", "", "| id | Nama | Gerak | Tinggi | Tangan | Sifat | Gaya bicara (English) |", "|---|---|---|---|---|---|---|");
for (const r of ROBOT) tulis(`| \`${r.id}\` | ${r.nama} | ${r.gerak}${r.melayang ? ` (melayang ${r.melayang} m)` : ""} | ${r.tinggi} m | ${r.tangan ? "ya" : "—"} | ${r.sifat} | ${r.gaya} |`);
tulis("", "Contoh kalimat:");
for (const r of ROBOT) tulis(`- **${r.nama}**: ${r.contoh.map((c) => `"${c}"`).join(" · ")}`);
tulis("", "Mode Tawi: `kubus` atau gabungan `roda`/`kaki` + `tangan` + `antena` dengan `+` (roda dan kaki tidak bersamaan), mis. `roda+tangan+antena`.", "");

tulis("## Ekspresi LED", "", "Semua tanpa tulisan; pola LED dan simbol saja.", "");
for (const e of DAFTAR_EKSPRESI) tulis(`- \`${e}\`: ${INFO_EKSPRESI[e]}`);
tulis("", "## Simbol (gelembung di atas kepala)", "");
for (const s of DAFTAR_SIMBOL) tulis(`- \`${s}\`: ${INFO_SIMBOL[s]}`);
tulis("");

tulis("## Latar", "");
for (const l of LATAR) {
  tulis(`### \`${l.id}\` — ${l.nama}`, "", `${l.ket}`, "", `Waktu bawaan ${l.waktu}${l.dalam ? ", interior" : ""}. Batas jalan [x ${l.batas[0]}..${l.batas[2]}, z ${l.batas[1]}..${l.batas[3]}]. Sudut kamera aman ${l.sudut[0]}°..${l.sudut[1]}° dari depan.`, "");
  tulis("| titik | [x, z] | hadap | keterangan |", "|---|---|---|---|");
  for (const [n, t] of Object.entries(l.titik)) tulis(`| \`${n}\` | [${t.pos.join(", ")}]${t.y ? ` y ${t.y}` : ""} | ${t.hadap ?? "—"} | ${t.jenis === "luar" ? "(luar layar) " : t.jenis === "atas" ? "(hanya terbang) " : ""}${t.ket} |`);
  if (l.penghalang.length) tulis("", `Halangan: ${l.penghalang.map((k) => k.nama ?? "kotak").join(", ")}.`);
  tulis("");
}

tulis("## Properti", "", "| id | Nama (EN) | Ukuran (m) | Menyala | Keterangan |", "|---|---|---|---|---|");
for (const p of PROPERTI) tulis(`| \`${p.id}\` | ${p.nama} | ${p.ukuran.join(" × ")} | ${p.nyala ? "ya" : "—"} | ${p.ket}${p.berkilau ? " (berkilau: incaran Kraa)" : ""} |`);
tulis("");

tulis("## Aksi", "");
for (const a of DAFTAR_AKSI) tulis(`- \`${a}\`: ${KET_AKSI[a] ?? ""}`);
tulis("", "Semua aksi: `oleh` (bawaan tokoh baris), `mulai` (detik sesudah baris mulai), `durasi`, `kecepatan`.", "");

tulis("## Kamera, waktu, cuaca", "", `Preset: ${DAFTAR_PRESET.map((p) => `\`${p}\``).join(" ")}.`, "Rinci: `{ preset, on, ke, sudut, jarak, tinggi, dorong, luncur }`. Kosong = sutradara otomatis.", "", `Waktu: ${DAFTAR_WAKTU.map((x) => `\`${x}\``).join(" ")}. Cuaca: ${DAFTAR_CUACA.map((x) => `\`${x}\``).join(" ")}.`, "");

tulis("## SFX", "");
if (sfx) {
  tulis("Efek:", ...Object.entries(sfx.efek ?? {}).map(([k, v]) => `- \`${k}\`: ${v.ket ?? v.teks ?? ""}`), "", "Suasana:", ...Object.entries(sfx.suasana ?? {}).map(([k, v]) => `- \`${k}\`: ${v.ket ?? v.teks ?? ""}`));
} else tulis("_Belum ada (`pustaka/sfx/daftar.json`). Buat dengan `/sfx-baru`._");
tulis("", "## Musik", "");
if (musik) tulis(...Object.entries(musik.musik ?? musik).filter(([k]) => !k.startsWith("_")).map(([k, v]) => `- \`${k}\`: ${v.suasana ?? ""} ${v.ket ?? ""} (lisensi: ${v.lisensi ?? "?"})`));
else tulis("_Belum ada (`pustaka/musik/daftar.json`)._");
tulis("");

const out = path.join(AKAR, "pustaka", "KATALOG.md");
fs.writeFileSync(out, B.join("\n"), "utf8");
console.log(`\n✓ pustaka/KATALOG.md ditulis (${ROBOT.length} robot, ${LATAR.length} latar, ${PROPERTI.length} properti)\n`);
