// Rencana aksi satu adegan (murni): jalur gerak, gestur, ganti mode Tawi, daya robot, dan peristiwa properti,
// semuanya dalam frame absolut. Dibuat sekali per adegan oleh jadwal.ts (baris demi baris, karena baris tanpa
// suara selesai saat aksinya selesai); dunia.ts membacanya tiap frame.
// Aturan otomatis: Tawi yang harus bergerak tanpa roda/kaki mengeluarkan roda dulu; Tawi yang harus memakai
// tangan mengeluarkan tangan dulu; robot yang terlalu jauh untuk meraih benda berjalan mendekat dulu.
import { FPS, type Adegan, type Aksi, type BarisDialog, type Sasaran, type Titik } from "./tipe";
import type { V3 } from "./keadaan";
import { adaLatar, cariLatar, type InfoLatar, type Kotak } from "../latar";
import { adaRobot, cariRobot, modulDariMode } from "../robot";

export const fr = (detik: number) => Math.round(detik * FPS);

export type Gerak = {
  robot: string;
  f0: number;
  f1: number;
  /** titik jalur (x, y alas, z) */
  jalur: V3[];
  /** panjang kumulatif sampai tiap titik jalur */
  kumulatif: number[];
  total: number;
  jenis: "jalan" | "terbang" | "lompat";
  tinggiLompat?: number;
  /** "masuk": tidak tampak sebelum f0 */
  muncul?: boolean;
  /** "keluar": tidak tampak sesudah f1 */
  hilang?: boolean;
};

export type JenisGestur = "tunjuk" | "lambai" | "angguk" | "geleng" | "getar" | "jatuh" | "raih";
export type Gestur = {
  robot: string;
  jenis: JenisGestur;
  f0: number;
  f1: number;
  /** titik dunia sasaran (tunjuk/raih) atau id robot (bisa bergerak) */
  ke?: V3 | string;
};
export type GantiMode = { robot: string; f: number; mode: string };
export type GantiDaya = { robot: string; f: number; nilai: number };
export type PeristiwaProperti = {
  properti: string;
  f: number;
  jenis: "pegang" | "lepas" | "nyala" | "padam" | "tampak";
  /** robot yang memegang (pegang) */
  oleh?: string;
  /** posisi baru (lepas) */
  pos?: V3;
};
/** arah hadap paksa (aksi toleh / hadap awal): sudut tetap atau sasaran; berlaku sampai gerak/baris robot itu berikutnya */
export type Toleh = { robot: string; f: number; yaw?: number; ke?: string | V3 };

export type AwalRobot = { pos: V3; yaw: number; mode: string; tampak: boolean; daya: number; pegang: string | null; terbang: boolean };
export type AwalProperti = { jenis: string; pos: V3; yaw: number; nyala: boolean; skala: number; tampak: boolean };

export type RencanaAdegan = {
  latar: InfoLatar | null;
  depan: number;
  awal: Record<string, AwalRobot>;
  propertiAwal: Record<string, AwalProperti>;
  gerak: Gerak[];
  gestur: Gestur[];
  mode: GantiMode[];
  daya: GantiDaya[];
  properti: PeristiwaProperti[];
  toleh: Toleh[];
  /** peringatan untuk `npm run cek` (jalur menembus halangan, sasaran tak dikenal, ...) */
  catatan: string[];
};

const rad = (d: number) => (d * Math.PI) / 180;
export const yawKe = (dari: V3, ke: V3) => Math.atan2(ke[0] - dari[0], ke[2] - dari[2]);
const jarak2 = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[2] - a[2]);

/** apakah ruas a→b (bidang x-z) memotong kotak [x0,z0,x1,z1]? (Liang–Barsky) */
const potongKotak = (a: V3, b: V3, k: [number, number, number, number]) => {
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dz = b[2] - a[2];
  const uji = (p: number, q: number) => {
    if (Math.abs(p) < 1e-9) return q >= 0;
    const r = q / p;
    if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
    return true;
  };
  return uji(-dx, a[0] - k[0]) && uji(dx, k[2] - a[0]) && uji(-dz, a[2] - k[1]) && uji(dz, k[3] - a[2]) && t1 - t0 > 1e-4;
};

