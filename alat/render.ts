// Render akhir (langkah 7). Gambar dirender SEKALI per potongan adegan (bisa dilanjutkan bila terputus),
// audio per bahasa dirender terpisah (komposisi yang sama, audioSaja) lalu diratakan −14 LUFS / −1.5 dBTP.
// Hasil di out/NNN/hasil/:
//   NNN.mp4                 video master + audio English
//   audio/NNN.<bahasa>.wav  track audio tiap bahasa (YouTube Studio → Languages → audio track)
//   sub/NNN.<bahasa>.srt    subtitle tiap bahasa
//   qa.json                 laporan npm run qa
// dan blok SIAP UNGGAH di video/NNN/5-unggah.md.
// Pakai: npm run render -- 001 [--tanpa-suara] [--bahasa en,id] [--ulang] [--draf]
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { idKomposisi, idPratinjau } from "../pustaka/mesin/entri";
import { hitungJadwal } from "../pustaka/mesin/jadwal";
import { BAHASA_INDUK, FPS, type DataSuara, type DataVideo } from "../pustaka/mesin/tipe";
import { AKAR, bacaJson, bacaProyek, cariVideo, gagal, jalankan, keluaran, maju, tulisJson, tulisProyek } from "./_bersama";
import { denganPerender } from "./_remotion";
import { siapkanMedia } from "./_media";
import { bacaBahasa } from "./_suara";
import { perbaruiDaftar } from "./daftar";

