// Membuat folder proyek video baru dari video/_templat.
// Pakai: npm run video-baru -- "The falling star" [lebar|short]
//        npm run video-baru -- "Pip vs the selfie stick" short --dari 003 --adegan 2,3   (Short turunan episode)
// Nomor 900-999 dicadangkan untuk video uji (tidak ikut penomoran).
import fs from "fs";
import path from "path";
import { DIR_VIDEO, Proyek, bacaJson, cariVideo, daftarFolderVideo, gagal, tulisJson } from "./_bersama";
import { perbaruiDaftar } from "./daftar";
import type { DataVideo } from "../pustaka/mesin/tipe";

const args = process.argv.slice(2);
const opsi = (k: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const bebas = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const judul = bebas[0];
const format = (bebas[1] ?? "lebar") as Proyek["format"];
if (!judul) gagal('Sebutkan judul kerja (English), mis. npm run video-baru -- "The falling star"');
if (!["short", "lebar"].includes(format)) gagal('Format harus "lebar" (16:9, episode) atau "short" (9:16).');

const slug = judul
  .toLowerCase()
  .normalize("NFD")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "")
  .slice(0, 40)
  .replace(/-$/, "");
const nomorTerakhir = Math.max(-1, ...daftarFolderVideo().map((f) => Number(f.slice(0, 3))).filter((n) => n < 900));
const nomor = String(nomorTerakhir + 1).padStart(3, "0");
const id = `${nomor}-${slug}`;
const dir = path.join(DIR_VIDEO, id);

fs.cpSync(path.join(DIR_VIDEO, "_templat"), dir, { recursive: true });

const proyek = bacaJson<Proyek>(path.join(dir, "proyek.json"));
proyek.id = id;
proyek.judul = judul;
proyek.format = format;

const adegan = bacaJson<DataVideo>(path.join(dir, "2-adegan.json"));
adegan.judul = judul;
adegan.format = format;

// Short turunan: salin adegan terpilih (gambar dibingkai ulang 9:16, suara diambil dari cache tanpa biaya)
const dari = opsi("dari");
if (dari) {
  const sumber = cariVideo(dari);
  const nomorAdegan = (opsi("adegan") ?? "").split(",").filter(Boolean).map(Number);
  const dataSumber = bacaJson<DataVideo>(path.join(sumber.dir, "2-adegan.json"));
  const pilih = nomorAdegan.length ? nomorAdegan.map((n) => dataSumber.adegan[n - 1]).filter(Boolean) : dataSumber.adegan;
  if (!pilih.length) gagal(`Adegan ${opsi("adegan")} tidak ada di ${sumber.id} (ada ${dataSumber.adegan.length}).`);
  adegan.adegan = JSON.parse(JSON.stringify(pilih));
  adegan.episode = dataSumber.episode;
  proyek.dari = { video: sumber.id, adegan: nomorAdegan };
  proyek.status.naskah = "lewati";
  proyek.status.adegan = "kasar";
}
tulisJson(path.join(dir, "proyek.json"), proyek);
tulisJson(path.join(dir, "2-adegan.json"), adegan);

perbaruiDaftar();
console.log(`✓ Proyek baru: video/${id}/  (komposisi: v${nomor} final, p${nomor} pratinjau)`);
console.log(`  Langkah berikutnya: ${dari ? `/adegan ${nomor}` : `/naskah ${nomor}`}`);