/** jalur yang memutari halangan (maks 3 halangan berurutan), lewat sudut kotak yang diperbesar sejari-jari robot */
const jalurAman = (titik: V3[], halangan: Kotak[], r: number) => {
  const kotak = halangan.filter((h) => h.max[1] > 0.12).map((h) => [h.min[0] - r - 0.06, h.min[2] - r - 0.06, h.max[0] + r + 0.06, h.max[2] + r + 0.06] as [number, number, number, number]);
  const hasil: V3[] = [titik[0]];
  for (let i = 1; i < titik.length; i++) {
    let a = hasil[hasil.length - 1];
    const b = titik[i];
    for (let ulang = 0; ulang < 3; ulang++) {
      const k = kotak.find((q) => potongKotak(a, b, q) && !(a[0] > q[0] && a[0] < q[2] && a[2] > q[1] && a[2] < q[3]));
      if (!k) break;
      const y = a[1];
      const sudut: V3[] = [[k[0], y, k[1]], [k[2], y, k[1]], [k[2], y, k[3]], [k[0], y, k[3]]];
      let terbaik: V3[] | null = null, panjang = Infinity;
      const coba = (lewat: V3[]) => {
        const p = [a, ...lewat, b];
        for (let j = 1; j < p.length; j++) if (kotak.some((q) => q === k && potongKotak(p[j - 1], p[j], [q[0] + 0.01, q[1] + 0.01, q[2] - 0.01, q[3] - 0.01]))) return;
        let L = 0;
        for (let j = 1; j < p.length; j++) L += jarak2(p[j - 1], p[j]);
        if (L < panjang) { panjang = L; terbaik = lewat; }
      };
      for (let s = 0; s < 4; s++) { coba([sudut[s]]); coba([sudut[s], sudut[(s + 1) % 4]]); coba([sudut[s], sudut[(s + 3) % 4]]); }
      if (!terbaik) break;
      hasil.push(...(terbaik as V3[]));
      a = hasil[hasil.length - 1];
    }
    hasil.push(b);
  }
  // buang titik kembar berurutan
  return hasil.filter((p, i) => i === 0 || jarak2(p, hasil[i - 1]) > 1e-3 || Math.abs(p[1] - hasil[i - 1][1]) > 1e-3);
};

const kumulatif = (jalur: V3[]) => {
  const k = [0];
  for (let i = 1; i < jalur.length; i++) k.push(k[i - 1] + Math.hypot(jalur[i][0] - jalur[i - 1][0], jalur[i][1] - jalur[i - 1][1], jalur[i][2] - jalur[i - 1][2]));
  return k;
};

/** profil jarak (0..1) terhadap waktu (0..1): percepatan dan perlambatan halus di ujung, laju tetap di tengah */
export const profilJalan = (u: number, ramp = 0.22) => {
  const x = Math.max(0, Math.min(1, u));
  const a = Math.min(0.45, ramp);
  const vmax = 1 / (1 - a);
  if (x < a) return (vmax * x * x) / (2 * a);
  if (x > 1 - a) { const y = 1 - x; return 1 - (vmax * y * y) / (2 * a); }
  return vmax * (x - a / 2);
};

/** posisi pada jalur di jarak s */
export const titikPadaJalur = (g: Gerak, s: number): { pos: V3; arah: number } => {
  const j = g.jalur, k = g.kumulatif;
  if (j.length === 1) return { pos: [...j[0]] as V3, arah: 0 };
  let i = 1;
  while (i < j.length - 1 && k[i] < s) i++;
  const L = k[i] - k[i - 1] || 1;
  const t = Math.max(0, Math.min(1, (s - k[i - 1]) / L));
  const a = j[i - 1], b = j[i];
  return { pos: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], arah: Math.atan2(b[0] - a[0], b[2] - a[2]) };
};

type Kini = AwalRobot & { sibuk: number; tinggiTerbang: number };

const GESTUR_TANGAN = new Set(["tunjuk", "lambai", "ambil", "taruh", "beri", "pencet"]);