const args = process.argv.slice(2);
const nilai = (k: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const { id, dir } = cariVideo(args[0]);
const nomor = id.slice(0, 3);
const tanpaSuara = args.includes("--tanpa-suara");
const ulang = args.includes("--ulang");
/** --draf: komposisi kecil pNNN (uji pipeline cepat) */
const draf = args.includes("--draf");
const VERSI = 1;

perbaruiDaftar(true);
const out = siapkanMedia(id);
const data = bacaJson<DataVideo>(path.join(dir, "2-adegan.json"));
const terj = bacaBahasa(dir);
const suaraEn = bacaJson<DataSuara | null>(out.suara(BAHASA_INDUK), null) ?? undefined;
if (!suaraEn && !tanpaSuara) gagal("Suara EN belum ada. Buat dengan /suara, atau render uji dengan --tanpa-suara.");
const j = hitungJadwal(data, suaraEn);
const komposisi = draf ? idPratinjau(id) : idKomposisi(id);
const props = { idVideo: id, data, kualitas: draf ? "draf" : "final" };

/** bahasa yang punya suara lengkap (dubbing) */
const bahasaSiap = (): string[] => {
  if (tanpaSuara) return [];
  const pilih = nilai("bahasa")?.split(",");
  const semua = [BAHASA_INDUK, ...terj.bahasa].filter((l) => !pilih || pilih.includes(l));
  return semua.filter((l) => {
    if (l === BAHASA_INDUK) return true;
    const s = bacaJson<DataSuara | null>(out.suara(l), null);
    const n = Object.keys(suaraEn?.baris ?? {}).length;
    const ada = s ? Object.keys(s.baris).length : 0;
    if (ada < n) console.log(`  [${l}] dilewati: suara ${ada}/${n} baris`);
    return ada >= n && n > 0;
  });
};

const sha = (x: unknown) => crypto.createHash("sha1").update(JSON.stringify(x)).digest("hex").slice(0, 12);
const mmss = (d: number) => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, "0")}`;

/** loudnorm dua lintasan ke −14 LUFS / −1.5 dBTP (standar YouTube) */
const ratakanTrack = (masuk: string, keluar: string) => {
  const r = keluaran(`ffmpeg -hide_banner -i "${maju(masuk)}" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null -`);
  const m = r.teks.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
  if (!m) gagal(`loudnorm gagal mengukur ${path.basename(masuk)}`);
  const u = JSON.parse(m![0]) as Record<string, string>;
  const diam = !isFinite(Number(u.input_i));
  const af = diam ? "anull" : `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${u.input_i}:measured_TP=${u.input_tp}:measured_LRA=${u.input_lra}:measured_thresh=${u.input_thresh}:offset=${u.target_offset}:linear=true`;
  jalankan(`ffmpeg -y -loglevel error -i "${maju(masuk)}" -af ${af} -ar 48000 -ac 2 -c:a pcm_s16le "${maju(keluar)}"`, keluar);
};

const siapUnggah = (bahasa: string[], durasi: number) => {
  const bab = j.adegan.map((ja, a) => ({ t: ja.mulai / FPS, judul: data.adegan[a].bab })).filter((x) => x.judul);
  if (bab.length && bab[0].t > 0) bab.unshift({ t: 0, judul: "Intro" });
  bab[0] && (bab[0].t = 0);
  // titik iklan mid-roll: pergantian adegan, ≥ 2 menit terpisah, bukan di 1 menit pertama/terakhir
  const iklan: number[] = [];
  if (data.format === "lebar" && durasi >= 480)
    for (const ja of j.adegan) {
      const t = ja.mulai / FPS;
      if (t > 60 && t < durasi - 60 && t - (iklan.at(-1) ?? 0) >= 120) iklan.push(t);
    }
  const L: string[] = ["<!-- SIAP-UNGGAH (ditulis npm run render; jangan diedit, edit sumbernya) -->", "## SIAP UNGGAH", ""];
  L.push(`- Video: \`out/${id}/hasil/${nomor}.mp4\` (${mmss(durasi)}, audio English)`);
  L.push(`- Audience: **No, it's not made for kids** · Kategori: Film & Animation · Bahasa video: English`);
  if (bab.length) L.push("", "Bab (tempel di akhir deskripsi; minimal 3 bab, bab pertama 0:00):", "```", ...bab.map((b) => `${mmss(b.t)} ${b.judul}`), "```");
  if (iklan.length) L.push("", `Titik iklan mid-roll (pergantian adegan): ${iklan.map(mmss).join(", ")}`);
  L.push("", "| Bahasa | Track audio | Subtitle | Judul |", "|---|---|---|---|");
  for (const l of [BAHASA_INDUK, ...terj.bahasa]) {
    const wav = path.join(out.hasil, "audio", `${nomor}.${l}.wav`);
    const srt = path.join(out.hasil, "sub", `${nomor}.${l}.srt`);
    const judul = l === BAHASA_INDUK ? "(lihat bagian English di atas)" : terj.unggah[l]?.judul || "**belum diisi** (/bahasa)";
    L.push(`| ${l} | ${l !== BAHASA_INDUK && fs.existsSync(wav) ? `\`audio/${nomor}.${l}.wav\`` : l === BAHASA_INDUK ? "(di dalam MP4)" : "—"} | ${fs.existsSync(srt) ? `\`sub/${nomor}.${l}.srt\`` : "—"} | ${judul} |`);
  }
  for (const l of terj.bahasa) {
    const u = terj.unggah[l];
    if (!u?.judul) continue;
    L.push("", `### ${l}`, `- Judul: ${u.judul}`, `- Deskripsi:`, "```", u.deskripsi ?? "", "```", `- Tag: ${(u.tag ?? []).join(", ")}`);
  }
  L.push("", "Langkah di YouTube Studio: unggah MP4 → Languages → tambah bahasa → judul/deskripsi + audio track (.wav) + subtitle (.srt). Hapus auto-dub bahasa yang sama sebelum mengunggah track sendiri.", "<!-- /SIAP-UNGGAH -->");
  const f = path.join(dir, "5-unggah.md");
  const isi = fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
  const blok = L.join("\n");
  const baru = /<!-- SIAP-UNGGAH[\s\S]*?<!-- \/SIAP-UNGGAH -->/.test(isi) ? isi.replace(/<!-- SIAP-UNGGAH[\s\S]*?<!-- \/SIAP-UNGGAH -->/, blok) : `${isi.trimEnd()}\n\n${blok}\n`;
  fs.writeFileSync(f, baru, "utf8");
};

