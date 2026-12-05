// Keadaan dunia per frame (murni): dari data adegan + jadwal (beserta rencana aksinya) + suara EN.
// Renderer 3D hanya menyalin hasilnya ke objek three.js, jadi frame yang sama selalu sama (render bisa dipotong,
// dilanjutkan, dan diparalelkan). Semua "kehalusan" (belok, menoleh) dihitung dengan menyaring sasaran beberapa
// frame ke belakang, bukan dengan menyimpan keadaan.
import { FPS, type Adegan, type BarisDialog, type DataSuara, type DataVideo } from "./tipe";
import type { Ekspresi, Simbol } from "./led";
import { keadaanDasar, type KeadaanProperti, type KeadaanRobot, type V3 } from "./keadaan";
import { profilJalan, titikPadaJalur, yawKe, type Gerak, type RencanaAdegan } from "./aksi";
import { barisPada, teksUcapan, type Jadwal, type JadwalAdegan, type Segmen } from "./jadwal";
import { hashKey, hh, jepit, lerpSudut } from "./acak";
import { ANGKAT_TAWI, adaRobot, cariRobot, modulDariMode } from "../robot";

const TUNDA_REAKSI = 6;
/** panjang satu siklus langkah (m) per robot: roda berputar sesuai jarak, kaki melangkah sesuai fase */
const LANGKAH: Record<string, number> = { tawi: 0.44, sprout: 0.7, grit: 0.5, kraa: 0.2, bow: 0.9, sema: 1.2 };

const bungkus = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** amplop naik-tahan-turun 0..1 */
const amplop = (f: number, f0: number, f1: number, naik: number, turun: number) => {
  if (f < f0 || f > f1) return 0;
  return jepit(Math.min((f - f0) / Math.max(1, naik), (f1 - f) / Math.max(1, turun), 1));
};

/** ukuran tegak robot pada keadaannya: alas, mata, puncak (y dunia) */
export const ukuranRobot = (k: KeadaanRobot) => {
  const info = cariRobot(k.id);
  if (k.id === "tawi") {
    const angkat = k.modul.roda * ANGKAT_TAWI.roda + k.modul.kaki * ANGKAT_TAWI.kaki;
    return { bawah: k.pos[1], mata: k.pos[1] + angkat + info.tinggiMata, atas: k.pos[1] + angkat + 0.6 + 0.3 * k.modul.antena };
  }
  if (info.melayang !== undefined && info.gerak === "terbang") return { bawah: k.pos[1] - info.tinggi / 2, mata: k.pos[1] + info.tinggiMata, atas: k.pos[1] + info.tinggi / 2 };
  return { bawah: k.pos[1], mata: k.pos[1] + info.tinggiMata, atas: k.pos[1] + info.tinggi };
};

type Perubahan = { robot: string; ekspresi: Ekspresi; f: number };

/** pegas mekanis (sedikit memantul) dari x0 menuju sasaran, t detik sejak mulai */
const pegas = (x0: number, sasaran: number, t: number) => {
  if (t <= 0) return x0;
  const w = 15, z = 0.52, wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * t);
  return sasaran + (x0 - sasaran) * e * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};

export type KonteksAdegan = {
  a: number;
  adg: Adegan;
  ja: JadwalAdegan;
  r: RencanaAdegan;
  ekspresi: Perubahan[];
  seed: Record<string, number>;
};

/** pembaca keadaan dunia untuk satu video; buat sekali per render (useMemo), lalu panggil per frame */
export class Dunia {
  private ktx = new Map<number, KonteksAdegan>();
  constructor(
    readonly data: DataVideo,
    readonly jadwal: Jadwal,
    readonly suara?: DataSuara,
  ) {}

