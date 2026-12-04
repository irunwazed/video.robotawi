// Pratinjau kasar (langkah 2), murah dan cepat, dari komposisi kecil pNNN (640×360 / 360×640, efek mati):
//  - out/NNN/hasil/pratinjau.png         satu frame per baris (60% ucapan), berlabel id · tokoh · teks
//  - out/NNN/hasil/periksa.png           tiap potongan kamera & pindah adegan: sebelum · sesudah · +0.5 dtk, plus awal & akhir
//  - out/NNN/hasil/pratinjau-kecil.mp4   video kecil (bersuara bila suara EN sudah ada; tanpa suara timing = perkiraan)
// Status pratinjau menjadi "kasar"; "selesai" baru diberikan /review.
// Pakai: npm run pratinjau -- 001 [--tanpa-video] [--tanpa-lembar]
import fs from "fs";
import path from "path";
import { idPratinjau } from "../pustaka/mesin/entri";
import { hitungJadwal, kunciBaris, teksUcapan } from "../pustaka/mesin/jadwal";
import { Dunia } from "../pustaka/mesin/dunia";
import { Kamera } from "../pustaka/mesin/kamera";
import { FPS, type DataSuara, type DataVideo } from "../pustaka/mesin/tipe";
import { AKAR, bacaJson, cariVideo, gagal, jalankan, maju, ubahStatus } from "./_bersama";
import { denganPerender } from "./_remotion";
import { siapkanMedia } from "./_media";
import { perbaruiDaftar } from "./daftar";

const { id, dir } = cariVideo(process.argv[2]);
const tanpaVideo = process.argv.includes("--tanpa-video");
const tanpaLembar = process.argv.includes("--tanpa-lembar");

perbaruiDaftar(true);
const out = siapkanMedia(id);
const data = bacaJson<DataVideo>(path.join(dir, "2-adegan.json"));
const suara = bacaJson<DataSuara | null>(out.suara("en"), null) ?? undefined;
const j = hitungJadwal(data, suara);
const dunia = new Dunia(data, j, suara);
const kamera = new Kamera(dunia, data.format);
const akhir = j.total - 1;
const jepit = (f: number) => Math.max(0, Math.min(akhir, Math.round(f)));
const mmss = (f: number) => `${Math.floor(f / FPS / 60)}:${String(Math.floor((f / FPS) % 60)).padStart(2, "0")}`;

type Sel = { f: number; label: string };

// --- lembar per baris ---
const lembarBaris: Sel[] = [];
j.adegan.forEach((ja, a) => {
  if (ja.buka >= 12) lembarBaris.push({ f: ja.mulai + Math.floor(ja.buka / 2), label: `adegan ${a + 1} · ${data.adegan[a].latar} · ${data.adegan[a].waktu ?? "bawaan"} (buka)` });
  ja.segmen.forEach((s) => {
    const b = data.adegan[a].baris[s.baris];
    const f = s.lamaBicara ? s.mulai + s.lamaBicara * 0.6 : s.mulai + s.panjang * 0.5;
    const teks = teksUcapan(b.teks);
    const isi = teks ? `"${teks.length > 58 ? `${teks.slice(0, 56)}…` : teks}"` : `(aksi ${[b.aksi ?? []].flat().map((x) => x.jenis).join(", ") || "diam"})`;
    lembarBaris.push({ f: jepit(f), label: `${mmss(s.mulai)} ${kunciBaris(b, a, s.baris)} ${b.narasi ? "narasi" : b.tokoh}: ${isi}` });
  });
});

// --- lembar periksa: potongan kamera dan pindah adegan ---
const periksa: Sel[] = [{ f: 2, label: "awal (hook)" }, { f: Math.min(akhir, 45), label: "1.5 dtk" }];
j.adegan.forEach((ja, a) => {
  const shot = kamera.shot(a);
  shot.forEach((s, i) => {
    const pindah = i === 0 && a > 0;
    if (i === 0 && !pindah) return;
    const sebelum = i === 0 ? kamera.shot(a - 1).at(-1)?.preset ?? "?" : shot[i - 1].preset;
    const nama = `${pindah ? `pindah ke adegan ${a + 1}` : `adegan ${a + 1} shot ${i + 1}`} ${sebelum}→${s.preset}${s.luncur ? " (luncur)" : ""}`;
    periksa.push({ f: jepit(s.f0 - 3), label: `${mmss(s.f0)} sebelum: ${nama}` });
    periksa.push({ f: jepit(s.f0 + 1), label: `sesudah · ${s.on.join("+")} · ${s.alasan}` });
    periksa.push({ f: jepit(s.f0 + 15), label: "+0.5 dtk" });
  });
});
periksa.push({ f: jepit(akhir - 30), label: "akhir −1 dtk" });