(async () => {
  const t = Date.now();
  const total = j.total;
  const bahasa = bahasaSiap();
  const dirPot = path.join(out.hasil, "_potongan");
  const dirAudio = path.join(out.hasil, "audio");
  fs.mkdirSync(dirPot, { recursive: true });
  fs.mkdirSync(dirAudio, { recursive: true });
  const fileSidik = path.join(dirPot, "sidik.json");
  const sidikLama = ulang ? {} : bacaJson<Record<string, string>>(fileSidik, {});
  const sidik: Record<string, string> = { ...sidikLama };
  console.log(`\n${id}: ${mmss(total / FPS)}, ${j.adegan.length} potongan, ${draf ? "DRAF" : "final"}${suaraEn?.tiruan ? " · SUARA TIRUAN" : ""} · audio: ${bahasa.join(", ") || "(tanpa suara)"}`);

  await denganPerender({ publicDir: out.media }, async (p) => {
    // 1. gambar per adegan (bisu), lewati yang sudah ada dan sidiknya sama
    const daftarPot: string[] = [];
    for (const [a, ja] of j.adegan.entries()) {
      const f = path.join(dirPot, `a${String(a + 1).padStart(2, "0")}.mp4`);
      daftarPot.push(f);
      const s = sha([VERSI, draf, data.format, data.adegan[a], a ? data.adegan[a - 1].latar : "", ja.mulai, ja.panjang, ja.segmen.map((x) => [x.mulai, x.panjang, x.lamaBicara, suaraEn?.baris[x.kunci]?.olah])]);
      if (sidik[path.basename(f)] === s && fs.existsSync(f)) { console.log(`  ${path.basename(f)}: sudah ada`); continue; }
      await p.video({ id: komposisi, props, keluar: f, rentang: [ja.mulai, ja.mulai + ja.panjang - 1], bisu: true, crf: draf ? 26 : 18 });
      sidik[path.basename(f)] = s;
      tulisJson(fileSidik, sidik);
    }
    const daftar = path.join(dirPot, "daftar.txt");
    fs.writeFileSync(daftar, daftarPot.map((f) => `file '${maju(path.basename(f))}'`).join("\n"), "utf8");
    const videoBisu = path.join(dirPot, "video.mp4");
    jalankan(`ffmpeg -y -loglevel error -f concat -safe 0 -i "${maju(daftar)}" -c copy "${maju(videoBisu)}"`, videoBisu);

    // 2. audio tiap bahasa (komposisi sama, audio saja), lalu ratakan
    for (const l of bahasa) {
      const mentah = path.join(dirPot, `audio.${l}.wav`);
      await p.video({ id: komposisi, props: { ...props, bahasa: l, audioSaja: true }, keluar: mentah, audioSaja: true });
      ratakanTrack(mentah, path.join(dirAudio, `${nomor}.${l}.wav`));
    }

    // 3. master = gambar + audio EN
    const master = path.join(out.hasil, `${nomor}.mp4`);
    if (bahasa.includes(BAHASA_INDUK))
      jalankan(`ffmpeg -y -loglevel error -i "${maju(videoBisu)}" -i "${maju(path.join(dirAudio, `${nomor}.en.wav`))}" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart "${maju(master)}"`, master);
    else fs.copyFileSync(videoBisu, master);
  });

  // 4. subtitle + blok unggah + QA
  jalankan(`npx tsx alat/bahasa.ts ${nomor} srt`);
  siapUnggah(bahasa, total / FPS);
  const qa = keluaran(`npx tsx alat/qa.ts ${nomor}`);
  process.stdout.write(qa.teks);

  const p = bacaProyek(dir);
  p.status.render = qa.kode !== 0 ? "sebagian" : draf || tanpaSuara || suaraEn?.tiruan ? "kasar" : "selesai";
  tulisProyek(dir, p);
  console.log(`\n✓ render ${id} (${((Date.now() - t) / 60000).toFixed(1)} menit) → ${path.relative(AKAR, out.hasil)}\n  Blok SIAP UNGGAH ditulis di video/${id}/5-unggah.md\n`);
})();
