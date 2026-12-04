// Logika suara bersama untuk suara.ts (EN) dan bahasa.ts (dubbing): daftar baris + sidik, cek biaya,
// pembuatan (TTS mentah di cache global → olah efek robot → media/suara/<bahasa>/), dan cek muat-slot.
//   cache/suara/<sidik>.mp3          TTS mentah yang SUDAH DIBAYAR (global, dipakai ulang Short turunan; jangan dihapus)
//   cache/suara-tiruan/<sidik>.mp3   suara tiruan untuk uji (gratis, boleh dihapus)
//   out/NNN/media/suara/<bahasa>.json + <bahasa>/<id>.mp3   hasil olahan untuk video
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { DAFTAR_EKSPRESI } from "../pustaka/mesin/led";
import { hitungJadwal, kunciBaris, perkiraanBicara, teksUcapan } from "../pustaka/mesin/jadwal";
import { BAHASA_INDUK, FPS, type BarisDialog, type DataSuara, type DataVideo } from "../pustaka/mesin/tipe";
import { AKAR, DIR_CACHE, bacaJson, dirOut, gagal, tulisJson } from "./_bersama";
import { VERSI_OLAH, amplopDanDurasi, bacaKey, olahSuara, tts, ttsTiruan } from "./_elevenlabs";

export type SuaraRobot = {
  voice_id: string;
  arah: string;
  nada?: string;
  efek?: string;
  pengaturan?: Record<string, unknown>;
  perBahasa?: Record<string, { voice_id?: string; efek?: string }>;
};
export type KonfigSuara = {
  model: string;
  modelDenganTag?: string[];
  pengaturan: Record<string, unknown>;
  kodeBahasa: Record<string, string>;
  nadaEkspresi?: Record<string, string>;
  robot: Record<string, SuaraRobot>;
};
/** 3-bahasa.json */
export type EntriTerjemah = { sumber?: string; kecepatan?: Record<string, number>; [bahasa: string]: unknown };
export type DataBahasa = {
  bahasa: string[];
  baris: Record<string, EntriTerjemah>;
  unggah: Record<string, { judul?: string; deskripsi?: string; tag?: string[]; bab?: string[] }>;
};

export const bacaKonfigSuara = () => bacaJson<KonfigSuara>(path.join(AKAR, "pustaka", "robot", "suara.json"));
export const bacaBahasa = (dir: string) => bacaJson<DataBahasa>(path.join(dir, "3-bahasa.json"), { bahasa: [], baris: {}, unggah: {} });
export const sidikTeks = (t: string) => crypto.createHash("sha1").update(teksUcapan(t)).digest("hex").slice(0, 10);
const sha = (x: unknown) => crypto.createHash("sha1").update(JSON.stringify(x)).digest("hex").slice(0, 12);

/** margin aman di ujung slot (detik) */
export const MARGIN_SLOT = 0.12;
export const TEMPO_MAKS = 1.08;

export type EntriBaris = {
  k: string;
  a: number;
  i: number;
  b: BarisDialog;
  /** teks ucapan bahasa ini (tanpa tag) */
  teks: string;
  /** teks yang dikirim (tag nada + teks) */
  kirim: string;
  voice: string;
  pengaturan: Record<string, unknown>;
  efek?: string;
  sidik: string;
  /** dubbing: "ok" | "belum" (belum diterjemahkan) | "basi" (EN berubah sesudah diterjemahkan) */
  terjemah: "ok" | "belum" | "basi";
};

export const daftarBaris = (data: DataVideo, bahasa: string, konfig: KonfigSuara, terj?: DataBahasa): EntriBaris[] => {
  const pakaiTag = (konfig.modelDenganTag ?? []).includes(konfig.model);
  const hasil: EntriBaris[] = [];
  data.adegan.forEach((adg, a) => {
    const kini: Record<string, string> = {};
    adg.robot.forEach((p) => (kini[p.id] = p.ekspresi ?? "netral"));
    adg.baris.forEach((b, i) => {
      if (b.ekspresi) kini[b.tokoh] = b.ekspresi;
      const ekspresi = kini[b.tokoh] ?? "netral";
      for (const [r, e] of Object.entries(b.reaksi ?? {})) kini[r] = e;
      if (!teksUcapan(b.teks)) return;
      const k = kunciBaris(b, a, i);
      const rob = konfig.robot[b.tokoh] ?? ({ voice_id: "", arah: "" } as SuaraRobot);
      let teks = teksUcapan(b.teks);
      let terjemah: EntriBaris["terjemah"] = "ok";
      const et = terj?.baris[k];
      if (bahasa !== BAHASA_INDUK) {
        const t = et?.[bahasa];
        if (typeof t !== "string" || !t.trim()) terjemah = "belum";
        else {
          teks = teksUcapan(t);
          if (et?.sumber !== sidikTeks(b.teks)) terjemah = "basi";
        }
      }
      const nada = b.nada ?? (DAFTAR_EKSPRESI.includes(ekspresi as never) ? konfig.nadaEkspresi?.[ekspresi] : undefined) ?? rob.nada ?? "";
      const kirim = pakaiTag && nada ? `${nada} ${teks}` : teks;
      const kecepatan = et?.kecepatan?.[bahasa];
      const pengaturan = { ...konfig.pengaturan, ...(rob.pengaturan ?? {}), ...(kecepatan ? { speed: kecepatan } : {}) };
      const voice = rob.perBahasa?.[bahasa]?.voice_id || rob.voice_id;
      const efek = rob.perBahasa?.[bahasa]?.efek ?? rob.efek;
      const sidik = sha([kirim, voice, konfig.model, pengaturan, konfig.kodeBahasa[bahasa] ?? bahasa]);
      hasil.push({ k, a, i, b, teks, kirim, voice, pengaturan, efek, sidik, terjemah });
    });
  });
  return hasil;
};