  konteks(a: number): KonteksAdegan {
    let k = this.ktx.get(a);
    if (k) return k;
    const adg = this.data.adegan[a];
    const ja = this.jadwal.adegan[a];
    const ekspresi: Perubahan[] = [];
    const kini: Record<string, Ekspresi> = {};
    adg.robot.forEach((p) => (kini[p.id] = p.ekspresi ?? "netral"));
    ja.segmen.forEach((s) => {
      const b = adg.baris[s.baris];
      if (b.ekspresi && kini[b.tokoh] !== undefined && kini[b.tokoh] !== b.ekspresi) {
        kini[b.tokoh] = b.ekspresi;
        ekspresi.push({ robot: b.tokoh, ekspresi: b.ekspresi, f: s.mulai });
      }
      for (const [id, e] of Object.entries(b.reaksi ?? {})) {
        if (kini[id] !== undefined && kini[id] !== e) {
          kini[id] = e;
          ekspresi.push({ robot: id, ekspresi: e, f: s.mulai + TUNDA_REAKSI });
        }
      }
    });
    ekspresi.sort((x, y) => x.f - y.f);
    const seed: Record<string, number> = {};
    adg.robot.forEach((p, i) => (seed[p.id] = (hashKey(`${p.id}`) % 997) + i * 0.37));
    k = { a, adg, ja, r: ja.rencana, ekspresi, seed };
    this.ktx.set(a, k);
    return k;
  }

  /** gerak robot pada frame f: posisi, arah jalur, laju, jarak tempuh, tampak, sedang bergerak? */
  gerak(c: KonteksAdegan, id: string, f: number) {
    const awal = c.r.awal[id];
    let pos: V3 = [...awal.pos] as V3;
    let tampak = awal.tampak;
    let jarak = 0, laju = 0, condong = 0;
    let arah: number | null = null;
    let arahAkhir: number | null = null;
    let fAkhir = -1e9;
    let pertama = true;
    let aktif: Gerak | null = null;
    for (const g of c.r.gerak) {
      if (g.robot !== id) continue;
      if (pertama && g.muncul && f < g.f0) tampak = false;
      pertama = false;
      if (f < g.f0) break;
      if (g.muncul) tampak = true;
      const lama = Math.max(1, g.f1 - g.f0);
      if (f >= g.f1) {
        pos = [...g.jalur[g.jalur.length - 1]] as V3;
        jarak += g.jenis === "lompat" ? 0 : g.total;
        if (g.total > 0.05 && g.jenis !== "lompat") arahAkhir = titikPadaJalur(g, g.total).arah;
        fAkhir = g.f1;
        if (g.hilang) tampak = false;
        continue;
      }
      aktif = g;
      const u = (f - g.f0) / lama;
      const ramp = g.jenis === "lompat" ? 0.5 : Math.min(0.4, (0.3 * FPS) / lama);
      const s = (g.jenis === "lompat" ? u : profilJalan(u, ramp)) * g.total;
      const t = titikPadaJalur(g, s);
      pos = t.pos;
      if (g.jenis === "lompat") pos[1] += (g.tinggiLompat ?? 0.3) * 4 * u * (1 - u);
      else {
        jarak += s;
        // laju 0..1 (profil trapesium) dan condong saat mulai/berhenti
        laju = u < ramp ? u / ramp : u > 1 - ramp ? (1 - u) / ramp : 1;
        condong = u < ramp ? 0.07 * (1 - u / ramp) : u > 1 - ramp ? -0.06 * (1 - (1 - u) / ramp) : 0.025;
      }
      if (g.total > 0.05 && g.jenis !== "lompat") arah = t.arah;
    }
    // ayunan kecil sesudah berhenti
    if (!aktif && fAkhir > -1e9) {
      const t = (f - fAkhir) / FPS;
      if (t < 0.6) condong += -0.05 * Math.exp(-t * 7) * Math.sin(t * 22);
    }
    return { pos, tampak, jarak, laju, condong, arah, arahAkhir, aktif };
  }

