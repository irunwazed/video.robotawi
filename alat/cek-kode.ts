// Pemeriksaan kode sebelum render: tsc + aturan determinisme Remotion untuk kode yang digambar.
//  - tanpa Math.random / Date.now / new Date() / performance.now di pustaka/ dan src/ (pakai acak ber-seed dari frame)
//  - tanpa useFrame (R3F) untuk animasi: semua dari useCurrentFrame()
//  - tanpa requestAnimationFrame / setTimeout / setInterval di kode gambar
// Pakai: npm run cek-kode
import fs from "fs";
import path from "path";
import { AKAR, keluaran } from "./_bersama";

const LARANGAN: { pola: RegExp; pesan: string }[] = [
  { pola: /Math\.random\s*\(/, pesan: "Math.random: hasil berbeda tiap render; pakai acak ber-seed" },
  { pola: /Date\.now\s*\(|new Date\s*\(|performance\.now\s*\(/, pesan: "waktu nyata: pakai frame (useCurrentFrame)" },
  { pola: /\buseFrame\s*\(/, pesan: "useFrame R3F: animasi wajib dari useCurrentFrame" },
  { pola: /\b(requestAnimationFrame|setInterval)\s*\(/, pesan: "loop waktu nyata di kode gambar" },
];
/** baris yang sengaja dikecualikan: beri komentar `// cek-kode: boleh` */
const BOLEH = /cek-kode:\s*boleh/;

const berkas: string[] = [];
const jelajah = (d: string) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules" && !e.name.startsWith(".")) jelajah(p); }
    else if (/\.(ts|tsx)$/.test(e.name)) berkas.push(p);
  }
};
["pustaka", "src"].forEach((d) => fs.existsSync(path.join(AKAR, d)) && jelajah(path.join(AKAR, d)));

const temuan: string[] = [];
for (const f of berkas) {
  const baris = fs.readFileSync(f, "utf8").split(/\r?\n/);
  baris.forEach((t, i) => {
    const tanpaKomentar = t.replace(/\/\/.*$/, "");
    if (BOLEH.test(t) || /^\s*(\*|\/\*)/.test(t)) return;
    for (const l of LARANGAN) if (l.pola.test(tanpaKomentar)) temuan.push(`${path.relative(AKAR, f)}:${i + 1}  ${l.pesan}`);
  });
}

process.stdout.write("\n  tsc ...");
const tsc = keluaran("npx tsc --noEmit -p .");
console.log(tsc.kode === 0 ? " lulus" : " GAGAL");
if (tsc.kode !== 0) console.log(tsc.teks.split(/\r?\n/).slice(0, 30).map((s) => `    ${s}`).join("\n"));

console.log(`  determinisme: ${berkas.length} file diperiksa, ${temuan.length} temuan`);
temuan.forEach((t) => console.log(`    - ${t}`));
if (tsc.kode !== 0 || temuan.length) {
  console.error("\n✗ cek-kode gagal\n");
  process.exit(1);
}
console.log("\n✓ cek-kode lulus\n");
