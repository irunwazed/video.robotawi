// Jadwal frame semua baris (murni), DIKUNCI ke versi English: durasi suara EN menentukan panjang tiap baris.
// Dubbing bahasa lain diputar di slot yang sama dan harus muat di (ucapan EN + jeda); jeda bawaan sudah memberi
// ruang `ruangDub` (12%) dan `jedaTambahan` diisi /bahasa bila masih kurang. Gambar dirender sekali untuk semua bahasa.
// Baris tanpa suara (aksi saja) selesai saat aksinya selesai, jadi rencana aksi dibuat bersamaan di sini.
import { FPS, type BarisDialog, type DataSuara, type DataVideo } from "./tipe";
import { Perencana, fr, type RencanaAdegan } from "./aksi";
import { adaRobot, cariRobot } from "../robot";

export const JEDA_MIN = 0.35;
export const RUANG_DUB = 0.12;
export const JEDA_TAMBAHAN_MAKS = 0.8;
/** detik diam sesudah baris terakhir video */
export const EKOR_VIDEO = 1.2;

/** kunci suara & terjemahan sebuah baris: id tetap ("r001") bila sudah dirapikan */
export const kunciBaris = (b: BarisDialog, a: number, i: number) => b.id ?? `a${a}b${i}`;

/** teks yang diucapkan (tanpa tag [whispers] dsb.) */
export const teksUcapan = (t: string) => t.replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();

/** perkiraan lama ucapan English (detik) sebelum ada audio; 0 untuk baris tanpa teks */
export const perkiraanBicara = (b: BarisDialog) => {
  const teks = teksUcapan(b.teks);
  if (!teks) return 0;
  const laju = adaRobot(b.tokoh) ? cariRobot(b.tokoh).laju : 1;
  return Math.max(1.0, (teks.length * 0.066) / laju + 0.25);
};

/** jeda bawaan sesudah ucapan (detik) */
export const jedaBawaan = (detikBicara: number, ruangDub = RUANG_DUB) => Math.max(JEDA_MIN, ruangDub * detikBicara);

export type Segmen = {
  adegan: number;
  baris: number;
  kunci: string;
  /** frame baris mulai (ucapan & aksi mulai di sini) */
  mulai: number;
  /** lama ucapan (frame); 0 = baris tanpa suara */
  lamaBicara: number;
  /** frame sampai baris berikutnya (ucapan/aksi + jeda) */
  panjang: number;
  /** frame aksi terakhir baris ini selesai (boleh melewati baris) */
  akhirAksi: number;
  /** lama ucapan dari audio sungguhan (bukan perkiraan) */
  dariAudio: boolean;
};

export type JadwalAdegan = {
  /** frame adegan mulai */
  mulai: number;
  /** frame shot pembuka sebelum baris pertama */
  buka: number;
  panjang: number;
  rencana: RencanaAdegan;
  segmen: Segmen[];
};

export type Jadwal = {
  adegan: JadwalAdegan[];
  segmen: Segmen[];
  total: number;
  /** jumlah baris bersuara yang belum punya audio (durasinya perkiraan) */
  tanpaAudio: number;
};

/** detik shot pembuka bawaan */
export const bukaBawaan = (data: DataVideo, a: number) => {
  const adg = data.adegan[a];
  if (adg.buka !== undefined) return adg.buka;
  if (a === 0) return data.format === "short" ? 0.6 : 2.0;
  return data.adegan[a - 1].latar !== adg.latar ? 1.5 : 0.5;
};

export const hitungJadwal = (data: DataVideo, suara?: DataSuara): Jadwal => {
  const ruang = data.ruangDub ?? RUANG_DUB;
  const semua: Segmen[] = [];
  const hasil: JadwalAdegan[] = [];
  let tanpaAudio = 0;
  let f = 0;
  data.adegan.forEach((adg, a) => {
    const mulaiAdegan = f;
    const buka = fr(bukaBawaan(data, a));
    const rencana = new Perencana(adg, mulaiAdegan);
    f += buka;
    const segmen: Segmen[] = [];
    adg.baris.forEach((b, i) => {
      const kunci = kunciBaris(b, a, i);
      const s = suara?.baris?.[kunci];
      const adaTeks = !!teksUcapan(b.teks);
      const detik = adaTeks ? (s ? s.durasi : perkiraanBicara(b)) : 0;
      if (adaTeks && !s) tanpaAudio++;
      const lamaBicara = adaTeks ? Math.max(1, Math.round(detik * FPS)) : 0;
      const akhirAksi = rencana.baris(b, f);
      // baris menunggu aksinya selesai (kecuali tunggu: false), lalu jeda pendek
      const tungguAksi = b.tunggu === false ? 0 : akhirAksi - f + fr(0.25);
      let panjang: number;
      if (adaTeks) {
        const jeda = (b.jeda ?? jedaBawaan(detik, ruang)) + Math.min(JEDA_TAMBAHAN_MAKS, b.jedaTambahan ?? 0);
        panjang = Math.max(lamaBicara + fr(jeda), tungguAksi);
      } else {
        const jeda = (b.jeda ?? 0.15) + Math.min(JEDA_TAMBAHAN_MAKS, b.jedaTambahan ?? 0);
        const isi = b.durasi !== undefined ? fr(b.durasi) : Math.max(fr(1.2), akhirAksi - f);
        panjang = Math.max(isi + fr(jeda), b.durasi !== undefined ? 0 : tungguAksi);
      }
      panjang = Math.max(1, panjang);
      const seg: Segmen = { adegan: a, baris: i, kunci, mulai: f, lamaBicara, panjang, akhirAksi, dariAudio: !!s };
      segmen.push(seg);
      semua.push(seg);
      f += panjang;
    });
    if (a === data.adegan.length - 1) f += fr(EKOR_VIDEO);
    // aksi yang melewati akhir adegan dipotong oleh pergantian adegan; beri tahu cek
    const lewat = segmen.filter((s) => s.akhirAksi > f);
    if (lewat.length) rencana.r.catatan.push(`aksi baris ${lewat.map((s) => s.kunci).join(", ")} belum selesai saat adegan berakhir (beri jeda/durasi)`);
    hasil.push({ mulai: mulaiAdegan, buka, panjang: f - mulaiAdegan, rencana: rencana.r, segmen });
  });
  return { adegan: hasil, segmen: semua, total: Math.max(1, f), tanpaAudio };
};

/** adegan yang aktif pada frame f */
export const adeganPada = (j: Jadwal, f: number) => {
  let a = 0;
  for (let i = 0; i < j.adegan.length; i++) if (j.adegan[i].mulai <= f) a = i;
  return a;
};

/** indeks segmen (dalam adegan) yang aktif pada frame f; -1 = masih shot pembuka */
export const barisPada = (ja: JadwalAdegan, f: number) => {
  let i = -1;
  for (let k = 0; k < ja.segmen.length; k++) if (ja.segmen[k].mulai <= f) i = k;
  return i;
};

/** waktu mm:ss untuk laporan dan bab YouTube */
export const waktuTeks = (frame: number) => {
  const d = Math.floor(frame / FPS);
  return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, "0")}`;
};