  /** arah hadap yang DIINGINKAN pada frame f (sebelum dihaluskan) */
  private yawSasaran(c: KonteksAdegan, id: string, f: number): number {
    const g = this.gerak(c, id, f);
    if (g.arah !== null) return g.arah;
    // mulai menoleh ke arah jalan 8 frame sebelum bergerak
    const berikut = c.r.gerak.find((x) => x.robot === id && x.f0 > f && x.f0 - f <= 8 && x.total > 0.05 && x.jenis !== "lompat");
    if (berikut) return titikPadaJalur(berikut, Math.min(0.05, berikut.total)).arah;
    const depan = c.r.depan;
    const posDi = (s: string | V3, ff: number): V3 | null => {
      if (typeof s !== "string") return s;
      if (s === "kamera") return null;
      if (c.r.awal[s]) return this.gerak(c, s, ff).pos;
      return null;
    };
    const ke = (s: string | V3 | undefined, ff: number) => {
      if (s === "kamera") return depan;
      const p = s === undefined ? null : posDi(s, ff);
      return p ? yawKe(g.pos, p) : null;
    };
    // hadap dasar: arah akhir jalan terakhir atau toleh terakhir (mana yang lebih baru), atau hadap awal
    let dasar = c.r.awal[id].yaw;
    let fDasar = -1e9;
    const gerakSelesai = c.r.gerak.filter((x) => x.robot === id && x.f1 <= f && x.total > 0.05 && x.jenis !== "lompat");
    if (gerakSelesai.length) {
      const x = gerakSelesai[gerakSelesai.length - 1];
      dasar = this.hadapKelompok(c, id, g.pos, f) ?? titikPadaJalur(x, x.total).arah;
      fDasar = x.f1;
    }
    let tolehAktif: number | null = null;
    for (const t of c.r.toleh) {
      if (t.robot !== id || t.f > f || t.f < fDasar) continue;
      const y = t.yaw ?? ke(t.ke, f);
      if (y === null) continue;
      dasar = y;
      // toleh berlaku sampai robot itu bicara lagi
      const bicaraLagi = c.ja.segmen.some((s) => s.mulai > t.f && s.mulai <= f && c.adg.baris[s.baris].tokoh === id && s.lamaBicara > 0);
      tolehAktif = bicaraLagi ? null : y;
    }
    if (tolehAktif !== null) return tolehAktif;
    // peran dalam baris yang sedang berjalan
    const i = barisPada(c.ja, f);
    if (i < 0) return dasar;
    const s = c.ja.segmen[i];
    const b = c.adg.baris[s.baris];
    if (b.narasi || !teksUcapan(b.teks)) return dasar;
    const pembicara = b.tokoh;
    const tampakPembicara = !!c.r.awal[pembicara] && this.gerak(c, pembicara, f).tampak;
    // "cheat-out": yang bercakap saling menghadap tapi dibuka 40% ke arah kamera depan, supaya wajah LED terlihat
    const buka = (y: number) => y + bungkus(c.r.depan - y) * 0.4;
    if (id === pembicara) {
      if (b.ke === "kamera") return c.r.depan;
      const y = ke(b.ke, f);
      return y === null ? dasar : buka(y);
    }
    if (!tampakPembicara) return dasar;
    const yPembicara = ke(pembicara, f);
    if (yPembicara === null) return dasar;
    // lawan bicara menoleh penuh (sesudah jeda reaksi); penonton lain hanya sedikit
    if (id === b.ke) return f - s.mulai >= TUNDA_REAKSI ? buka(yPembicara) : dasar;
    const d = bungkus(yPembicara - dasar);
    return Math.abs(d) > 0.5 ? dasar + d * 0.35 : dasar;
  }

  /** menghadap tengah robot lain yang tampak, dibuka 35% ke arah kamera depan; null bila sendirian */
  private hadapKelompok(c: KonteksAdegan, id: string, pos: V3, f: number) {
    const lain = Object.keys(c.r.awal).filter((x) => x !== id).map((x) => this.gerak(c, x, f)).filter((g) => g.tampak);
    if (!lain.length) return null;
    const cx = lain.reduce((s, g) => s + g.pos[0], 0) / lain.length, cz = lain.reduce((s, g) => s + g.pos[2], 0) / lain.length;
    const ke = yawKe(pos, [cx, 0, cz]);
    return ke + bungkus(c.r.depan - ke) * 0.35;
  }