/** perencana yang menyimpan posisi semua robot sepanjang adegan, diisi baris demi baris */
export class Perencana {
  readonly r: RencanaAdegan;
  private kini: Record<string, Kini> = {};
  private prop: Record<string, { pos: V3; dipegang: string | null; nyala: boolean }> = {};

  constructor(private adg: Adegan, f0: number) {
    const latar = adaLatar(adg.latar) ? cariLatar(adg.latar) : null;
    const depan = rad(latar?.depan ?? 0);
    this.r = { latar, depan, awal: {}, propertiAwal: {}, gerak: [], gestur: [], mode: [], daya: [], properti: [], toleh: [], catatan: [] };
    if (!latar) this.r.catatan.push(`latar "${adg.latar}" tidak dikenal: dipakai panggung polos`);
    for (const p of adg.properti ?? []) {
      const pos = this.posTitik(p.di) ?? [0, 0, 0];
      pos[1] = p.y ?? pos[1];
      this.r.propertiAwal[p.id] = { jenis: p.jenis ?? p.id, pos, yaw: rad(p.hadap ?? 0), nyala: p.nyala ?? adg.waktu === "malam", skala: p.skala ?? 1, tampak: !p.tersembunyi };
      this.prop[p.id] = { pos: [...pos] as V3, dipegang: null, nyala: this.r.propertiAwal[p.id].nyala };
    }
    for (const p of adg.robot) {
      if (!adaRobot(p.id)) { this.r.catatan.push(`robot "${p.id}" tidak dikenal`); continue; }
      const info = cariRobot(p.id);
      const pos = this.posTitik(p.di) ?? (this.r.catatan.push(`${p.id}: titik "${String(p.di)}" tidak dikenal`), [0, 0, 0] as V3);
      const terbang = info.gerak === "terbang";
      const tinggiTerbang = p.tinggi ?? info.melayang ?? 0;
      if (terbang) pos[1] += tinggiTerbang;
      const k: Kini = { pos, yaw: 0, mode: p.mode ?? "kubus", tampak: !p.tersembunyi, daya: p.daya ?? 1, pegang: p.pegang ?? null, terbang, sibuk: f0, tinggiTerbang };
      if (p.pegang && this.prop[p.pegang]) this.prop[p.pegang].dipegang = p.id;
      this.kini[p.id] = k;
    }
    // hadap awal: angka = derajat dari arah depan; sasaran = ke arahnya; kosong = ke tengah kelompok (atau ke kamera)
    const ids = Object.keys(this.kini);
    for (const p of adg.robot) {
      const k = this.kini[p.id];
      if (!k) continue;
      if (typeof p.hadap === "number") k.yaw = depan + rad(p.hadap);
      else if (p.hadap !== undefined) {
        const s = this.posSasaran(p.hadap, p.id);
        k.yaw = s ? yawKe(k.pos, s) : depan;
      } else {
        const lain = ids.filter((x) => x !== p.id && this.kini[x].tampak);
        if (!lain.length) k.yaw = depan;
        else {
          const c = lain.reduce((s, x) => [s[0] + this.kini[x].pos[0] / lain.length, 0, s[2] + this.kini[x].pos[2] / lain.length] as V3, [0, 0, 0] as V3);
          // menghadap kelompok tapi tetap agak terbuka ke kamera (cheat 35%)
          const ke = yawKe(k.pos, c);
          const d = Math.atan2(Math.sin(depan - ke), Math.cos(depan - ke));
          k.yaw = ke + d * 0.35;
        }
      }
      this.r.awal[p.id] = { pos: [...k.pos] as V3, yaw: k.yaw, mode: k.mode, tampak: k.tampak, daya: k.daya, pegang: k.pegang, terbang: k.terbang };
    }
  }

  /** posisi titik bernama atau [x,z]; y = lantai titik */
  posTitik(t: Titik | undefined): V3 | null {
    if (t === undefined) return null;
    if (Array.isArray(t)) return [t[0], 0, t[1]];
    const ti = this.r.latar?.titik[t];
    return ti ? [ti.pos[0], ti.y ?? 0, ti.pos[1]] : null;
  }

