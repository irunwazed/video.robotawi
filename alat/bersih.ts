// Menampilkan file yang bisa dibuat ulang (untuk mengosongkan disk). TIDAK menghapus apa pun tanpa --ya.
// Tidak pernah menyentuh suara yang sudah dibayar: out/*/media/suara, out/_cache/suara, cache/.
// Pakai: npm run bersih                 (daftar kandidat + ukuran)
//        npm run bersih -- --ya         (hapus kandidat di daftar; tanyakan dulu ke pemilik proyek!)
import fs from "fs";
import path from "path";
import { AKAR, DIR_CACHE, DIR_OUT, KONFIG } from "./_bersama";

const ya = process.argv.includes("--ya");

/** path yang tidak boleh dihapus (atau berisi sesuatu yang tidak boleh dihapus) */
const DILINDUNGI = (p: string) => {
  const r = path.relative(AKAR, p).replace(/\\/g, "/");
  return /(^|\/)media\/suara(\/|$)/.test(r) || /(^|\/)_cache\/suara(\/|$)/.test(r) || path.resolve(p).startsWith(path.resolve(DIR_CACHE));
};

const ukuran = (p: string): number => {
  if (!fs.existsSync(p)) return 0;
  const s = fs.statSync(p);
  if (!s.isDirectory()) return s.size;
  return fs.readdirSync(p).reduce((n, e) => n + ukuran(path.join(p, e)), 0);
};
const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

const kandidat: { p: string; ket: string }[] = [];
const tambah = (p: string, ket: string) => fs.existsSync(p) && !DILINDUNGI(p) && kandidat.push({ p, ket });

// folder sementara Remotion (bundle, frame): selalu bisa dibuat ulang
if (KONFIG.tmp && fs.existsSync(KONFIG.tmp))
  for (const e of fs.readdirSync(KONFIG.tmp)) tambah(path.join(KONFIG.tmp, e), "sementara Remotion");
// sel lembar pustaka & uji
tambah(path.join(DIR_OUT, "_pustaka", "_sel"), "sel lembar pustaka (lembar PNG tetap ada)");
tambah(path.join(DIR_OUT, "_uji"), "hasil uji mesin/GL");
// per video: potongan render, bingkai pratinjau (hasil akhir & media/suara TIDAK disentuh)
if (fs.existsSync(DIR_OUT))
  for (const v of fs.readdirSync(DIR_OUT).filter((f) => /^\d{3}-/.test(f))) {
    tambah(path.join(DIR_OUT, v, "hasil", "_potongan"), "potongan render (sudah digabung)");
    tambah(path.join(DIR_OUT, v, "hasil", "_sel"), "bingkai lembar pratinjau");
  }

const total = kandidat.reduce((n, k) => n + ukuran(k.p), 0);
console.log(`\nKandidat yang bisa dibuat ulang (${mb(total)}):`);
if (!kandidat.length) console.log("  (tidak ada)");
for (const k of kandidat) console.log(`  ${mb(ukuran(k.p)).padStart(10)}  ${path.relative(AKAR, k.p) || k.p}  (${k.ket})`);
console.log("\nTidak pernah dihapus: out/*/media/suara, out/_cache/suara, cache/ (suara ElevenLabs yang sudah dibayar).");

if (!ya) {
  console.log("Tidak ada yang dihapus. Jalankan dengan --ya HANYA setelah pemilik proyek setuju.\n");
  process.exit(0);
}
for (const k of kandidat) {
  if (DILINDUNGI(k.p)) continue;
  fs.rmSync(k.p, { recursive: true, force: true });
  console.log(`  dihapus: ${path.relative(AKAR, k.p) || k.p}`);
}
console.log(`\n✓ ${mb(total)} dikosongkan\n`);