  /** arah hadap halus: rata-rata melingkar sasaran 12 frame terakhir (belok ±0,4 dtk, tanpa menyimpan keadaan) */
  yaw(c: KonteksAdegan, id: string, f: number) {
    const bobot = [1, 2, 3, 3, 2, 1];
    let sx = 0, cy = 0;
    bobot.forEach((w, i) => {
      const y = this.yawSasaran(c, id, Math.max(c.ja.mulai, f - i * 2));
      sx += Math.sin(y) * w;
      cy += Math.cos(y) * w;
    });
    return Math.atan2(sx, cy);
  }

  /** ekspresi robot pada f (dan frame mulainya) */
  ekspresi(c: KonteksAdegan, id: string, f: number) {
    const p = c.adg.robot.find((x) => x.id === id);
    let e: Ekspresi = p?.ekspresi ?? "netral";
    let sejak = c.ja.mulai - 999;
    for (const x of c.ekspresi) {
      if (x.f > f) break;
      if (x.robot === id) { e = x.ekspresi; sejak = x.f; }
    }
    return { e, sejak };
  }

  /** kerasnya ucapan robot pada f (0..1): dari amplop suara EN, atau tiruan dari teks bila belum ada audio */
  bicara(c: KonteksAdegan, id: string, f: number) {
    const i = barisPada(c.ja, f);
    if (i < 0) return 0;
    const s = c.ja.segmen[i];
    const b = c.adg.baris[s.baris];
    if (b.tokoh !== id || s.lamaBicara <= 0) return 0;
    const n = f - s.mulai;
    if (n < 0 || n >= s.lamaBicara) return 0;
    return tingkatUcapan(s, b, this.suara, n);
  }

  /** satu robot lengkap pada frame f */
  robot(c: KonteksAdegan, id: string, f: number): KeadaanRobot {
    const info = cariRobot(id);
    const seed = c.seed[id] ?? 1;
    const g = this.gerak(c, id, f);
    const k = keadaanDasar(id, seed, g.pos);
    k.t = f / FPS;
    k.tampak = g.tampak;
    k.jarak = g.jarak;
    k.laju = g.laju;
    k.condong = g.condong;
    k.fase = (g.jarak / (LANGKAH[id] ?? 0.6)) * Math.PI * 2;
    k.yaw = this.yaw(c, id, f);
    const ek = this.ekspresi(c, id, f);
    k.ekspresi = ek.e;
    k.sejak = ek.sejak;
    k.bicara = this.bicara(c, id, f);
    k.daya = this.daya(c, id, f);
    k.buka = k.daya < 0.05 ? 0.08 : kedip(seed, f, ek.sejak);
    // mata melirik ke sasaran perhatian + lirikan kecil acak
    const ys = this.yawSasaran(c, id, f);
    const d = bungkus(ys - k.yaw);
    const n = Math.floor(f / 42);
    const lirik = (hh(n, seed) - 0.5) * 0.5 * (hh(n, seed + 3) > 0.55 ? 1 : 0);
    k.lihat = [jepit(Math.sin(d) * 1.4 + lirik, -1, 1), (hh(n, seed + 7) - 0.5) * 0.3];
    // modul Tawi (pegas, bergiliran)
    if (id === "tawi") k.modul = this.modul(c, f);
    // simbol
    k.simbol = this.simbol(c, id, f);
    // gestur
    this.gestur(c, id, f, k);
    // pegang
    k.pegang = this.pegangan(c, id, f);
    if (k.pegang && k.lengan.angkat < 0.01 && k.lengan.lambai < 0.01) {
      // benda yang dipegang diangkat sedikit ke depan supaya terlihat
      const u = ukuranRobot(k);
      const tinggi = Math.min(u.mata - k.pos[1], 0.75) * 0.75;
      k.lengan = { angkat: 0.55, raih: [k.pos[0] + Math.sin(k.yaw) * 0.55, k.pos[1] + tinggi, k.pos[2] + Math.cos(k.yaw) * 0.55], lambai: 0, sisi: "kanan" };
    }
    void info;
    return k;
  }