const dirMentah = (tiruan: boolean) => path.join(DIR_CACHE, tiruan ? "suara-tiruan" : "suara");
const fileMentah = (sidik: string, tiruan: boolean) => path.join(dirMentah(tiruan), `${sidik}.mp3`);

/** slot tiap baris (detik) dari jadwal yang dikunci ke suara EN */
export const slotBaris = (data: DataVideo, suaraEn?: DataSuara) => {
  const j = hitungJadwal(data, suaraEn);
  return new Map(j.segmen.map((s) => [s.kunci, { slot: s.panjang / FPS - MARGIN_SLOT, dariAudio: s.dariAudio }]));
};

export type HasilCek = { semua: EntriBaris[]; ada: EntriBaris[]; cache: EntriBaris[]; baru: EntriBaris[]; huruf: number; tanpaVoice: string[] };

/** gratis: tidak memanggil API, tidak menulis file */
export const cekSuara = (id: string, data: DataVideo, bahasa: string, terj?: DataBahasa, pilih?: (e: EntriBaris) => boolean): HasilCek => {
  const konfig = bacaKonfigSuara();
  const out = dirOut(id);
  const lama = bacaJson<DataSuara | null>(out.suara(bahasa), null);
  const semua = daftarBaris(data, bahasa, konfig, terj).filter((e) => e.terjemah !== "belum" && (!pilih || pilih(e)));
  const ada = semua.filter((e) => lama?.baris[e.k]?.sidik === e.sidik && !lama?.tiruan && fs.existsSync(path.join(out.media, lama.baris[e.k].file)));
  const sisa = semua.filter((e) => !ada.includes(e));
  const cache = sisa.filter((e) => fs.existsSync(fileMentah(e.sidik, false)));
  const baru = sisa.filter((e) => !cache.includes(e));
  const tanpaVoice = [...new Set(semua.filter((e) => !e.voice).map((e) => e.b.tokoh))];
  return { semua, ada, cache, baru, huruf: baru.reduce((n, e) => n + e.kirim.length, 0), tanpaVoice };
};

export const cetakCek = (id: string, bahasa: string, c: HasilCek) => {
  console.log(`\n${id} [${bahasa}]: ${c.semua.length} baris bersuara`);
  console.log(`  sudah ada (gratis)          : ${c.ada.length} baris`);
  console.log(`  dari cache global (gratis)  : ${c.cache.length} baris`);
  console.log(`  AKAN DIBAYAR                : ${c.baru.length} baris, ${c.huruf} karakter (termasuk tag nada)`);
  c.baru.slice(0, 12).forEach((e) => console.log(`    - ${e.k} ${e.b.tokoh}: "${e.kirim.slice(0, 70)}"`));
  if (c.baru.length > 12) console.log(`    … dan ${c.baru.length - 12} baris lain`);
  if (c.tanpaVoice.length) console.log(`  ! voice_id belum diisi di pustaka/robot/suara.json: ${c.tanpaVoice.join(", ")}`);
};

const NADA_TIRUAN: Record<string, number> = { tawi: 330, sema: 262, pip: 523, sprout: 220, grit: 147, bow: 294, warden: 196, kraa: 659 };

/**
 * Buat/olah suara satu bahasa. Kredit hanya dipakai bila `bayar` true (sesudah pemilik menyetujui hasil cek).
 * `tiruan`: tanpa API, nada sintetis sepanjang perkiraan (uji pipeline). Mengembalikan baris dubbing yang tidak muat slot.
 */
