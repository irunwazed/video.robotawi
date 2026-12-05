// Memeriksa video/NNN-.../2-adegan.json terhadap pustaka (robot, latar, properti, SFX, musik) dan mesin.
// Pakai: npm run cek -- 001            (lengkap)
//        npm run cek -- 001 --json     (satu baris JSON berawalan @@CEK@@, untuk alat lain)
import fs from "fs";
import path from "path";
import { adaLatar, cariLatar } from "../pustaka/latar";
import { adaRobot, cariRobot, modeSah } from "../pustaka/robot";
import { adaProperti } from "../pustaka/properti";
import { DAFTAR_EKSPRESI, DAFTAR_SIMBOL } from "../pustaka/mesin/led";
import { hitungJadwal, kunciBaris } from "../pustaka/mesin/jadwal";
import { Dunia } from "../pustaka/mesin/dunia";
import { periksaTabrakan } from "../pustaka/mesin/tabrak";
import {
  DAFTAR_AKSI, DAFTAR_CUACA, DAFTAR_PRESET, DAFTAR_WAKTU, FPS,
  type Aksi, type DataSuara, type DataVideo, type Kamera, type Titik,
} from "../pustaka/mesin/tipe";
import { AKAR, bacaJson, cariVideo, dirOut } from "./_bersama";
import { periksaSlop } from "./_slop";

const { id, dir } = cariVideo(process.argv[2]);
const modeJson = process.argv.includes("--json");
const data = bacaJson<DataVideo>(path.join(dir, "2-adegan.json"));
const suaraEn = bacaJson<DataSuara | null>(dirOut(id).suara("en"), null) ?? undefined;

/** pustaka SFX/musik boleh belum ada (Fase 4); bila belum ada, id hanya diberi saran */
const bacaPustaka = (rel: string) => {
  const f = path.join(AKAR, rel);
  if (!fs.existsSync(f)) return null;
  const j = JSON.parse(fs.readFileSync(f, "utf8"));
  return j as Record<string, Record<string, unknown>>;
};
const sfx = bacaPustaka("pustaka/sfx/daftar.json");
const musik = bacaPustaka("pustaka/musik/daftar.json");
const idEfek = sfx ? Object.keys(sfx.efek ?? {}) : null;
const idSuasana = sfx ? Object.keys(sfx.suasana ?? {}) : null;
const idMusik = musik ? Object.keys(musik.musik ?? musik) .filter((k) => !k.startsWith("_")) : null;

const salah: string[] = [];
const saran: string[] = [];
const TRANSISI = ["potong", "pudar", "kedip", "gelap"];
const ekspresiSah = (e?: string) => !e || (DAFTAR_EKSPRESI as string[]).includes(e);
const simbolSah = (s?: string) => !s || (DAFTAR_SIMBOL as string[]).includes(s);
const pilihan = (xs: readonly string[]) => xs.join(", ");

/** kata Indonesia yang sering bocor ke dialog English */
const KATA_ID = /\b(yang|dan|tidak|sudah|belum|kamu|saya|aku|ini|itu|dengan|untuk|ayo|dong|sih|nih|kok)\b/i;

if (!["lebar", "short"].includes(data.format)) salah.push(`format: "lebar" atau "short", bukan "${data.format}"`);
if (!data.judul?.trim()) salah.push("judul: wajib (judul kerja English)");
if (!Array.isArray(data.adegan) || !data.adegan.length) salah.push("adegan: minimal satu adegan");

const idBaris = new Map<string, string>();