  /** daya robot: padam/nyala bertahap 0,6 dtk; menyala berkedip */
  daya(c: KonteksAdegan, id: string, f: number) {
    const ramp = 0.6 * FPS;
    let dari = c.r.awal[id]?.daya ?? 1, ke = dari, f0 = -1e9;
    for (const e of c.r.daya) {
      if (e.robot !== id || e.f > f) continue;
      // nilai saat peristiwa ini terjadi (ramp sebelumnya mungkin belum selesai)
      dari = dari + (ke - dari) * jepit((e.f - f0) / ramp);
      ke = e.nilai;
      f0 = e.f;
    }
    const u = jepit((f - f0) / ramp);
    let d = dari + (ke - dari) * u;
    if (ke > dari && u < 1) d *= hh(f, 11) > 0.35 ? 1 : 0.25;
    return d;
  }

  modul(c: KonteksAdegan, f: number) {
    const awal = modulDariMode(c.r.awal.tawi?.mode);
    const urut = ["roda", "kaki", "tangan", "antena"] as const;
    const hasil = { roda: 0, kaki: 0, tangan: 0, antena: 0 };
    const ganti = c.r.mode.filter((m) => m.robot === "tawi");
    for (const m of urut) {
      let x0 = awal[m] ? 1 : 0, sasaran = x0, fPrev = c.ja.mulai;
      let sebelum = awal;
      for (const g of ganti) {
        const baru = modulDariMode(g.mode);
        if (baru[m] === sebelum[m]) { sebelum = baru; continue; }
        // modul yang berubah dalam satu ganti-mode keluar bergiliran (3 frame)
        const urutan = urut.filter((x) => baru[x] !== sebelum[x]).indexOf(m);
        const fg = g.f + Math.max(0, urutan) * 3;
        sebelum = baru;
        if (fg > f) break;
        x0 = pegas(x0, sasaran, (fg - fPrev) / FPS);
        sasaran = baru[m] ? 1 : 0;
        fPrev = fg;
      }
      hasil[m] = Math.max(0, pegas(x0, sasaran, (f - fPrev) / FPS));
    }
    return hasil;
  }

  /** simbol: muncul di awal baris, bertahan selama baris (1,6–3 dtk), lalu memudar */
  simbol(c: KonteksAdegan, id: string, f: number): KeadaanRobot["simbol"] {
    let hasil: KeadaanRobot["simbol"] = null;
    for (const s of c.ja.segmen) {
      if (s.mulai > f) break;
      const b = c.adg.baris[s.baris];
      if (!b.simbol) continue;
      const sim: Simbol | undefined = typeof b.simbol === "string" ? (b.tokoh === id ? b.simbol : undefined) : b.simbol[id];
      if (!sim) continue;
      const lama = jepit(s.panjang, 1.6 * FPS, 3 * FPS);
      const t = f - s.mulai;
      if (t >= lama) continue;
      const k = t < 6 ? t / 6 : t > lama - 8 ? (lama - t) / 8 : 1;
      hasil = { jenis: sim, k: jepit(k) };
    }
    return hasil;
  }

  /** id properti yang dipegang robot pada f */
  pegangan(c: KonteksAdegan, id: string, f: number) {
    let p: string | null = c.r.awal[id]?.pegang ?? null;
    for (const e of c.r.properti) {
      if (e.f > f) break;
      if (e.jenis === "pegang") {
        if (e.oleh === id) p = e.properti;
        else if (p === e.properti) p = null;
      } else if (e.jenis === "lepas" && p === e.properti) p = null;
    }
    return p;
  }

  /** titik dunia sebuah sasaran gestur (robot: setinggi mata; titik lantai: agak diangkat) */
  private titikSasaran(c: KonteksAdegan, ke: V3 | string | undefined, f: number, raih: boolean): V3 | null {
    if (ke === undefined) return null;
    if (typeof ke === "string") {
      if (!c.r.awal[ke]) return null;
      const g = this.gerak(c, ke, f);
      const kk = keadaanDasar(ke, 1, g.pos);
      if (ke === "tawi") kk.modul = this.modul(c, f);
      const u = ukuranRobot(kk);
      return [g.pos[0], raih ? Math.min(u.mata, u.bawah + 0.7) : u.mata, g.pos[2]];
    }
    return [ke[0], ke[1] + (raih ? 0.1 : 0.45), ke[2]];
  }