  /** sasaran: robot (posisi rencana kini), properti, titik, atau [x,z] */
  posSasaran(s: Sasaran | undefined, diri?: string): V3 | null {
    if (s === undefined) return null;
    if (typeof s === "string" && s !== diri && this.kini[s]) return [...this.kini[s].pos] as V3;
    if (typeof s === "string" && this.prop[s]) {
      const p = this.prop[s];
      if (p.dipegang && this.kini[p.dipegang]) return [...this.kini[p.dipegang].pos] as V3;
      return [...p.pos] as V3;
    }
    if (typeof s === "string" && s === "kamera") return null;
    return this.posTitik(s as Titik);
  }

  private luarTerdekat(dari: V3) {
    const t = Object.entries(this.r.latar?.titik ?? {}).filter(([, v]) => v.jenis === "luar");
    if (!t.length) return [dari[0] + 12, dari[1], dari[2]] as V3;
    t.sort((a, b) => Math.hypot(a[1].pos[0] - dari[0], a[1].pos[1] - dari[2]) - Math.hypot(b[1].pos[0] - dari[0], b[1].pos[1] - dari[2]));
    return [t[0][1].pos[0], t[0][1].y ?? 0, t[0][1].pos[1]] as V3;
  }

  private kecepatan(id: string, a?: Aksi) {
    if (a?.kecepatan) return a.kecepatan;
    const info = cariRobot(id);
    if (id === "tawi") return modulDariMode(this.kini[id].mode).kaki ? 0.75 : info.kecepatan;
    return info.kecepatan;
  }

  private ubahMode(id: string, f: number, mode: string) {
    this.r.mode.push({ robot: id, f, mode });
    this.kini[id].mode = mode;
  }

  /** Tawi harus punya roda/kaki untuk bergerak dan tangan untuk gestur: sisipkan ubah-mode, kembalikan frame mulai baru */
  private siapkanTawi(id: string, f: number, butuh: "gerak" | "tangan", naik = false) {
    if (id !== "tawi") return f;
    const m = modulDariMode(this.kini[id].mode);
    const bagian = new Set(this.kini[id].mode.split("+").filter((x) => x && x !== "kubus"));
    if (butuh === "gerak" && !m.roda && !m.kaki) bagian.add(naik ? "kaki" : "roda");
    else if (butuh === "tangan" && !m.tangan) bagian.add("tangan");
    else return f;
    this.ubahMode(id, f, [...bagian].join("+"));
    return f + fr(butuh === "gerak" ? 0.55 : 0.45);
  }

  /** tambah gerak dari posisi kini ke `ke` (lewat titik antara), kembalikan frame selesai */
  private gerakKe(id: string, f: number, tujuan: V3[], o: { a?: Aksi; jenis?: Gerak["jenis"]; muncul?: boolean; hilang?: boolean; tinggiLompat?: number; durasi?: number } = {}) {
    const k = this.kini[id];
    const info = cariRobot(id);
    if (o.jenis !== "lompat" && !k.terbang) f = this.siapkanTawi(id, f, "gerak", tujuan.some((t) => Math.abs(t[1] - k.pos[1]) > 0.3));
    const halangan = k.terbang ? [] : this.r.latar?.penghalang ?? [];
    const jalur = o.jenis === "lompat" ? [k.pos, ...tujuan] : jalurAman([k.pos, ...tujuan], halangan, info.radius);
    for (let i = 1; i < jalur.length; i++)
      if (!k.terbang && halangan.some((h) => h.max[1] > 0.12 && potongKotak(jalur[i - 1], jalur[i], [h.min[0] + 0.02, h.min[2] + 0.02, h.max[0] - 0.02, h.max[2] - 0.02])))
        this.r.catatan.push(`${id}: jalur menembus halangan di sekitar [${jalur[i][0].toFixed(1)}, ${jalur[i][2].toFixed(1)}] (beri "lewat")`);
    const kum = kumulatif(jalur);
    const total = kum[kum.length - 1];
    const v = this.kecepatan(id, o.a);
    const detik = o.durasi ?? (o.jenis === "lompat" ? 0.75 : Math.max(0.5, total / v + 0.35));
    const g: Gerak = { robot: id, f0: f, f1: f + Math.max(2, fr(detik)), jalur, kumulatif: kum, total, jenis: o.jenis ?? (k.terbang ? "terbang" : "jalan"), muncul: o.muncul, hilang: o.hilang, tinggiLompat: o.tinggiLompat };
    this.r.gerak.push(g);
    k.pos = [...jalur[jalur.length - 1]] as V3;
    if (total > 0.05) k.yaw = titikPadaJalur(g, total).arah;
    if (o.muncul) k.tampak = true;
    if (o.hilang) k.tampak = false;
    k.sibuk = g.f1;
    return g.f1;
  }

