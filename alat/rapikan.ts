// Memberi id tetap ("b001", "b002", ...) ke baris yang belum punya id di 2-adegan.json.
// Id adalah kunci suara & terjemahan: baris yang sudah punya id TIDAK diubah, jadi aman dijalankan berkali-kali.
// Pakai: npm run rapikan -- 001
import path from "path";
import type { DataVideo } from "../pustaka/mesin/tipe";
import { bacaJson, cariVideo, tulisJson } from "./_bersama";

const { id, dir } = cariVideo(process.argv[2]);
const file = path.join(dir, "2-adegan.json");
const data = bacaJson<DataVideo>(file);

const dipakai = new Set<string>();
data.adegan.forEach((a) => a.baris.forEach((b) => b.id && dipakai.add(b.id)));
let n = Math.max(0, ...[...dipakai].map((x) => Number(x.replace(/^\D+/, "")) || 0));
let baru = 0;
data.adegan.forEach((a) =>
  a.baris.forEach((b) => {
    if (b.id) return;
    let calon: string;
    do calon = `b${String(++n).padStart(3, "0")}`;
    while (dipakai.has(calon));
    dipakai.add(calon);
    // id ditaruh di depan supaya mudah dibaca di JSON
    const isi = { ...b };
    for (const k of Object.keys(b)) delete (b as Record<string, unknown>)[k];
    Object.assign(b, { id: calon }, isi);
    baru++;
  }),
);

if (baru) tulisJson(file, data);
console.log(baru ? `\n✓ ${id}: ${baru} baris diberi id (sampai b${String(n).padStart(3, "0")})\n` : `\n✓ ${id}: semua baris sudah punya id\n`);