  private gestur(c: KonteksAdegan, id: string, f: number, k: KeadaanRobot) {
    for (const g of c.r.gestur) {
      if (g.robot !== id || f < g.f0 || f > g.f1 + 2) continue;
      const lama = Math.max(1, g.f1 - g.f0);
      const u = jepit((f - g.f0) / lama);
      switch (g.jenis) {
        case "tunjuk": {
          const p = this.titikSasaran(c, g.ke, f, false);
          const e = amplop(f, g.f0, g.f1, 0.3 * FPS, 0.3 * FPS);
          if (p) {
            const lokalX = (p[0] - k.pos[0]) * Math.cos(k.yaw) - (p[2] - k.pos[2]) * Math.sin(k.yaw);
            k.lengan = { angkat: e, raih: p, lambai: 0, sisi: lokalX > 0 ? "kiri" : "kanan" };
          } else k.lengan = { ...k.lengan, angkat: e, raih: [k.pos[0] + Math.sin(k.yaw), k.pos[1] + 1, k.pos[2] + Math.cos(k.yaw)] };
          break;
        }
        case "lambai":
          k.lengan = { angkat: 0, raih: null, lambai: amplop(f, g.f0, g.f1, 0.25 * FPS, 0.3 * FPS), sisi: "kanan" };
          break;
        case "raih": {
          const p = this.titikSasaran(c, g.ke, f, true);
          // naik sampai 45%, tahan, turun di akhir
          const e = u < 0.45 ? u / 0.45 : u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4;
          if (p) k.lengan = { angkat: jepit(e), raih: p, lambai: 0, sisi: "kanan" };
          k.condong += 0.12 * jepit(e);
          break;
        }
        case "angguk":
          k.angguk += 0.17 * Math.sin(u * Math.PI * 4) * amplop(f, g.f0, g.f1, 3, 4);
          break;
        case "geleng":
          k.geleng += 0.32 * Math.sin(u * Math.PI * 4) * amplop(f, g.f0, g.f1, 3, 4);
          break;
        case "getar":
          k.getar = Math.max(k.getar, amplop(f, g.f0, g.f1, 3, 8));
          break;
        case "jatuh":
          k.jatuh = Math.max(k.jatuh, jepit(Math.min((f - g.f0) / (0.35 * FPS), (g.f1 - f) / (0.7 * FPS))) ** 1.5);
          break;
      }
    }
    // ekspresi "takut" juga bergetar halus
    if (k.ekspresi === "takut") k.getar = Math.max(k.getar, 0.35);
  }

  /** semua properti pada frame f */
  properti(c: KonteksAdegan, f: number): KeadaanProperti[] {
    return Object.entries(c.r.propertiAwal).map(([id, p]) => {
      let pos: V3 = [...p.pos] as V3;
      let nyala = p.nyala ? 1 : 0;
      let fNyala = -1e9, dariNyala = nyala;
      let tampak = p.tampak;
      let dipegang: string | null = null;
      for (const [rid, aw] of Object.entries(c.r.awal)) if (aw.pegang === id) dipegang = rid;
      for (const e of c.r.properti) {
        if (e.properti !== id || e.f > f) continue;
        if (e.jenis === "pegang") { dipegang = e.oleh ?? null; tampak = true; }
        else if (e.jenis === "lepas") { dipegang = null; if (e.pos) pos = [...e.pos] as V3; tampak = true; }
        else if (e.jenis === "nyala" || e.jenis === "padam") { dariNyala = nyala; nyala = e.jenis === "nyala" ? 1 : 0; fNyala = e.f; }
        else if (e.jenis === "tampak") tampak = true;
      }
      const u = jepit((f - fNyala) / 5);
      return { id, jenis: p.jenis, tampak, pos, yaw: p.yaw, nyala: dariNyala + (nyala - dariNyala) * u, dipegang, skala: p.skala };
    });
  }