export const buatSuara = async (o: { id: string; dirVideo: string; data: DataVideo; bahasa: string; terj?: DataBahasa; bayar: boolean; tiruan: boolean; pilih?: (e: EntriBaris) => boolean }) => {
  const { id, data, bahasa, tiruan } = o;
  const konfig = bacaKonfigSuara();
  const out = dirOut(id);
  const c = cekSuara(id, data, bahasa, o.terj, o.pilih);
  if (!tiruan) {
    if (c.tanpaVoice.length) gagal(`voice_id belum diisi untuk: ${c.tanpaVoice.join(", ")} (pustaka/robot/suara.json)`);
    if (c.baru.length && !o.bayar) {
      cetakCek(id, bahasa, c);
      gagal(`${c.baru.length} baris (${c.huruf} karakter) perlu dibayar. Minta persetujuan dulu, lalu ulangi dengan --bayar.`);
    }
  }
  const suaraEn = bahasa === BAHASA_INDUK ? undefined : bacaJson<DataSuara | null>(out.suara(BAHASA_INDUK), null) ?? undefined;
  if (bahasa !== BAHASA_INDUK && !suaraEn) gagal("Suara EN belum ada: dubbing dikunci ke timeline EN, jadi buat suara EN dulu.");
  const slot = bahasa === BAHASA_INDUK ? null : slotBaris(data, suaraEn);

  const filePeta = out.suara(bahasa);
  const lama = bacaJson<DataSuara | null>(filePeta, null);
  const suara: DataSuara = lama && !!lama.tiruan === tiruan ? lama : { bahasa, baris: {}, ...(tiruan ? { tiruan: true } : {}) };
  const key = !tiruan && c.baru.length ? bacaKey() : "";
  const tidakMuat: { k: string; durasi: number; slot: number }[] = [];
  let dibayar = 0, diolah = 0, tetap = 0;

  for (const e of c.semua) {
    const mentah = fileMentah(e.sidik, tiruan);
    if (!fs.existsSync(mentah)) {
      fs.mkdirSync(path.dirname(mentah), { recursive: true });
      if (tiruan) {
        const rasio = e.teks.length / Math.max(1, teksUcapan(e.b.teks).length);
        ttsTiruan(mentah, Math.max(0.6, (perkiraanBicara(e.b) - 0.25) * (bahasa === BAHASA_INDUK ? 1 : rasio)), NADA_TIRUAN[e.b.tokoh] ?? 300);
      } else {
        process.stdout.write(`  ${e.k} ${e.b.tokoh} [${bahasa}]: "${e.kirim.slice(0, 60)}" ... `);
        fs.writeFileSync(mentah, await tts({ key, voice: e.voice, teks: e.kirim, model: konfig.model, pengaturan: e.pengaturan, bahasa: konfig.kodeBahasa[bahasa] ?? bahasa }));
        console.log("ok");
        dibayar++;
      }
    }
    const nama = `suara/${bahasa}/${e.k}.mp3`;
    const keluar = path.join(out.media, nama);
    let tempo = suara.baris[e.k]?.sidik === e.sidik ? (suara.baris[e.k].tempo ?? 1) : 1;
    const kunciOlah = (t: number) => sha([e.sidik, e.efek ?? "", VERSI_OLAH, t, tiruan]);
    const sudah = suara.baris[e.k]?.olah === kunciOlah(tempo) && fs.existsSync(keluar);
    if (!sudah) {
      olahSuara(mentah, keluar, { efek: e.efek, tempo });
      diolah++;
    } else tetap++;
    let { durasi, amplop } = sudah ? { durasi: suara.baris[e.k].durasi, amplop: suara.baris[e.k].amplop } : amplopDanDurasi(keluar);
    // dubbing harus muat di slot EN: atempo gratis sampai TEMPO_MAKS
    const s = slot?.get(e.k)?.slot;
    if (s && durasi > s && tempo < TEMPO_MAKS) {
      tempo = Math.min(TEMPO_MAKS, Math.ceil((tempo * durasi / s) * 1000) / 1000);
      olahSuara(mentah, keluar, { efek: e.efek, tempo });
      ({ durasi, amplop } = amplopDanDurasi(keluar));
    }
    if (s && durasi > s) tidakMuat.push({ k: e.k, durasi, slot: s });
    suara.baris[e.k] = {
      file: nama, durasi: Math.round(durasi * 100) / 100, amplop, sidik: e.sidik, olah: kunciOlah(tempo),
      ...(tempo !== 1 ? { tempo } : {}),
      ...(e.pengaturan.speed ? { kecepatan: e.pengaturan.speed as number } : {}),
      ...(bahasa !== BAHASA_INDUK ? { sidikEn: sidikTeks(e.b.teks) } : {}),
    };
    tulisJson(filePeta, suara);
  }
  // baris yang sudah tidak ada di naskah dibuang dari peta (file mentah di cache tetap disimpan)
  if (!o.pilih) {
    const kunci = new Set(c.semua.map((e) => e.k));
    for (const k of Object.keys(suara.baris)) if (!kunci.has(k)) delete suara.baris[k];
    tulisJson(filePeta, suara);
  }
  return { dibayar, diolah, tetap, total: c.semua.length, tidakMuat, file: filePeta };
};