const props = { idVideo: id, data, kualitas: "draf" as const };
const dirSel = path.join(out.hasil, "_sel");
const mp4 = path.join(out.hasil, "pratinjau-kecil.mp4");
const font = "C\\:/Windows/Fonts/arial.ttf";

/** beri label (pita gelap di bawah) lalu rangkai jadi satu lembar */
const lembar = (sel: Sel[], file: Map<number, string>, keluar: string, kolom: number) => {
  const dirL = path.join(dirSel, path.basename(keluar, ".png"));
  fs.rmSync(dirL, { recursive: true, force: true });
  fs.mkdirSync(dirL, { recursive: true });
  sel.forEach((s, i) => {
    const asal = file.get(s.f);
    if (!asal) gagal(`frame ${s.f} tidak ter-render`);
    const nama = String(i).padStart(3, "0");
    const txt = path.join(dirL, `${nama}.txt`);
    fs.writeFileSync(txt, s.label.replace(/%/g, "%%"), "utf8");
    const rel = maju(path.relative(AKAR, txt));
    jalankan(
      `ffmpeg -y -loglevel error -i "${maju(asal!)}" -vf "drawbox=y=ih-26:w=iw:h=26:color=black@0.7:t=fill,drawtext=fontfile='${font}':textfile='${rel}':fontsize=14:fontcolor=white:x=6:y=h-20" "${maju(path.join(dirL, `k-${nama}.jpeg`))}"`,
    );
  });
  jalankan(
    `ffmpeg -y -loglevel error -start_number 0 -i "${maju(dirL)}/k-%03d.jpeg" -vf "tile=${kolom}x${Math.ceil(sel.length / kolom)}:padding=6:margin=6:color=white" -frames:v 1 "${maju(keluar)}"`,
    keluar,
  );
};

(async () => {
  const t = Date.now();
  console.log(`\n${id}: ${data.adegan.length} adegan, ${mmss(j.total)} (${j.tanpaAudio ? `timing perkiraan, ${j.tanpaAudio} baris tanpa suara` : "dari suara EN"})`);
  await denganPerender({ publicDir: out.media }, async (p) => {
    if (!tanpaLembar) {
      const frames = [...new Set([...lembarBaris, ...periksa].map((s) => s.f))].sort((x, y) => x - y);
      const hasil = await p.bingkai({ id: idPratinjau(id), props, dir: dirSel, frames, label: "bingkai lembar" });
      const peta = new Map(hasil.map((f) => [Number(path.basename(f).match(/\d+/)![0]), f]));
      const kolom = data.format === "short" ? 6 : 4;
      lembar(lembarBaris, peta, path.join(out.hasil, "pratinjau.png"), kolom);
      lembar(periksa, peta, path.join(out.hasil, "periksa.png"), data.format === "short" ? 6 : 3);
    }
    if (!tanpaVideo) await p.video({ id: idPratinjau(id), props, keluar: mp4, bisu: !suara, crf: 26 });
  });
  ubahStatus(dir, "pratinjau", "kasar");
  const rel = (f: string) => path.relative(AKAR, f);
  console.log(`\n✓ pratinjau ${id} (${((Date.now() - t) / 1000).toFixed(0)} dtk)`);
  if (!tanpaLembar) console.log(`  ${rel(path.join(out.hasil, "pratinjau.png"))}  (${lembarBaris.length} sel)\n  ${rel(path.join(out.hasil, "periksa.png"))}  (${periksa.length} sel)`);
  if (!tanpaVideo) console.log(`  ${rel(mp4)}${suara ? "" : "  (tanpa suara)"}`);
  console.log("");
})();