  /** kilat badai 0..1 */
  kilat(c: KonteksAdegan, f: number) {
    if (c.adg.cuaca !== "badai") return 0;
    const t = f / FPS;
    const n = Math.floor(t / 6.3);
    let v = 0;
    for (const m of [n - 1, n]) {
      const d = t - (m * 6.3 + hh(m, 21) * 3.4);
      if (d < 0 || d > 0.9) continue;
      v = Math.max(v, d < 0.06 ? 1 : d < 0.12 ? 0.25 : d < 0.2 ? 0.85 : 0.6 * Math.exp(-(d - 0.2) * 9));
    }
    return v;
  }

  /** bukaan pintu latar (0 tertutup .. 1 terbuka): membuka saat robot tampak mendekati ambang,
   *  menutup pelan ±0,5 dtk sesudah robot terakhir menjauh (murni dari frame) */
  pintu(c: KonteksAdegan, f: number) {
    const p = c.r.latar?.pintu;
    if (!p) return 0;
    const mentah = (ff: number) => {
      let v = 0;
      for (const id of Object.keys(c.r.awal)) {
        const g = this.gerak(c, id, ff);
        if (!g.tampak) continue;
        const d = Math.hypot(g.pos[0] - p.pos[0], g.pos[2] - p.pos[1]);
        v = Math.max(v, jepit((2.6 - d) / 1.0));
      }
      return v;
    };
    // tahan dan tutup pelan: maksimum berbobot dari 16 frame terakhir
    let v = 0;
    for (let k = 0; k < 16; k += 2) v = Math.max(v, mentah(f - k) * (1 - k / 16));
    return v * v * (3 - 2 * v);
  }

  /** semua robot yang ada di adegan (termasuk yang belum tampak) */
  semuaRobot(c: KonteksAdegan, f: number) {
    return Object.keys(c.r.awal).map((id) => this.robot(c, id, f));
  }
}

/** kerasnya ucapan pada frame ke-n baris itu */
export const tingkatUcapan = (s: Segmen, b: BarisDialog, suara: DataSuara | undefined, n: number) => {
  const a = suara?.baris?.[s.kunci]?.amplop;
  if (a && a.length) {
    const v = a[Math.min(a.length - 1, n)] ?? 0;
    const p = a[Math.min(a.length - 1, Math.max(0, n - 1))] ?? 0;
    return Math.max(0.06, v, p * 0.7);
  }
  // tiruan: suku kata dari teks, diam sebentar di spasi dan tanda baca
  const teks = teksUcapan(b.teks);
  const i = Math.floor((n / Math.max(1, s.lamaBicara)) * teks.length);
  const ch = teks[i] ?? " ";
  if (/[\s,.;:!?…—-]/.test(ch)) return 0.06;
  return 0.3 + 0.55 * Math.abs(Math.sin(n * 0.85 + i * 1.7));
};

/** kelopak LED: kedip tiap 2,4–4,6 dtk (acak ber-seed) dan saat ekspresi berganti */
export const kedip = (seed: number, f: number, sejakEkspresi: number) => {
  const t = f / FPS;
  const P = 3.5;
  const n = Math.floor(t / P);
  let buka = 1;
  for (const m of [n - 1, n, n + 1]) {
    const tm = m * P + hh(m, seed) * 2.2;
    const d = t - tm;
    if (d >= 0 && d < 0.18) buka = Math.min(buka, Math.abs(d - 0.09) / 0.09);
    // sesekali kedip ganda
    if (hh(m, seed + 5) > 0.8) {
      const d2 = d - 0.28;
      if (d2 >= 0 && d2 < 0.18) buka = Math.min(buka, Math.abs(d2 - 0.09) / 0.09);
    }
  }
  const de = (f - sejakEkspresi) / FPS;
  if (de >= 0 && de < 0.16) buka = Math.min(buka, Math.abs(de - 0.08) / 0.08);
  return Math.max(0.08, buka);
};

/** robot yang dikenal registri (pemeriksaan) */
export const robotSah = (id: string) => adaRobot(id);
