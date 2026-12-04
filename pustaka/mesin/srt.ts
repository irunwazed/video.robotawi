// Subtitle SRT per bahasa dari jadwal (dikunci ke EN): maks 2 baris × 42 karakter per cue, kecepatan baca ≤ 20 kar/dtk.
// Nama pembicara hanya untuk narasi atau robot yang tidak terlihat (tersembunyi / tidak ada di adegan).
import { cariRobot, adaRobot } from "../robot";
import { teksUcapan, type Jadwal } from "./jadwal";
import { FPS, type DataSuara, type DataVideo } from "./tipe";

export const MAKS_BARIS = 42;
export const MAKS_KPS = 20;

const waktu = (d: number) => {
  const ms = Math.max(0, Math.round(d * 1000));
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

/** pecah teks jadi baris ≤ maks karakter (per kata; bahasa tanpa spasi tetap dipotong per karakter) */
export const bungkus = (t: string, maks = MAKS_BARIS) => {
  const hasil: string[] = [];
  let kini = "";
  for (const w of t.split(/\s+/).filter(Boolean)) {
    if (w.length > maks) {
      if (kini) hasil.push(kini);
      for (let i = 0; i < w.length; i += maks) hasil.push(w.slice(i, i + maks));
      kini = "";
      continue;
    }
    if (!kini) kini = w;
    else if (kini.length + 1 + w.length <= maks) kini += ` ${w}`;
    else { hasil.push(kini); kini = w; }
  }
  if (kini) hasil.push(kini);
  return hasil;
};

/** pecah satu ucapan jadi beberapa cue (masing-masing ≤ 2 baris) */
const kelompok = (t: string) => {
  const b = bungkus(t);
  const cue: string[][] = [];
  for (let i = 0; i < b.length; i += 2) cue.push(b.slice(i, i + 2));
  return cue;
};

export type HasilSrt = { srt: string; cue: number; peringatan: string[] };

/**
 * @param teks teks ucapan per kunci baris untuk bahasa ini (EN: teks naskah)
 * @param suara suara bahasa ini (durasi asli); kosong = lama ucapan dari jadwal EN
 */
export const buatSrt = (data: DataVideo, j: Jadwal, teks: (kunci: string) => string | undefined, suara?: DataSuara): HasilSrt => {
  const keluar: string[] = [];
  const peringatan: string[] = [];
  let n = 0;
  j.segmen.forEach((s, i) => {
    const b = data.adegan[s.adegan].baris[s.baris];
    const t = teksUcapan(teks(s.kunci) ?? "");
    if (!t || !s.lamaBicara) return;
    const mulai = s.mulai / FPS;
    const lama = suara?.baris[s.kunci]?.durasi ?? s.lamaBicara / FPS;
    const berikut = j.segmen.slice(i + 1).find((x) => x.lamaBicara);
    const batas = berikut ? berikut.mulai / FPS - 0.05 : j.total / FPS;
    const akhir = Math.min(batas, mulai + lama + 0.4);
    const adg = data.adegan[s.adegan];
    const posRobot = adg.robot.find((r) => r.id === b.tokoh);
    // robot tersembunyi terlihat sesudah aksi "masuk"-nya (di baris ini atau sebelumnya)
    const sudahMasuk = adg.baris.slice(0, s.baris + 1).some((x) => [x.aksi ?? []].flat().some((ak) => ak.jenis === "masuk" && (ak.oleh ?? x.tokoh) === b.tokoh));
    const luar = b.narasi || !posRobot || (posRobot.tersembunyi && !sudahMasuk);
    const nama = luar && adaRobot(b.tokoh) ? `${cariRobot(b.tokoh).nama.toUpperCase()}: ` : "";
    const grup = kelompok(`${nama}${t}`);
    const total = grup.reduce((x, g) => x + g.join(" ").length, 0);
    let t0 = mulai;
    grup.forEach((g, gi) => {
      const bagian = g.join(" ").length / total;
      const t1 = gi === grup.length - 1 ? akhir : t0 + (akhir - mulai) * bagian;
      const kps = g.join(" ").length / Math.max(0.1, t1 - t0);
      if (kps > MAKS_KPS) peringatan.push(`${s.kunci}: ${kps.toFixed(0)} kar/dtk (> ${MAKS_KPS}); padatkan teks`);
      keluar.push(`${++n}\n${waktu(t0)} --> ${waktu(t1)}\n${g.join("\n")}\n`);
      t0 = t1;
    });
  });
  return { srt: keluar.join("\n"), cue: n, peringatan };
};
