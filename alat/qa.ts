// QA hasil render (dipanggil otomatis oleh npm run render; bisa dijalankan sendiri):
//  - panjang video = jadwal; tiap track audio = panjang video ±0.1 dtk (syarat track multi-bahasa YouTube)
//  - loudness tiap track −14 ±1 LUFS, true peak ≤ −1.5 dBTP
//  - frame hitam > 0.7 dtk di luar transisi, frame putih (WebGL gagal), frame beku > 3 dtk
// Hasil: out/NNN/hasil/qa.json. Pakai: npm run qa -- 001
import fs from "fs";
import path from "path";
import { hitungJadwal } from "../pustaka/mesin/jadwal";
import { BAHASA_INDUK, FPS, UKURAN, type DataSuara, type DataVideo } from "../pustaka/mesin/tipe";
import { bacaJson, cariVideo, dirOut, gagal, keluaran, maju, tulisJson } from "./_bersama";

const { id, dir } = cariVideo(process.argv[2]);
const nomor = id.slice(0, 3);
const out = dirOut(id);
const data = bacaJson<DataVideo>(path.join(dir, "2-adegan.json"));
const suaraEn = bacaJson<DataSuara | null>(out.suara(BAHASA_INDUK), null) ?? undefined;
const j = hitungJadwal(data, suaraEn);
const master = path.join(out.hasil, `${nomor}.mp4`);
if (!fs.existsSync(master)) gagal(`Belum ada ${path.relative(process.cwd(), master)}. Jalankan npm run render dulu.`);

const salah: string[] = [];
const saran: string[] = [];
const durasi = (f: string) => Number(keluaran(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${maju(f)}"`).teks.trim());
const ukuran = (f: string) => keluaran(`ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=x "${maju(f)}"`).teks.trim();

const dVideo = durasi(master);
const dJadwal = j.total / FPS;
if (Math.abs(dVideo - dJadwal) > 0.1) salah.push(`video ${dVideo.toFixed(2)} dtk ≠ jadwal ${dJadwal.toFixed(2)} dtk`);
const uk = ukuran(master);
const harap = UKURAN[data.format];
if (uk !== `${harap.w}x${harap.h}`) saran.push(`ukuran video ${uk} (final ${harap.w}x${harap.h}; wajar bila --draf)`);

// --- audio ---
const audio: Record<string, { durasi: number; lufs: number | null; tp: number | null }> = {};
const dirAudio = path.join(out.hasil, "audio");
for (const f of fs.existsSync(dirAudio) ? fs.readdirSync(dirAudio).filter((x) => x.endsWith(".wav")).sort() : []) {
  const l = f.split(".").slice(1, -1).join(".");
  const file = path.join(dirAudio, f);
  const r = keluaran(`ffmpeg -hide_banner -nostats -i "${maju(file)}" -af ebur128=peak=true -f null -`).teks;
  const I = [...r.matchAll(/I:\s+(-?[\d.]+|-inf) LUFS/g)].at(-1)?.[1];
  const P = [...r.matchAll(/Peak:\s+(-?[\d.]+|-inf) dBFS/g)].at(-1)?.[1];
  const lufs = I && I !== "-inf" ? Number(I) : null;
  const tp = P && P !== "-inf" ? Number(P) : null;
  const d = durasi(file);
  audio[l] = { durasi: d, lufs, tp };
  if (Math.abs(d - dVideo) > 0.1) salah.push(`audio ${l}: ${d.toFixed(2)} dtk ≠ video ${dVideo.toFixed(2)} dtk`);
  if (lufs === null || lufs < -60) saran.push(`audio ${l}: hampir sunyi (tanpa suara?)`);
  else if (Math.abs(lufs + 14) > 1) salah.push(`audio ${l}: ${lufs.toFixed(1)} LUFS (target −14 ±1)`);
  if (tp !== null && tp > -1.3) salah.push(`audio ${l}: true peak ${tp.toFixed(1)} dBTP (maks −1.5)`);
}
if (!Object.keys(audio).length) saran.push("tidak ada track audio (render --tanpa-suara?)");

// --- gambar: hitam, putih, beku (dipindai 4 fps, kecil, supaya cepat) ---
const transisi = j.adegan.map((ja) => ja.mulai / FPS);
const dekatTransisi = (t0: number, t1: number) => transisi.some((t) => t0 < t + 0.8 && t1 > t - 0.8) || t1 > dVideo - 0.8 || t0 < 0.8;
const r = keluaran(
  `ffmpeg -hide_banner -nostats -i "${maju(master)}" -vf "fps=4,scale=320:-2,blackdetect=d=0.5:pix_th=0.08,freezedetect=n=0.0008:d=3,signalstats,metadata=print:key=lavfi.signalstats.YAVG" -an -f null -`,
).teks;
const hitam = [...r.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
for (const [a, b] of hitam) if (b - a > 0.7 && !dekatTransisi(a, b)) salah.push(`frame hitam ${a.toFixed(1)}–${b.toFixed(1)} dtk`);
const yavg = [...r.matchAll(/pts_time:([\d.]+)[\s\S]*?YAVG=([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
const putih = yavg.filter(([, y]) => y > 235).map(([t]) => t);
if (putih.length) salah.push(`frame putih di ${putih.slice(0, 8).map((t) => t.toFixed(1)).join(", ")} dtk (WebGL gagal? render ulang potongan itu dengan --ulang)`);
const beku = [...r.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
for (const [a, d] of beku) saran.push(`gambar hampir diam ${a.toFixed(1)}–${(a + d).toFixed(1)} dtk (${d.toFixed(1)} dtk); pastikan disengaja`);

const lolos = !salah.length;
tulisJson(path.join(out.hasil, "qa.json"), { id, lolos, tanggal: new Date().toISOString(), video: { durasi: dVideo, jadwal: dJadwal, ukuran: uk }, audio, hitam, putih, beku, salah, saran }); // cek-kode: boleh (alat, bukan gambar)
console.log(`\n${lolos ? "✓" : "✗"} QA ${id}: video ${dVideo.toFixed(1)} dtk ${uk}`);
for (const [l, a] of Object.entries(audio)) console.log(`  ${l.padEnd(6)} ${a.durasi.toFixed(2)} dtk · ${a.lufs?.toFixed(1) ?? "-inf"} LUFS · TP ${a.tp?.toFixed(1) ?? "-inf"} dBTP`);
salah.forEach((s) => console.log(`  - ${s}`));
saran.forEach((s) => console.log(`  ~ ${s}`));
console.log("");
if (!lolos) process.exit(1);
