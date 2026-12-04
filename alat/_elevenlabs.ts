// Bagian bersama untuk skrip yang memakai ElevenLabs (suara.ts, bahasa.ts, sfx.ts) + olah audio ffmpeg.
// API key dibaca dari .env (ELEVENLABS_API_KEY); nilainya TIDAK PERNAH dicetak.
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { parseEnv } from "util";
import { FPS } from "../pustaka/mesin/tipe";
import { AKAR, gagal } from "./_bersama";

export const API = "https://api.elevenlabs.io/v1";

export const bacaKey = () => {
  const fileEnv = path.join(AKAR, ".env");
  if (!fs.existsSync(fileEnv)) gagal("File .env tidak ada di akar proyek. Buat dari .env.example lalu isi ELEVENLABS_API_KEY sendiri.");
  const key = parseEnv(fs.readFileSync(fileEnv, "utf8").replace(/^\uFEFF/, "")).ELEVENLABS_API_KEY?.trim();
  if (!key) gagal("ELEVENLABS_API_KEY kosong di .env. Isi sendiri (jangan tempel key di chat).");
  return key!;
};

const ffmpeg = (args: string[], pesan: string) => {
  const r = spawnSync("ffmpeg", ["-hide_banner", ...args], { maxBuffer: 1024 * 1024 * 200 });
  if (r.status !== 0) gagal(`${pesan}: ${r.stderr?.toString().slice(-600)}`);
  return r;
};
const ganti = (file: string, akhiran: string) => file.replace(/\.mp3$/i, `.${akhiran}.mp3`);

/** jalankan filter audio dan timpa file */
export const olahFilter = (file: string, af: string, label = "olah") => {
  const s = ganti(file, label);
  ffmpeg(["-v", "error", "-y", "-i", file, "-af", af, "-ar", "44100", "-ac", "1", "-b:a", "128k", s], `ffmpeg gagal (${label}) ${path.basename(file)}`);
  fs.renameSync(s, file);
};

/** integrated loudness (LUFS) */
export const ukurLUFS = (f: string) => {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", f, "-af", "ebur128", "-f", "null", "-"], { maxBuffer: 1024 * 1024 * 50 });
  const hasil = [...(r.stderr?.toString() ?? "").matchAll(/I:\s+(-?[\d.]+) LUFS/g)];
  if (!hasil.length) gagal(`ffmpeg gagal mengukur ${f}`);
  return Number(hasil[hasil.length - 1][1]);
};

/** ratakan ke -16 LUFS (dialog), buang dengung < 80 Hz, limiter menjaga puncak */
export const ratakanSuara = (file: string, target = -16) => {
  let gain = target - ukurLUFS(file);
  const s = ganti(file, "rata");
  for (let i = 0; i < 4; i++) {
    gain = Math.max(-20, Math.min(30, gain));
    ffmpeg(["-v", "error", "-y", "-i", file, "-af", `highpass=f=80,volume=${gain.toFixed(2)}dB,alimiter=limit=0.84:attack=2:release=50:level=false`, "-ar", "44100", "-ac", "1", "-b:a", "128k", s], `ffmpeg gagal meratakan ${file}`);
    const selisih = target - ukurLUFS(s);
    if (Math.abs(selisih) < 0.5) break;
    gain += selisih;
  }
  fs.renameSync(s, file);
};

/** buang hening di awal & akhir */
export const pangkasHening = (file: string) => {
  const ujung = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02";
  olahFilter(file, `${ujung},areverse,${ujung.replace("0.02", "0.08")},areverse`, "pangkas");
};

/** versi pengolahan; naikkan bila efek/perataan diubah supaya semua suara diolah ulang (gratis, dari cache) */
export const VERSI_OLAH = 1;

/** mentah → olahan: pangkas hening, efek robot, tempo (atempo ≤ 1.08, gratis), ratakan −16 LUFS */
export const olahSuara = (mentah: string, keluar: string, o: { efek?: string; tempo?: number }) => {
  fs.mkdirSync(path.dirname(keluar), { recursive: true });
  fs.copyFileSync(mentah, keluar);
  pangkasHening(keluar);
  const af = [o.efek, o.tempo && Math.abs(o.tempo - 1) > 0.001 ? `atempo=${o.tempo.toFixed(3)}` : ""].filter(Boolean).join(",");
  if (af) olahFilter(keluar, af, "efek");
  ratakanSuara(keluar);
};

/** durasi (detik) dan kerasnya suara per frame (0..1) */
export const amplopDanDurasi = (file: string) => {
  const LAJU = 8000;
  const r = ffmpeg(["-v", "error", "-i", file, "-ac", "1", "-ar", String(LAJU), "-f", "s16le", "-"], `ffmpeg gagal membaca ${file}`);
  const buf = r.stdout as Buffer;
  const n = Math.floor(buf.length / 2);
  const perFrame = LAJU / FPS;
  const nilai: number[] = [];
  for (let f = 0; f * perFrame < n; f++) {
    let jumlah = 0;
    const a = Math.floor(f * perFrame), b = Math.min(n, Math.floor((f + 1) * perFrame));
    for (let i = a; i < b; i++) {
      const v = buf.readInt16LE(i * 2) / 32768;
      jumlah += v * v;
    }
    nilai.push(Math.sqrt(jumlah / Math.max(1, b - a)));
  }
  const maks = Math.max(0.0001, ...nilai);
  return { durasi: n / LAJU, amplop: nilai.map((v) => Math.round((v / maks) * 100) / 100) };
};

/** TTS sungguhan (BERBAYAR). Bila model menolak language_code, dicoba sekali tanpa itu. */
export const tts = async (o: { key: string; voice: string; teks: string; model: string; pengaturan: Record<string, unknown>; bahasa?: string }) => {
  const kirim = (bahasa?: string) =>
    fetch(`${API}/text-to-speech/${o.voice}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": o.key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text: o.teks, model_id: o.model, voice_settings: o.pengaturan, ...(bahasa ? { language_code: bahasa } : {}) }),
    });
  let r = await kirim(o.bahasa);
  if (!r.ok && o.bahasa && r.status === 400 && /language/i.test(await r.clone().text())) {
    console.log(`\n  ~ model ${o.model} tidak menerima language_code "${o.bahasa}"; dikirim tanpa itu`);
    r = await kirim();
  }
  if (!r.ok) gagal(`ElevenLabs menolak (${r.status}): ${(await r.text()).slice(0, 400)}`);
  return Buffer.from(await r.arrayBuffer());
};

/** suara TIRUAN untuk uji pipeline tanpa kredit: nada bergetar sepanjang perkiraan ucapan */
export const ttsTiruan = (keluar: string, detik: number, nada: number) => {
  fs.mkdirSync(path.dirname(keluar), { recursive: true });
  ffmpeg(
    ["-v", "error", "-y", "-f", "lavfi", "-i", `sine=frequency=${nada}:duration=${detik.toFixed(2)}`, "-af", "tremolo=f=6:d=0.7,volume=0.6,apad=pad_dur=0.15", "-ar", "44100", "-ac", "1", "-b:a", "128k", keluar],
    "ffmpeg gagal membuat suara tiruan",
  );
};
