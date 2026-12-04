// Thumbnail 3D tanpa teks (langkah 6, opsional): tiap varian di video/NNN/4-thumbnail.json dirender sebagai still final,
// lalu dikecilkan ke JPG 1280×720 (< 2 MB, syarat YouTube) untuk Test & Compare. Varian dengan `teks` per bahasa
// mendapat versi berteks (thumbnail-<varian>.<bahasa>.jpg); bawaannya tanpa teks.
// Bila 4-thumbnail.json belum ada, dibuat 3 varian awal dari adegan (lalu diperbaiki /thumbnail).
// Pakai: npm run thumbnail -- 001 [--varian a,b]
import fs from "fs";
import path from "path";
import { adaRobot } from "../pustaka/robot";
import type { DataThumbnail, DataVideo, VarianThumbnail } from "../pustaka/mesin/tipe";
import { AKAR, bacaJson, cariVideo, gagal, jalankan, maju, tulisJson, ubahStatus } from "./_bersama";
import { denganPerender } from "./_remotion";
import { siapkanMedia } from "./_media";

const args = process.argv.slice(2);
const { id, dir } = cariVideo(args[0]);
const pilihVarian = args.includes("--varian") ? args[args.indexOf("--varian") + 1].split(",") : undefined;
const data = bacaJson<DataVideo>(path.join(dir, "2-adegan.json"));
const fileThumb = path.join(dir, "4-thumbnail.json");

const awal = (): DataThumbnail => {
  // adegan dengan robot terbanyak (estab), Tawi close-up, dan dua robot berhadapan
  const urut = [...data.adegan].sort((a, b) => b.robot.length - a.robot.length);
  const a0 = urut[0], a1 = data.adegan.find((a) => a.robot.some((r) => r.id === "tawi")) ?? a0, a2 = urut.find((a) => a.robot.length >= 2) ?? a0;
  const dasar = (a: typeof a0) => ({ latar: a.latar, waktu: a.waktu, cuaca: a.cuaca, robot: a.robot.map((r) => ({ ...r, tersembunyi: false, daya: 1 })), properti: a.properti });
  return {
    pilihan: "a",
    varian: [
      { id: "a", ...dasar(a0), kamera: { preset: "wide", on: a0.robot.map((r) => r.id) } },
      { id: "b", ...dasar(a1), kamera: { preset: "close", on: "tawi" }, simbol: { tawi: "?" } },
      { id: "c", ...dasar(a2), kamera: { preset: "full", on: (a2.robot.find((r) => r.id !== "tawi") ?? a2.robot[0]).id } },
    ],
  };
};

if (!fs.existsSync(fileThumb)) {
  tulisJson(fileThumb, awal());
  console.log(`\n  4-thumbnail.json dibuat (3 varian awal dari adegan)`);
}
const thumb = bacaJson<DataThumbnail>(fileThumb);
const varian = thumb.varian.filter((v) => !pilihVarian || pilihVarian.includes(v.id));
if (!varian.length) gagal("Tidak ada varian.");

/** varian thumbnail → video satu baris diam (pose dari posisi awal) */
const keData = (v: VarianThumbnail): DataVideo => {
  const tokoh = v.robot.find((r) => adaRobot(r.id))?.id ?? "tawi";
  return {
    judul: data.judul,
    format: data.format,
    sfxOtomatis: false,
    adegan: [{
      latar: v.latar, waktu: v.waktu, cuaca: v.cuaca, buka: 0, transisi: "potong", musik: null, suasana: null,
      // thumbnail: wajah ke penonton kecuali ditulis lain
      robot: v.robot.map((r) => ({ ...r, hadap: r.hadap ?? "kamera" })), properti: v.properti,
      baris: [{ tokoh, teks: "", durasi: 2, kamera: v.kamera, simbol: v.simbol }],
    }],
  };
};

const FRAME = 24;
(async () => {
  const out = siapkanMedia(id);
  const dirT = path.join(out.hasil, "thumbnail");
  fs.mkdirSync(dirT, { recursive: true });
  const komposisi = data.format === "short" ? "Gambar9x16" : "Gambar16x9";
  const jadi: string[] = [];
  await denganPerender({ publicDir: out.media }, async (p) => {
    for (const v of varian) {
      const png = path.join(dirT, `${v.id}.png`);
      await p.still({ id: komposisi, props: { idVideo: id, data: keData(v), kualitas: "final", bisu: true }, frame: FRAME, keluar: png });
      const jpg = path.join(dirT, `thumbnail-${v.id}.jpg`);
      const skala = data.format === "short" ? "720:1280" : "1280:720";
      jalankan(`ffmpeg -y -loglevel error -i "${maju(png)}" -vf "scale=${skala}:flags=lanczos" -q:v 3 "${maju(jpg)}"`, jpg);
      jadi.push(jpg);
      // varian berteks per bahasa (opsional): teks besar dengan garis tepi tebal di sisi kiri/kanan
      for (const [l, teks] of Object.entries(v.teks ?? {})) {
        const txt = path.join(dirT, `${v.id}.${l}.txt`);
        fs.writeFileSync(txt, teks.toUpperCase(), "utf8");
        const x = v.sisiTeks === "kanan" ? "w-tw-60" : "60";
        const fileL = path.join(dirT, `thumbnail-${v.id}.${l}.jpg`);
        jalankan(`ffmpeg -y -loglevel error -i "${maju(jpg)}" -vf "drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':textfile='${maju(path.relative(AKAR, txt))}':fontsize=110:fontcolor=white:borderw=10:bordercolor=black:x=${x}:y=h-th-70" -q:v 3 "${maju(fileL)}"`, fileL);
        jadi.push(fileL);
      }
    }
  });
  // lembar perbandingan
  if (jadi.length > 1) {
    const lembar = path.join(dirT, "_banding.jpg");
    const masuk = jadi.filter((f) => !/\.[a-z-]+\.jpg$/i.test(path.basename(f).replace(/^thumbnail-[^.]+/, ""))).map((f) => `-i "${maju(f)}"`).join(" ");
    const n = (masuk.match(/-i /g) ?? []).length;
    if (n > 1) jalankan(`ffmpeg -y -loglevel error ${masuk} -filter_complex "${data.format === "short" ? "hstack" : "vstack"}=inputs=${n}" -q:v 4 "${maju(lembar)}"`, lembar);
  }
  const pilih = thumb.pilihan ?? varian[0].id;
  const fPilih = path.join(dirT, `thumbnail-${pilih}.jpg`);
  if (fs.existsSync(fPilih)) fs.copyFileSync(fPilih, path.join(out.hasil, "thumbnail.jpg"));
  ubahStatus(dir, "thumbnail", "kasar");
  console.log(`\n✓ thumbnail ${id}: ${jadi.length} file di ${path.relative(AKAR, dirT)} · pilihan "${pilih}" → hasil/thumbnail.jpg`);
  for (const f of jadi) console.log(`  ${path.basename(f)}  ${(fs.statSync(f).size / 1024).toFixed(0)} KB`);
  console.log("");
})();