(data.adegan ?? []).forEach((a, ai) => {
  const L = `adegan[${ai}]`;
  const latarAda = adaLatar(a.latar);
  if (!latarAda) salah.push(`${L}.latar: "${a.latar}" tidak ada`);
  const latar = latarAda ? cariLatar(a.latar) : null;
  if (a.waktu && !DAFTAR_WAKTU.includes(a.waktu)) salah.push(`${L}.waktu: pilihan ${pilihan(DAFTAR_WAKTU)}`);
  if (a.cuaca && !DAFTAR_CUACA.includes(a.cuaca)) salah.push(`${L}.cuaca: pilihan ${pilihan(DAFTAR_CUACA)}`);
  if (a.transisi && !TRANSISI.includes(a.transisi)) salah.push(`${L}.transisi: pilihan ${pilihan(TRANSISI)}`);
  if (a.kamera && !DAFTAR_PRESET.includes(a.kamera)) salah.push(`${L}.kamera: pilihan ${pilihan(DAFTAR_PRESET)}`);
  if (typeof a.musik === "string") {
    if (idMusik && !idMusik.includes(a.musik)) salah.push(`${L}.musik: "${a.musik}" tidak ada di pustaka/musik/daftar.json`);
    else if (!idMusik) saran.push(`${L}.musik: "${a.musik}" belum bisa dicek (pustaka/musik/daftar.json belum ada); adegan akan tanpa musik`);
  }
  if (typeof a.suasana === "string" && idSuasana && !idSuasana.includes(a.suasana)) salah.push(`${L}.suasana: "${a.suasana}" tidak ada di pustaka/sfx/daftar.json`);
  if (a.bab !== undefined && (!a.bab.trim() || a.bab.length > 60)) saran.push(`${L}.bab: judul bab English 1–60 huruf`);

  /** titik: nama di latar atau [x, z] di dalam batas */
  const cekTitik = (letak: string, t: Titik | undefined, wajib = true) => {
    if (t === undefined) return wajib && salah.push(`${letak}: wajib (nama titik atau [x, z])`);
    if (Array.isArray(t)) {
      if (t.length !== 2 || t.some((v) => typeof v !== "number")) return salah.push(`${letak}: [x, z] berupa dua angka`);
      if (latar) {
        const [x0, z0, x1, z1] = latar.batas;
        if (t[0] < x0 - 3 || t[0] > x1 + 3 || t[1] < z0 - 3 || t[1] > z1 + 3) saran.push(`${letak}: [${t}] jauh di luar batas latar ${a.latar} [${latar.batas}]`);
      }
      return;
    }
    if (latar && !latar.titik[t]) salah.push(`${letak}: titik "${t}" tidak ada di ${a.latar}. Pilihan: ${pilihan(Object.keys(latar.titik))}`);
  };

  const robotDi = new Set<string>();
  if (!a.robot?.length) salah.push(`${L}.robot: minimal satu robot`);
  (a.robot ?? []).forEach((r, j) => {
    const R = `${L}.robot[${j}]`;
    if (!adaRobot(r.id)) return void salah.push(`${R}.id: robot "${r.id}" tidak ada`);
    if (robotDi.has(r.id)) salah.push(`${R}.id: "${r.id}" ditaruh dua kali`);
    robotDi.add(r.id);
    cekTitik(`${R}.di`, r.di);
    if (r.mode !== undefined && r.id !== "tawi") salah.push(`${R}.mode: hanya untuk tawi`);
    if (r.mode && !modeSah(r.mode)) salah.push(`${R}.mode: "${r.mode}" tidak sah (gabungan roda/kaki/tangan/antena dengan "+", roda dan kaki tidak bersamaan, atau "kubus")`);
    if (!ekspresiSah(r.ekspresi)) salah.push(`${R}.ekspresi: "${r.ekspresi}" tidak ada. Pilihan: ${pilihan(DAFTAR_EKSPRESI)}`);
    if (r.daya !== undefined && (r.daya < 0 || r.daya > 1)) salah.push(`${R}.daya: 0..1`);
    if (r.tinggi !== undefined && cariRobot(r.id).gerak !== "terbang" && r.id !== "kraa") saran.push(`${R}.tinggi: ${r.id} tidak terbang; tinggi diabaikan`);
  });

  const propDi = new Set<string>();
  (a.properti ?? []).forEach((p, j) => {
    const P = `${L}.properti[${j}]`;
    const jenis = p.jenis ?? p.id;
    if (propDi.has(p.id)) salah.push(`${P}.id: "${p.id}" dipakai dua kali`);
    propDi.add(p.id);
    if (!adaProperti(jenis)) salah.push(`${P}: jenis "${jenis}" tidak ada di KATALOG properti`);
    cekTitik(`${P}.di`, p.di);
  });
  (a.robot ?? []).forEach((r, j) => {
    if (r.pegang && !propDi.has(r.pegang)) salah.push(`${L}.robot[${j}].pegang: "${r.pegang}" belum ditaruh di ${L}.properti`);
  });

  /** sasaran: robot, properti, titik, atau "kamera" (bicara ke penonton) */
  const sasaranSah = (s: unknown) =>
    Array.isArray(s) || (typeof s === "string" && (s === "kamera" || robotDi.has(s) || propDi.has(s) || !!latar?.titik[s]));
  const cekKamera = (letak: string, k?: Kamera) => {
    if (!k) return;
    const preset = typeof k === "string" ? k : k.preset;
    if (!DAFTAR_PRESET.includes(preset)) salah.push(`${letak}: preset "${preset}" tidak ada. Pilihan: ${pilihan(DAFTAR_PRESET)}`);
    if (typeof k === "object") {
      for (const s of [k.on, k.ke].flat()) if (s !== undefined && !sasaranSah(s)) salah.push(`${letak}: subjek "${s}" tidak ada di adegan`);
      if (k.luncur !== undefined && (k.luncur < 0 || k.luncur > 6)) saran.push(`${letak}.luncur: biasanya 0.3–3 detik`);
    }
  };

  if (!a.baris?.length) salah.push(`${L}.baris: minimal satu baris`);
  (a.baris ?? []).forEach((b, bi) => {
    const B = `${L}.baris[${bi}]`;
    if (b.id !== undefined) {
      if (!/^[a-z]\d{3,4}$/.test(b.id)) salah.push(`${B}.id: format "b001"`);
      if (idBaris.has(b.id)) salah.push(`${B}.id: "${b.id}" sudah dipakai di ${idBaris.get(b.id)}`);
      idBaris.set(b.id, B);
    }
    if (typeof b.teks !== "string") salah.push(`${B}.teks: wajib ("" untuk aksi tanpa suara)`);
    if (!b.narasi && !robotDi.has(b.tokoh)) salah.push(`${B}.tokoh: "${b.tokoh}" belum ditaruh di ${L}.robot`);
    if (b.narasi && b.tokoh !== "tawi") salah.push(`${B}.narasi: hanya Tawi yang menjadi narator`);
    if (b.narasi && !b.lihat) saran.push(`${B}: narasi tanpa "lihat"; kamera memakai shot adegan`);
    for (const s of [b.lihat].flat()) if (s !== undefined && !sasaranSah(s)) salah.push(`${B}.lihat: "${s}" tidak ada di adegan`);
    if (!ekspresiSah(b.ekspresi)) salah.push(`${B}.ekspresi: "${b.ekspresi}" tidak ada. Pilihan: ${pilihan(DAFTAR_EKSPRESI)}`);
    for (const [r, e] of Object.entries(b.reaksi ?? {})) {
      if (!robotDi.has(r)) salah.push(`${B}.reaksi: "${r}" tidak ada di adegan`);
      if (!ekspresiSah(e)) salah.push(`${B}.reaksi.${r}: "${e}" tidak ada`);
    }
    if (typeof b.simbol === "string") {
      if (!simbolSah(b.simbol)) salah.push(`${B}.simbol: "${b.simbol}" tidak ada. Pilihan: ${pilihan(DAFTAR_SIMBOL)}`);
    } else if (b.simbol) {
      for (const [r, s] of Object.entries(b.simbol)) {
        if (!robotDi.has(r)) salah.push(`${B}.simbol: "${r}" tidak ada di adegan`);
        if (!simbolSah(s)) salah.push(`${B}.simbol.${r}: "${s}" tidak ada`);
      }
    }
    if (b.ke && !sasaranSah(b.ke)) salah.push(`${B}.ke: "${b.ke}" tidak ada di adegan`);
    if (b.nada !== undefined && !/^(\s*\[[^\]]+\]\s*)+$/.test(b.nada)) salah.push(`${B}.nada: audio tag dalam kurung siku, mis. "[whispers]"`);
    cekKamera(`${B}.kamera`, b.kamera);
    if (b.getar !== undefined && (b.getar < 0.2 || b.getar > 3)) saran.push(`${B}.getar: biasanya 0.5..2`);
    if (b.durasi !== undefined && b.teks.trim()) saran.push(`${B}.durasi: diabaikan untuk baris bersuara`);
    if (b.jedaTambahan !== undefined && (b.jedaTambahan < 0 || b.jedaTambahan > 0.8)) salah.push(`${B}.jedaTambahan: 0..0.8`);
    if (typeof b.musik === "string" && idMusik && !idMusik.includes(b.musik)) salah.push(`${B}.musik: "${b.musik}" tidak ada`);
    for (const s of b.sfx ?? []) {
      if (idEfek && !idEfek.includes(s)) salah.push(`${B}.sfx: "${s}" tidak ada di pustaka/sfx/daftar.json`);
      else if (!idEfek) saran.push(`${B}.sfx: "${s}" belum bisa dicek (pustaka/sfx/daftar.json belum ada)`);
    }
    // teks English: tanpa huruf non-Latin, tanpa kata Indonesia yang bocor
    const t = b.teks ?? "";
    if (/[^\x00-\x7F‘’“”…éñ]/.test(t.replace(/\[[^\]]*\]/g, ""))) saran.push(`${B}.teks: ada huruf non-English (master harus English; terjemahan ke 3-bahasa.json)`);
    if (KATA_ID.test(t) && b.tokoh !== "kraa") saran.push(`${B}.teks: terdengar bahasa Indonesia ("${t.match(KATA_ID)![0]}"); master harus English`);
    if (b.tokoh === "kraa" && t.trim() && t.replace(/kraa+!?|[.,!?'\s]/gi, "").split(/\s+/).filter(Boolean).length > 3) saran.push(`${B}: Kraa hanya bersuara gagak + meniru 1–3 kata`);

    const daftar: Aksi[] = b.aksi ? (Array.isArray(b.aksi) ? b.aksi : [b.aksi]) : [];
    daftar.forEach((ak, k) => {
      const A = `${B}.aksi${daftar.length > 1 ? `[${k}]` : ""}`;
      if (!DAFTAR_AKSI.includes(ak.jenis)) return void salah.push(`${A}.jenis: "${ak.jenis}" tidak ada. Pilihan: ${pilihan(DAFTAR_AKSI)}`);
      const oleh = ak.oleh ?? b.tokoh;
      if (!robotDi.has(oleh)) salah.push(`${A}.oleh: "${oleh}" tidak ada di adegan`);
      if (ak.jenis === "ke-titik" && ak.ke === undefined) salah.push(`${A}.ke: wajib untuk ke-titik`);
      if (ak.ke !== undefined && !sasaranSah(ak.ke)) salah.push(`${A}.ke: "${String(ak.ke)}" bukan robot, properti, atau titik di ${a.latar}`);
      if (ak.dari !== undefined) cekTitik(`${A}.dari`, ak.dari);
      (ak.lewat ?? []).forEach((t2, n) => cekTitik(`${A}.lewat[${n}]`, t2));
      if (ak.jenis === "ubah-mode") {
        if (!ak.mode) salah.push(`${A}.mode: wajib untuk ubah-mode`);
        else if (!modeSah(ak.mode)) salah.push(`${A}.mode: "${ak.mode}" tidak sah`);
      }
      if (["ambil", "taruh", "pencet", "padam", "nyala"].includes(ak.jenis) && ak.properti && !propDi.has(ak.properti)) salah.push(`${A}.properti: "${ak.properti}" belum ditaruh di ${L}.properti`);
      if (ak.jenis === "ambil" && !ak.properti) salah.push(`${A}.properti: wajib untuk ambil`);
      if (ak.durasi !== undefined && (ak.durasi <= 0 || ak.durasi > 15)) salah.push(`${A}.durasi: detik 0..15`);
      if (ak.mulai !== undefined && ak.mulai < 0) salah.push(`${A}.mulai: ≥ 0`);
    });
  });
});

// --- jadwal + catatan mesin (jalur menembus halangan, sasaran tidak dikenal, dst.) ---
let total = 0;
let tanpaAudio = 0;
if (!salah.length) {
  try {
    const j = hitungJadwal(data, suaraEn);
    total = j.total / FPS;
    tanpaAudio = j.tanpaAudio;
    const dunia = new Dunia(data, j, suaraEn);
    data.adegan.forEach((_, a) => {
      for (const c of new Set(dunia.konteks(a).r.catatan)) saran.push(`adegan[${a}] mesin: ${c}`);
      // tembusan nyata per frame (robot–robot, robot–benda/dinding, keluar batas): wajib dibereskan
      for (const t of periksaTabrakan(dunia, a)) salah.push(`adegan[${a}] tabrakan ${t}`);
    });
  } catch (e) {
    salah.push(`mesin gagal menghitung jadwal: ${(e as Error).message}`);
  }
}

// --- durasi ---
if (total) {
  if (data.format === "lebar" && (total < 480 || total > 600)) saran.push(`durasi ${total.toFixed(0)} dtk (${tanpaAudio ? "perkiraan" : "dari audio"}); episode lebar ditargetkan 480–600 dtk (8–10 menit)`);
  if (data.format === "short" && total > 60) saran.push(`durasi ${total.toFixed(0)} dtk; Short ditargetkan ≤ 60 dtk (ideal 20–45)`);
}

// --- baris tanpa id: suara & terjemahan memakai kunci posisi yang berubah bila baris disisipkan ---
const tanpaId = data.adegan?.flatMap((a, ai) => a.baris.filter((b) => !b.id).map((b, bi) => kunciBaris(b, ai, bi))) ?? [];
if (tanpaId.length) saran.push(`${tanpaId.length} baris belum punya id; jalankan \`npm run rapikan -- ${id.slice(0, 3)}\` sebelum /suara`);

// --- anti-slop dialog English ---
if (!salah.length) saran.push(...periksaSlop(data));

const jumlahBaris = data.adegan?.reduce((n, a) => n + (a.baris?.length ?? 0), 0) ?? 0;
const bersuara = data.adegan?.reduce((n, a) => n + (a.baris ?? []).filter((b) => b.teks?.trim()).length, 0) ?? 0;

if (modeJson) {
  console.log(`@@CEK@@${JSON.stringify({ id, lolos: !salah.length, salah, saran, total, baris: jumlahBaris, bersuara, tanpaAudio })}`);
  process.exit(salah.length ? 1 : 0);
}
if (salah.length) {
  console.error(`\n✗ ${id}: ${salah.length} kesalahan\n`);
  salah.forEach((s) => console.error(`  - ${s}`));
  saran.forEach((s) => console.error(`  ~ saran: ${s}`));
  console.error("");
  process.exit(1);
}
const mmss = (d: number) => `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, "0")}`;
console.log(`\n✓ ${id} lolos cek`);
console.log(`  ${data.format}, ${data.adegan.length} adegan, ${jumlahBaris} baris (${bersuara} bersuara), durasi ${mmss(total)} (${tanpaAudio ? `${tanpaAudio} baris masih perkiraan` : "dari audio EN"})`);
saran.forEach((s) => console.log(`  ~ saran: ${s}`));
console.log("");
