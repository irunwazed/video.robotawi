// Uji cepat WebGL di Chrome headless: render 1 still UjiMesin (draf) lalu cek gambarnya tidak putih/hitam polos.
// Dengan --dua: render frame yang sama dua kali dan bandingkan hash (determinisme).
// Pakai: npm run uji-gl [-- --gl=swangle] [--dua]
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { DIR_OUT, gagal, keluaran, maju } from "./_bersama";
import { denganPerender } from "./_remotion";

const gl = process.argv.find((a) => a.startsWith("--gl="))?.slice(5);
const dua = process.argv.includes("--dua");
const dir = path.join(DIR_OUT, "_uji");
const FRAME = 75;

/** rata-rata & simpangan kecerahan (0..255) lewat ffmpeg signalstats */
const kecerahan = (f: string) => {
  const r = keluaran(`ffmpeg -hide_banner -i "${maju(f)}" -vf "signalstats,metadata=print" -f null -`);
  const ambil = (k: string) => Number(r.teks.match(new RegExp(`signalstats\\.${k}=([\\d.]+)`))?.[1] ?? NaN);
  return { rata: ambil("YAVG"), min: ambil("YMIN"), max: ambil("YMAX") };
};
const hash = (f: string) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 16);

(async () => {
  const t = Date.now();
  const a = path.join(dir, "uji-gl-a.png");
  const b = path.join(dir, "uji-gl-b.png");
  await denganPerender({ gl }, async (p) => {
    await p.still({ id: "UjiMesin", frame: FRAME, keluar: a });
    if (dua) await p.still({ id: "UjiMesin", frame: FRAME, keluar: b });
  });
  const k = kecerahan(a);
  console.log(`\n  ${path.relative(process.cwd(), a)}: kecerahan rata ${k.rata.toFixed(0)}, rentang ${k.min}..${k.max} (${((Date.now() - t) / 1000).toFixed(0)} dtk)`);
  if (!(k.max - k.min > 40)) gagal(`Gambar hampir polos (rentang ${k.min}..${k.max}): WebGL tidak menggambar. Coba ulangi, lalu --gl=swangle.`);
  if (k.rata > 240) gagal("Gambar hampir putih: konteks WebGL gagal. Coba ulangi, lalu --gl=swangle.");
  if (k.rata < 6) gagal("Gambar hampir hitam: cek cahaya/kamera atau WebGL.");
  if (dua) {
    const [ha, hb] = [hash(a), hash(b)];
    if (ha !== hb) gagal(`Tidak deterministik: hash ${ha} ≠ ${hb} untuk frame yang sama (cari Math.random/Date/useFrame).`);
    console.log(`  deterministik: hash ${ha} sama untuk dua render`);
  }
  console.log(`\n✓ WebGL (${gl ?? "konfig"}) bekerja\n`);
})().catch((e) => gagal((e as Error).message));
