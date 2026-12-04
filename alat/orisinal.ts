// Cek orisinalitas antar-episode (kebijakan YouTube soal konten berulang/inauthentic):
//  1. premis: kata kunci Ide + Hook di 1-naskah.md (bahasa kerja Indonesia + English) dibanding video lain
//  2. struktur: susunan latar, waktu, pemeran, dan properti di 2-adegan.json dibanding video lain
//  3. tema jenuh: kata premis yang sudah muncul di banyak video
// Short turunan (proyek.dari) tidak dibandingkan dengan episode sumbernya.
// Pakai: npm run orisinal            (tema jenuh saja)
//        npm run orisinal -- 003     (+ 3 video termirip dengan 003)
import fs from "fs";
import path from "path";
import { ROBOT } from "../pustaka/robot";
import { LATAR } from "../pustaka/latar";
import { KATALOG } from "../pustaka/properti";
import type { DataVideo } from "../pustaka/mesin/tipe";
import { bacaJson, cariVideo, daftarFolderVideo, DIR_VIDEO, type Proyek } from "./_bersama";

const AMBANG_PREMIS = 0.12;
const AMBANG_STRUKTUR = 0.7;
const AMBANG_JENUH = 4;

const UMUM = new Set(
  `yang dan atau dari untuk dengan pada dalam akan sudah belum masih lagi juga tidak bukan tapi karena kalau jika saat ketika lalu kemudian
  ini itu mereka kita kami apa siapa kenapa bagaimana mana jadi bisa harus mau ingin semua satu dua tiga detik robot robots episode adegan
  premis kalimat fakta nyata sumber petunjuk hening hari quiet hook penonton kamera tawi archive log
  the and that this with from have what when where they them their there then than into your just like about would could should
  will been were being does didn dont doesn isnt its it's here only also very some more most over again still never every
  human humans world after before something nothing someone`.split(/\s+/),
);
for (const r of ROBOT) [r.id, ...r.nama.toLowerCase().split(/\W+/)].forEach((w) => UMUM.add(w));
for (const x of [...LATAR, ...KATALOG]) x.id.split("-").forEach((w) => UMUM.add(w));

