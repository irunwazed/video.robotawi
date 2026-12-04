// Membuat ulang video/daftar.ts dari folder-folder video. Jalankan: npm run daftar
// Hanya file yang ditulis tangan (2-adegan.json, 4-thumbnail.json) yang diimpor; suara/SFX dimuat saat render.
import fs from "fs";
import path from "path";
import { DIR_VIDEO, daftarFolderVideo } from "./_bersama";

export const perbaruiDaftar = (diam = false) => {
  const impor: string[] = [];
  const entri: string[] = [];
  for (const id of daftarFolderVideo()) {
    const n = id.slice(0, 3);
    const dir = path.join(DIR_VIDEO, id);
    if (!fs.existsSync(path.join(dir, "2-adegan.json"))) continue;
    impor.push(`import data${n} from "./${id}/2-adegan.json";`);
    const adaThumb = fs.existsSync(path.join(dir, "4-thumbnail.json"));
    if (adaThumb) impor.push(`import thumb${n} from "./${id}/4-thumbnail.json";`);
    entri.push(`  { id: "${id}", data: data${n} as unknown as DataVideo${adaThumb ? `, thumbnail: thumb${n} as unknown as DataThumbnail` : ""} },`);
  }
  const isi = `// DIBUAT OTOMATIS oleh \`npm run daftar\` (dipanggil juga oleh video-baru & thumbnail). Jangan diedit manual.
import type { EntriVideo } from "../pustaka/mesin/entri";
import type { DataThumbnail, DataVideo } from "../pustaka/mesin/tipe";
${impor.join("\n")}

export const DAFTAR_VIDEO: EntriVideo[] = [
${entri.join("\n")}
];
${impor.length ? "" : "export type _Pakai = DataThumbnail | DataVideo;\n"}`;
  fs.writeFileSync(path.join(DIR_VIDEO, "daftar.ts"), isi, "utf8");
  if (!diam) console.log(`✓ video/daftar.ts diperbarui (${entri.length} video)`);
};

if (require.main === module) perbaruiDaftar();