  /** titik berhenti di depan sasaran (robot lain / benda), tidak menabrak */
  private titikDekat(id: string, sasaran: V3, jarakBerhenti: number) {
    const k = this.kini[id];
    const d = jarak2(k.pos, sasaran);
    if (d <= jarakBerhenti + 0.05) return null;
    const ux = (sasaran[0] - k.pos[0]) / d, uz = (sasaran[2] - k.pos[2]) / d;
    return [sasaran[0] - ux * jarakBerhenti, k.terbang ? k.pos[1] : sasaran[1], sasaran[2] - uz * jarakBerhenti] as V3;
  }

  private jangkauan(id: string) {
    return cariRobot(id).radius + (id === "tawi" ? 0.22 : 0.35);
  }

  /** rencanakan semua aksi satu baris; kembalikan frame selesai aksi terakhir (≥ fMulai) */
  baris(b: BarisDialog, fMulai: number): number {
    const daftar = !b.aksi ? [] : Array.isArray(b.aksi) ? b.aksi : [b.aksi];
    let akhir = fMulai;
    for (const a of daftar) {
      const id = a.oleh ?? b.tokoh;
      const k = this.kini[id];
      if (!k) { this.r.catatan.push(`aksi ${a.jenis}: robot "${id}" tidak ada di adegan`); continue; }
      const info = cariRobot(id);
      // aksi robot yang sama tidak boleh tumpang tindih: tunggu aksi sebelumnya selesai
      let f = Math.max(fMulai + fr(a.mulai ?? 0), k.sibuk);
      if (GESTUR_TANGAN.has(a.jenis)) {
        if (!info.tangan && a.jenis !== "lambai" && a.jenis !== "tunjuk") this.r.catatan.push(`${id} tidak punya tangan untuk "${a.jenis}"`);
        f = this.siapkanTawi(id, f, "tangan");
      }
      let selesai = f;
      const dur = (d: number) => f + Math.max(2, fr(a.durasi ?? d));
      switch (a.jenis) {
        case "ke-titik": {
          const lewat = (a.lewat ?? []).map((t) => this.posTitik(t)).filter((t): t is V3 => !!t);
          let tujuan = this.posSasaran(a.ke, id);
          if (!tujuan) { this.r.catatan.push(`${id} ke-titik: sasaran "${String(a.ke)}" tidak dikenal`); break; }
          // ke robot/benda: berhenti di sampingnya
          if (typeof a.ke === "string" && this.kini[a.ke]) {
            tujuan = this.titikDekat(id, tujuan, info.radius + cariRobot(a.ke).radius + 0.15) ?? k.pos;
          } else if (typeof a.ke === "string" && this.prop[a.ke]) {
            // berhenti tepat dalam jangkauan tangan, supaya "ambil" berikutnya tidak perlu melangkah lagi
            tujuan = this.titikDekat(id, tujuan, this.jangkauan(id) - 0.06) ?? k.pos;
          } else if (k.terbang) tujuan[1] += k.tinggiTerbang;
          selesai = this.gerakKe(id, f, [...lewat, tujuan], { a, durasi: a.durasi });
          break;
        }
        case "masuk": {
          const tujuan = this.posSasaran(a.ke, id) ?? [...k.pos] as V3;
          const dari = this.posTitik(a.dari) ?? this.luarTerdekat(tujuan);
          if (k.terbang) { dari[1] += k.tinggiTerbang; if (!this.posSasaran(a.ke, id)) { /* tetap di ketinggian */ } else tujuan[1] += k.tinggiTerbang; }
          k.pos = dari;
          k.tampak = false;
          selesai = this.gerakKe(id, f, [...(a.lewat ?? []).map((t) => this.posTitik(t)).filter((t): t is V3 => !!t), tujuan], { a, muncul: true, durasi: a.durasi });
          break;
        }
        case "keluar": {
          const tujuan = this.posTitik(a.ke as Titik) ?? this.luarTerdekat(k.pos);
          if (k.terbang) tujuan[1] = k.pos[1];
          selesai = this.gerakKe(id, f, [...(a.lewat ?? []).map((t) => this.posTitik(t)).filter((t): t is V3 => !!t), tujuan], { a, hilang: true, durasi: a.durasi });
          break;
        }
        case "terbang": {
          if (!k.terbang && info.gerak !== "terbang" && id !== "kraa") this.r.catatan.push(`${id} tidak bisa terbang`);
          const t = this.posSasaran(a.ke, id) ?? [...k.pos] as V3;
          const lantai = a.ke === undefined ? k.pos[1] - (k.terbang ? k.tinggiTerbang : 0) : t[1];
          k.tinggiTerbang = a.tinggi ?? info.melayang ?? 1.5;
          k.terbang = true;
          selesai = this.gerakKe(id, f, [[t[0], lantai + k.tinggiTerbang, t[2]]], { a, jenis: "terbang", durasi: a.durasi });
          break;
        }
        case "mendarat": {
          const t = this.posSasaran(a.ke, id) ?? [k.pos[0], k.pos[1] - k.tinggiTerbang, k.pos[2]] as V3;
          selesai = this.gerakKe(id, f, [[t[0], t[1], t[2]]], { a, jenis: "terbang", durasi: a.durasi ?? 1.0 });
          k.terbang = false;
          k.tinggiTerbang = 0;
          break;
        }
        case "lompat": {
          const t = this.posSasaran(a.ke, id) ?? [...k.pos] as V3;
          if (k.terbang) t[1] = k.pos[1];
          selesai = this.gerakKe(id, f, [t], { a, jenis: "lompat", tinggiLompat: a.tinggi ?? Math.max(0.25, info.tinggi * 0.45), durasi: a.durasi ?? (jarak2(k.pos, t) > 0.6 ? 0.9 : 0.7) });
          break;
        }
        case "toleh": {
          const s = typeof a.ke === "string" && this.kini[a.ke] ? a.ke : this.posSasaran(a.ke, id);
          if (a.ke === "kamera") this.r.toleh.push({ robot: id, f, ke: "kamera" });
          else if (s) this.r.toleh.push({ robot: id, f, ke: s });
          else this.r.catatan.push(`${id} toleh: sasaran "${String(a.ke)}" tidak dikenal`);
          selesai = dur(0.4);
          break;
        }
        case "tunjuk":
        case "lambai": {
          const s = typeof a.ke === "string" && this.kini[a.ke] ? a.ke : this.posSasaran(a.ke, id) ?? undefined;
          this.r.gestur.push({ robot: id, jenis: a.jenis, f0: f, f1: dur(1.6), ke: s });
          selesai = dur(1.6);
          break;
        }
        case "angguk":
        case "geleng":
          this.r.gestur.push({ robot: id, jenis: a.jenis, f0: f, f1: dur(0.8) });
          selesai = dur(0.8);
          break;
        case "getar":
          this.r.gestur.push({ robot: id, jenis: "getar", f0: f, f1: dur(1.0) });
          selesai = dur(1.0);
          break;
        case "jatuh":
          this.r.gestur.push({ robot: id, jenis: "jatuh", f0: f, f1: dur(2.2) });
          selesai = dur(2.2);
          break;
        case "ubah-mode": {
          if (id !== "tawi") { this.r.catatan.push(`hanya Tawi yang bisa ubah-mode (${id})`); break; }
          this.ubahMode(id, f, a.mode ?? "kubus");
          selesai = dur(0.7);
          break;
        }
        case "padam":
        case "nyala": {
          const nilai = a.jenis === "nyala" ? 1 : 0;
          if (a.properti) {
            if (!this.prop[a.properti]) this.r.catatan.push(`properti "${a.properti}" tidak ada di adegan`);
            else { this.r.properti.push({ properti: a.properti, f, jenis: a.jenis }); this.prop[a.properti].nyala = !!nilai; }
            selesai = dur(0.3);
          } else {
            this.r.daya.push({ robot: id, f, nilai });
            k.daya = nilai;
            selesai = dur(0.9);
          }
          break;
        }
        case "ambil":
        case "pencet":
        case "taruh":
        case "beri": {
          const pid = a.properti ?? (a.jenis === "ambil" || a.jenis === "pencet" ? (typeof a.ke === "string" ? a.ke : undefined) : k.pegang ?? undefined);
          if (!pid || !this.prop[pid]) { this.r.catatan.push(`${id} ${a.jenis}: properti "${pid ?? "?"}" tidak ada`); break; }
          // sasaran raihan
          let raih: V3 | null;
          if (a.jenis === "beri") raih = this.posSasaran(a.ke, id);
          else if (a.jenis === "taruh") raih = this.posSasaran(a.ke, id) ?? [k.pos[0] + Math.sin(k.yaw) * 0.55, k.pos[1], k.pos[2] + Math.cos(k.yaw) * 0.55];
          else raih = [...this.prop[pid].pos] as V3;
          if (!raih) { this.r.catatan.push(`${id} ${a.jenis}: sasaran "${String(a.ke)}" tidak dikenal`); break; }
          // terlalu jauh: dekati dulu
          const jauh = a.jenis === "beri" && typeof a.ke === "string" && this.kini[a.ke] ? info.radius + cariRobot(a.ke).radius + 0.25 : this.jangkauan(id);
          const dekat = this.titikDekat(id, raih, jauh);
          if (dekat) f = this.gerakKe(id, f, [dekat], { a: undefined });
          const lama = Math.max(2, fr(a.durasi ?? (a.jenis === "pencet" ? 0.8 : 1.0)));
          const tengah = f + Math.round(lama * 0.5);
          this.r.gestur.push({ robot: id, jenis: "raih", f0: f, f1: f + lama, ke: a.jenis === "beri" && typeof a.ke === "string" && this.kini[a.ke] ? a.ke : raih });
          if (a.jenis === "ambil") {
            this.r.properti.push({ properti: pid, f: tengah, jenis: "pegang", oleh: id });
            this.prop[pid].dipegang = id;
            k.pegang = pid;
          } else if (a.jenis === "pencet") {
            const n = !this.prop[pid].nyala;
            this.r.properti.push({ properti: pid, f: tengah, jenis: n ? "nyala" : "padam" });
            this.prop[pid].nyala = n;
          } else if (a.jenis === "taruh") {
            const y = typeof a.ke === "string" && this.prop[a.ke] ? this.prop[a.ke].pos[1] + 0.3 : raih[1];
            this.r.properti.push({ properti: pid, f: tengah, jenis: "lepas", pos: [raih[0], y, raih[2]] });
            this.prop[pid] = { ...this.prop[pid], pos: [raih[0], y, raih[2]], dipegang: null };
            k.pegang = null;
          } else {
            const ke = typeof a.ke === "string" && this.kini[a.ke] ? a.ke : null;
            if (!ke) this.r.catatan.push(`${id} beri: "${String(a.ke)}" bukan robot di adegan`);
            else {
              this.r.properti.push({ properti: pid, f: tengah, jenis: "pegang", oleh: ke });
              this.prop[pid].dipegang = ke;
              k.pegang = null;
              this.kini[ke].pegang = pid;
            }
          }
          selesai = f + lama;
          k.sibuk = selesai;
          break;
        }
      }
      k.sibuk = Math.max(k.sibuk, selesai);
      akhir = Math.max(akhir, selesai);
    }
    return akhir;
  }

  /** posisi rencana robot saat ini (untuk sasaran berikutnya) */
  posisi(id: string) {
    return this.kini[id]?.pos;
  }
}