const kata = (t: string) =>
  new Set(
    t
      .toLowerCase()
      .replace(/<!--[\s\S]*?-->/g, " ")
      .split(/[^a-z0-9'-]+/)
      .map((w) => w.replace(/'s$/, "").replace(/-?nya$/, "").replace(/(ing|ed|s)$/, ""))
      .filter((w) => w.length >= 4 && !UMUM.has(w) && !/^\d+$/.test(w)),
  );

const jaccard = (a: Set<string>, b: Set<string>) => {
  let sama = 0;
  a.forEach((w) => b.has(w) && sama++);
  return sama / (a.size + b.size - sama || 1);
};

type Info = { premis: Set<string> | null; ide: Set<string> | null; struktur: Set<string> | null; dari?: string };
function baca(folder: string): Info {
  const dir = path.join(DIR_VIDEO, folder);
  const fNaskah = path.join(dir, "1-naskah.md");
  let premis: Set<string> | null = null, ide: Set<string> | null = null;
  if (fs.existsSync(fNaskah)) {
    const isi = fs.readFileSync(fNaskah, "utf8");
    const bagian = (nama: string) => isi.split(/^## /m).filter((b) => b.toLowerCase().startsWith(nama)).join(" ");
    const tIde = bagian("ide").replace(/^ide\s*/i, "").replace(/- (Premis satu kalimat|Fakta nyata yang dipakai \(\+ sumber\)|Petunjuk "Hari Hening" episode ini):/g, " ");
    const tHook = bagian("hook").replace(/^hook[^\n]*/i, "");
    const p = kata(`${folder.slice(4).replace(/-/g, " ")} ${tIde} ${tHook}`);
    const i = kata(tIde);
    if (i.size >= 3) { premis = p; ide = i; }
  }
  let struktur: Set<string> | null = null;
  const fAdegan = path.join(dir, "2-adegan.json");
  if (fs.existsSync(fAdegan)) {
    const d = bacaJson<DataVideo>(fAdegan);
    struktur = new Set(
      d.adegan.flatMap((a) => [
        `latar:${a.latar}`,
        `waktu:${a.latar}/${a.waktu ?? "-"}`,
        `pemeran:${a.robot.map((r) => r.id).sort().join("+")}`,
        ...a.robot.map((r) => `robot:${r.id}`),
        ...(a.properti ?? []).map((p) => `properti:${p.jenis ?? p.id}`),
      ]),
    );
  }
  const proyek = bacaJson<Proyek | null>(path.join(dir, "proyek.json"), null);
  return { premis, ide, struktur, dari: proyek?.dari?.video };
}

const semua = new Map(daftarFolderVideo().filter((f) => Number(f.slice(0, 3)) < 900).map((f) => [f, baca(f)]));

const frek = new Map<string, string[]>();
semua.forEach((v, f) => v.ide?.forEach((w) => frek.set(w, [...(frek.get(w) ?? []), f.slice(0, 3)])));
const jenuh = [...frek.entries()].filter(([, v]) => v.length >= AMBANG_JENUH).sort((a, b) => b[1].length - a[1].length);

const berpremis = [...semua.values()].filter((v) => v.premis).length;
console.log(`\nTema yang sudah sering dipakai (${berpremis} naskah, kata premis di ≥ ${AMBANG_JENUH} video):`);
if (!jenuh.length) console.log("  (belum ada)");
jenuh.slice(0, 15).forEach(([w, v]) => console.log(`  ${w.padEnd(14)} ×${v.length}  (${v.join(", ")})`));

const arg = process.argv[2];
if (arg) {
  const { id } = cariVideo(arg);
  const ini = semua.get(id) ?? baca(id);
  const pembanding = [...semua.entries()].filter(([f, v]) => f !== id && v.dari !== id && ini.dari !== f);
  if (!ini.premis) console.log(`\n~ ${id}: Ide di 1-naskah.md belum diisi; premis belum bisa dibandingkan.`);
  else {
    const mirip = pembanding.filter(([, v]) => v.premis).map(([f, v]) => ({ f, skor: jaccard(ini.premis!, v.premis!), sama: [...ini.premis!].filter((w) => v.premis!.has(w)) })).sort((a, b) => b.skor - a.skor).slice(0, 3);
    console.log(`\nPremis paling mirip dengan ${id}:`);
    if (!mirip.length) console.log("  (belum ada pembanding)");
    mirip.forEach((m) => console.log(`  ${m.skor.toFixed(2)}  ${m.f}  [${m.sama.slice(0, 8).join(", ")}]`));
    if (mirip[0] && mirip[0].skor >= AMBANG_PREMIS) console.log(`~ saran: premis mirip ${mirip[0].f} (${mirip[0].skor.toFixed(2)} ≥ ${AMBANG_PREMIS}). Ganti fakta nyata, konflik, atau sudut pandang robotnya`);
    const pakai = jenuh.filter(([w]) => ini.ide?.has(w)).map(([w]) => w);
    if (pakai.length) console.log(`~ saran: memakai tema jenuh: ${pakai.join(", ")}. Boleh, asal konflik dan penyelesaiannya baru`);
  }
  if (ini.struktur) {
    const mirip = pembanding.filter(([, v]) => v.struktur).map(([f, v]) => ({ f, skor: jaccard(ini.struktur!, v.struktur!) })).sort((a, b) => b.skor - a.skor).slice(0, 3);
    console.log(`\nSusunan adegan paling mirip (latar, waktu, pemeran, properti):`);
    if (!mirip.length) console.log("  (belum ada pembanding)");
    mirip.forEach((m) => console.log(`  ${m.skor.toFixed(2)}  ${m.f}`));
    if (mirip[0] && mirip[0].skor >= AMBANG_STRUKTUR) console.log(`~ saran: susunan adegan hampir sama dengan ${mirip[0].f}. Pakai latar/waktu/cuaca lain atau pasangan robot berbeda supaya tidak terlihat seperti templat`);
  }
}
console.log("");
