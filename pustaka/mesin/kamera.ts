// Kamera (murni). Sutradara memilih shot tiap baris (twoShot dulu, lalu bergantian OTS/medium, close untuk
// baris penting, cutaway reaksi, wide sesekali untuk kelompok), memilih sisi kamera yang konsisten (aturan 180°),
// menjaga kamera di daerah aman latar, dan menghindari halangan. Pose dihitung per frame dari posisi robot:
// setiap shot merayap maju pelan (tidak pernah beku), "follow" mengikuti robot yang bergerak.
// Ukuran bingkai mengikuti ukuran robot (Tawi 0,6 m vs Sema 2,25 m), dan format 9:16 otomatis mundur supaya muat.
import { FPS, type BarisDialog, type Format, type KameraRinci, type PresetKamera } from "./tipe";
import type { KeadaanRobot, PoseKamera, V3 } from "./keadaan";
import { ukuranRobot, type Dunia, type KonteksAdegan } from "./dunia";
import { teksUcapan } from "./jadwal";
import { jepit, halus } from "./acak";
import { yawKe } from "./aksi";
import { adaRobot, cariRobot } from "../robot";

export type Shot = {
  f0: number;
  f1: number;
  preset: PresetKamera;
  /** subjek utama (robot/properti/titik) */
  on: string[];
  /** subjek kedua: lawan bicara (ots: bahu di depan kamera) */
  ke?: string;
  /** azimut: arah DARI subjek KE kamera (radian) */
  az: number;
  jarak?: number;
  tinggi?: number;
  dorong: number | "punch";
  /** frame meluncur dari shot sebelumnya (0 = potong) */
  luncur: number;
  /** sudut kamera yang ditulis di naskah (radian dari arah depan latar) */
  sudutTetap?: number;
  /** tepat di depan wajah subjek (bicara ke penonton) */
  frontal?: boolean;
  /** follow dari sisi yang berlawanan (follow lanjutan) */
  balik?: boolean;
  getar: { f: number; kuat: number }[];
  /** catatan untuk lembar pratinjau */
  alasan: string;
};

const rad = (d: number) => (d * Math.PI) / 180;
const bungkus = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const FOV: Record<PresetKamera, number> = {
  estab: 40, wide: 38, full: 36, medium: 34, close: 32, insert: 34, twoShot: 36, ots: 34, lowHero: 42, highDown: 38, pov: 44, follow: 36, orbit: 38, drone: 42,
};
/** laju dorong pelan per frame; total dibatasi lunak oleh BATAS_DORONG (kamera maju paling banyak ±14%) */
const DORONG: Record<PresetKamera, number> = {
  estab: 0.0006, wide: 0.0008, full: 0.001, medium: 0.0012, close: 0.0014, insert: 0.0016, twoShot: 0.0009, ots: 0.001, lowHero: 0.0012, highDown: 0.0009, pov: 0.0005, follow: 0.0005, orbit: 0, drone: 0.0004,
};
const BATAS_DORONG = 0.15;
const PENTING = new Set(["kaget", "marah", "takut", "gembira", "cinta", "error"]);
const GERAK = new Set(["ke-titik", "masuk", "keluar", "terbang", "mendarat"]);
/** shot satu subjek: robot lain tidak boleh masuk dari latar depan */
const TUNGGAL = new Set<PresetKamera>(["medium", "close", "full", "lowHero", "insert", "ots", "follow"]);

/** tebal = jarak dari pusat ke permukaan depan (wajah lebih dekat ke kamera daripada pusat badan); lebar = setengah lebar badan */
type Subjek = { base: V3; mata: number; atas: number; bawah: number; yaw: number; wajah: number; tebal: number; lebar: number; terbang: boolean; titik?: V3; robot: boolean };

// tinggi bingkai (m, diukur di bidang depan subjek) per preset; h = tinggi subjek
/** close: area LED wajah ±40% tinggi bingkai */
const tinggiClose = (A: Subjek) => Math.max(0.45, A.wajah / 0.4);
/** medium: robot kecil (Tawi, Pip) utuh ±65%; robot jangkung dari dada ke atas */
const tinggiMedium = (h: number) => Math.max(0.8, Math.min(h / 0.65, Math.max(1.0, 0.55 * h + 0.55)));
/** full: seluruh badan ±45% plus ruang */
const tinggiFull = (h: number) => 1.55 * h + 0.35;

/** sutradara + pose untuk satu video */
export class Kamera {
  private shotCache = new Map<number, Shot[]>();
  readonly aspek: number;
  constructor(private dunia: Dunia, readonly format: Format) {
    this.aspek = format === "short" ? 9 / 16 : 16 / 9;
  }

  // ---------- subjek ----------
  private subjek(c: KonteksAdegan, id: string, f: number): Subjek | null {
    if (c.r.awal[id]) {
      const k = this.dunia.robot(c, id, f);
      const u = ukuranRobot(k);
      const info = adaRobot(id) ? cariRobot(id) : null;
      // robot yang sedang masuk/keluar layar (di luar batas, mis. di balik pintu) tidak dikejar kamera:
      // sasaran dijepit ke tepi batas, jadi kamera tetap di dalam ruangan/set dan tidak menembus dinding
      const bt = c.r.latar?.batas;
      const bx = bt ? jepit(k.pos[0], bt[0], bt[2]) : k.pos[0], bz = bt ? jepit(k.pos[2], bt[1], bt[3]) : k.pos[2];
      return { base: [bx, u.bawah, bz], mata: u.mata, atas: u.atas, bawah: u.bawah, yaw: k.yaw, wajah: info?.ukuranWajah[1] ?? 0.2, tebal: (info?.radius ?? 0.3) * 0.7, lebar: info?.radius ?? 0.3, terbang: info?.gerak === "terbang", robot: true };
    }
    const prop = this.dunia.properti(c, f).find((p) => p.id === id);
    if (prop) {
      let pos = prop.pos;
      if (prop.dipegang && c.r.awal[prop.dipegang]) {
        const k = this.dunia.robot(c, prop.dipegang, f);
        const u = ukuranRobot(k);
        pos = [k.pos[0] + Math.sin(k.yaw) * 0.4, Math.min(u.mata, u.bawah + 0.6), k.pos[2] + Math.cos(k.yaw) * 0.4];
      }
      return { base: [pos[0], pos[1], pos[2]], mata: pos[1] + 0.12, atas: pos[1] + 0.3, bawah: pos[1], yaw: c.r.depan, wajah: 0.15, tebal: 0.1, lebar: 0.15, terbang: false, titik: [pos[0], pos[1] + 0.1, pos[2]], robot: false };
    }
    const t = c.r.latar?.titik[id];
    if (t) {
      const y = t.y ?? 0;
      return { base: [t.pos[0], y, t.pos[1]], mata: y + 0.8, atas: y + 1.4, bawah: y, yaw: c.r.depan, wajah: 0.3, tebal: 0, lebar: 0.3, terbang: false, robot: false };
    }
    return null;
  }

  private tampak(c: KonteksAdegan, f: number) {
    return Object.keys(c.r.awal).filter((id) => this.dunia.gerak(c, id, f).tampak);
  }

  // ---------- sutradara ----------
  shot(a: number): Shot[] {
    const ada = this.shotCache.get(a);
    if (ada) return ada;
    const c = this.dunia.konteks(a);
    const ja = c.ja;
    const hasil: Shot[] = [];
    const twoShotSudah = new Set<string>();
    let giliran = 0, hitungKelompok = 0, hitungHost = 0;
    const baru = (f0: number, f1: number, preset: PresetKamera, on: string[], alasan: string, ke?: string, extra: Partial<Shot> = {}): Shot => ({
      f0, f1, preset, on, ke, az: 0, dorong: DORONG[preset], luncur: 0, getar: [], alasan, ...extra,
    });
    const akhirAdegan = ja.mulai + ja.panjang;
    // shot pembuka
    if (ja.buka > 0 || !ja.segmen.length) {
      const f1 = ja.segmen[0]?.mulai ?? akhirAdegan;
      const on = this.tampak(c, f1);
      const p: PresetKamera = c.adg.kamera === "drone" || c.adg.kamera === "orbit" || c.adg.kamera === "wide" ? c.adg.kamera : ja.buka >= 1.2 * FPS ? "estab" : "wide";
      hasil.push(baru(ja.mulai, f1, p, on.length ? on : Object.keys(c.r.awal), "pembuka adegan"));
    }
    ja.segmen.forEach((s, i) => {
      const b = c.adg.baris[s.baris];
      const f1 = i + 1 < ja.segmen.length ? ja.segmen[i + 1].mulai : akhirAdegan;
      const sebelum = hasil[hasil.length - 1];
      const tampak = this.tampak(c, s.mulai + 2);
      const teks = teksUcapan(b.teks);
      let pilih: Shot | "lanjut";
      if (b.kamera) {
        const k: KameraRinci = typeof b.kamera === "string" ? { preset: b.kamera } : b.kamera;
        const on = k.on ? (Array.isArray(k.on) ? k.on : [k.on]) : b.narasi && b.lihat ? (Array.isArray(b.lihat) ? b.lihat : [b.lihat]) : [b.tokoh];
        pilih = baru(s.mulai, f1, k.preset, on, "ditulis di naskah", k.ke ?? (b.ke !== "kamera" ? b.ke : undefined), {
          jarak: k.jarak, tinggi: k.tinggi, dorong: k.dorong ?? DORONG[k.preset], luncur: Math.round((k.luncur ?? 0) * FPS),
          sudutTetap: k.sudut !== undefined ? rad(k.sudut) : undefined,
        });
      } else pilih = this.pilihOtomatis(c, b, s.mulai, f1, s.lamaBicara, tampak, sebelum, twoShotSudah, { giliran: () => giliran++, kelompok: () => hitungKelompok++, host: () => hitungHost++ }, baru);
      if (pilih === "lanjut" && sebelum) {
        sebelum.f1 = f1;
      } else if (pilih !== "lanjut") {
        // jangan dua shot identik berturut-turut
        if (sebelum && sebelum.preset === pilih.preset && sebelum.on.join() === pilih.on.join() && !b.kamera && pilih.preset === "follow") {
          // gerak lanjutan: two-shot bersama robot yang dituju, atau follow dari sisi lain
          const tujuan = this.tujuanGerak(c, pilih.on[0], pilih.f0, pilih.f1);
          if (tujuan) Object.assign(pilih, { preset: "twoShot", on: [pilih.on[0], tujuan], dorong: DORONG.twoShot, alasan: `${pilih.alasan} (two-shot ke ${tujuan})` });
          else Object.assign(pilih, { balik: true, alasan: `${pilih.alasan} (sisi lain)` });
        } else if (sebelum && sebelum.preset === pilih.preset && sebelum.on.join() === pilih.on.join() && !b.kamera) {
          const ganti: Partial<Record<PresetKamera, PresetKamera>> = { medium: "close", close: "medium", wide: "full", full: "medium", twoShot: "ots", ots: "medium" };
          if (ganti[pilih.preset]) {
            pilih.preset = ganti[pilih.preset]!;
            pilih.dorong = DORONG[pilih.preset];
            if (pilih.preset === "ots" && !pilih.ke) pilih.ke = pilih.on[1];
            pilih.on = pilih.preset === "ots" || pilih.preset === "full" || pilih.preset === "medium" || pilih.preset === "close" ? [pilih.on[0]] : pilih.on;
          } else {
            sebelum.f1 = f1;
            pilih = "lanjut";
          }
        }
        if (pilih !== "lanjut") {
          // cutaway reaksi di akhir baris panjang
          const reaksi = Object.keys(b.reaksi ?? {}).filter((id) => id !== b.tokoh && tampak.includes(id));
          if (reaksi.length && s.lamaBicara > 3.5 * FPS && !b.kamera) {
            const potong = s.mulai + s.lamaBicara - Math.round(1.1 * FPS);
            hasil.push({ ...pilih, f1: potong });
            hasil.push(baru(potong, f1, "close", [reaksi[0]], `reaksi ${reaksi[0]}`));
          } else hasil.push(pilih);
        }
      }
      if (b.getar) hasil[hasil.length - 1].getar.push({ f: s.mulai, kuat: b.getar });
    });
    // shot yang terlalu pendek (< 0,7 dtk) digabung ke shot sebelumnya
    const rapi: Shot[] = [];
    for (const sh of hasil) {
      const p = rapi[rapi.length - 1];
      if (p && sh.f1 - sh.f0 < 0.7 * FPS && sh.alasan !== "ditulis di naskah") { p.f1 = sh.f1; p.getar.push(...sh.getar); }
      else rapi.push(sh);
    }
    rapi.forEach((sh, i) => this.tentukanSudut(c, sh, i));
    this.shotCache.set(a, rapi);
    return rapi;
  }

  /** robot yang dituju gerak subjek dalam rentang frame (paling dekat dengan ujung jalur) */
  private tujuanGerak(c: KonteksAdegan, id: string, f0: number, f1: number) {
    const g = c.r.gerak.find((x) => x.robot === id && x.f0 < f1 && x.f1 > f0 && x.total > 0.3);
    if (!g) return undefined;
    const u = g.jalur[g.jalur.length - 1];
    let terbaik: string | undefined, min = 1.8;
    for (const lain of Object.keys(c.r.awal)) {
      if (lain === id) continue;
      const q = this.dunia.gerak(c, lain, g.f1);
      if (!q.tampak) continue;
      const d = Math.hypot(q.pos[0] - u[0], q.pos[2] - u[2]);
      if (d < min) { min = d; terbaik = lain; }
    }
    return terbaik;
  }

  private pilihOtomatis(
    c: KonteksAdegan, b: BarisDialog, f0: number, f1: number, lamaBicara: number, tampak: string[], sebelum: Shot | undefined,
    twoShotSudah: Set<string>, hitung: { giliran: () => number; kelompok: () => number; host: () => number },
    baru: (f0: number, f1: number, preset: PresetKamera, on: string[], alasan: string, ke?: string, extra?: Partial<Shot>) => Shot,
  ): Shot | "lanjut" {
    const S = b.tokoh;
    const teks = teksUcapan(b.teks);
    if (sebelum && f1 - f0 < 1.1 * FPS && sebelum.on.includes(S) && teks) return "lanjut";
    const bergerak = (id: string) => c.r.gerak.some((g) => g.robot === id && g.f0 < f1 && g.f1 > f0 && g.total > 0.3 && g.jenis !== "lompat");
    if (b.narasi) {
      const on = b.lihat ? (Array.isArray(b.lihat) ? b.lihat : [b.lihat]) : tampak.length ? tampak : Object.keys(c.r.awal);
      if (on.some((id) => c.r.awal[id] && bergerak(id))) return baru(f0, f1, "follow", [on[0]], "narasi, subjek bergerak");
      return baru(f0, f1, on.length > 1 ? "wide" : "medium", on, "narasi");
    }
    if (!teks) {
      const daftar = !b.aksi ? [] : Array.isArray(b.aksi) ? b.aksi : [b.aksi];
      const a0 = daftar[0];
      const pelaku = a0?.oleh ?? S;
      if (a0 && (a0.jenis === "masuk" || a0.jenis === "keluar")) return baru(f0, f1, "wide", [...new Set([pelaku, ...tampak])], `${pelaku} ${a0.jenis}`);
      if (a0 && GERAK.has(a0.jenis)) return baru(f0, f1, "follow", [pelaku], `${pelaku} ${a0.jenis}`);
      if (a0 && a0.jenis === "ubah-mode") return baru(f0, f1, "lowHero", [pelaku], "Tawi berubah mode");
      if (a0 && (a0.jenis === "pencet" || a0.jenis === "ambil") && a0.properti) return baru(f0, f1, "full", [pelaku], `${pelaku} ${a0.jenis} ${a0.properti}`);
      return baru(f0, f1, a0 && (a0.jenis === "jatuh" || a0.jenis === "lompat") ? "full" : "medium", [pelaku], a0 ? `${pelaku} ${a0.jenis}` : "jeda");
    }
    if (bergerak(S) && lamaBicara > 0) return baru(f0, f1, "follow", [S], "bicara sambil bergerak");
    const penting = (b.ekspresi && PENTING.has(b.ekspresi)) || /!\s*$/.test(teks) || /\?!|!\?/.test(teks);
    if (b.ke === "kamera") {
      const n = hitung.host();
      return baru(f0, f1, penting || n % 3 === 2 ? "close" : "medium", [S], "bicara ke penonton", undefined, { frontal: true });
    }
    const L = b.ke && c.r.awal[b.ke] && tampak.includes(b.ke) ? b.ke : undefined;
    if (L) {
      const kunci = [S, L].sort().join("+");
      if (!twoShotSudah.has(kunci)) {
        twoShotSudah.add(kunci);
        return baru(f0, f1, "twoShot", [S, L], "awal percakapan");
      }
      if (penting) return baru(f0, f1, "close", [S], "baris penting");
      return hitung.giliran() % 2 === 0 ? baru(f0, f1, "ots", [S], "bergantian (OTS)", L) : baru(f0, f1, "medium", [S], "bergantian", L);
    }
    if (tampak.length >= 3 && hitung.kelompok() % 3 === 2) return baru(f0, f1, "wide", tampak, "kelompok");
    return baru(f0, f1, penting ? "close" : "medium", [S], penting ? "baris penting" : "pembicara");
  }

  /** pilih azimut kamera: sisi depan garis percakapan, dalam rentang sudut latar, tidak terhalang */
  private tentukanSudut(c: KonteksAdegan, sh: Shot, indeks: number) {
    const depan = c.r.depan;
    const [smin, smax] = (c.r.latar?.sudut ?? [-80, 80]).map(rad);
    const jepitAz = (az: number) => depan + jepit(bungkus(az - depan), smin, smax);
    const f = sh.f0 + 1;
    const A = this.subjek(c, sh.on[0], f);
    if (!A) { sh.az = depan; return; }
    let az: number;
    const sisi = indeks % 2 ? 1 : -1;
    if (sh.sudutTetap !== undefined) az = depan + sh.sudutTetap;
    else {
      switch (sh.preset) {
        case "twoShot": {
          const B = this.subjek(c, sh.on[1] ?? sh.on[0], f) ?? A;
          const garis = yawKe(A.base, B.base);
          const k1 = garis + Math.PI / 2, k2 = garis - Math.PI / 2;
          az = Math.abs(bungkus(k1 - depan)) < Math.abs(bungkus(k2 - depan)) ? k1 : k2;
          break;
        }
        case "medium":
        case "close":
        case "full":
        case "lowHero": {
          if (!A.robot) { az = depan + sisi * rad(15); break; }
          // bicara ke penonton: robot menghadap kamera depan, kamera tepat di depannya
          if (sh.frontal) { az = depan + sisi * rad(4); break; }
          // 3/4 depan robot, condong ke sisi depan garis percakapan
          const L = sh.ke ? this.subjek(c, sh.ke, f) : null;
          let geser = rad(sh.preset === "close" ? 14 : 22) * sisi;
          if (L) {
            const garis = yawKe(A.base, L.base);
            const sisiDepan = Math.sign(bungkus(depan - garis)) || 1;
            geser = rad(sh.preset === "close" ? 28 : 38) * sisiDepan;
            az = garis + geser;
          } else {
            const tenang = this.subjek(c, sh.on[0], Math.min(sh.f1 - 1, sh.f0 + 20)) ?? A;
            az = tenang.yaw + geser;
          }
          break;
        }
        case "ots":
          az = depan; // posisi dihitung dari geometri bahu
          break;
        case "follow": {
          // dari samping arah gerak (sisi yang menghadap depan latar), condong ke depan robot supaya wajahnya
          // terlihat dan ke depan latar; bila robot berjalan menjauhi depan, jepitAz membatasinya ke samping
          const g = c.r.gerak.find((x) => x.robot === sh.on[0] && x.f1 > sh.f0 && x.total > 0.3);
          const arah = g ? yawKe(g.jalur[0], g.jalur[g.jalur.length - 1]) : A.yaw;
          const k1 = arah + Math.PI / 2, k2 = arah - Math.PI / 2;
          const dekat = Math.abs(bungkus(k1 - depan)) < Math.abs(bungkus(k2 - depan)) ? k1 : k2;
          const samping = sh.balik ? (dekat === k1 ? k2 : k1) : dekat;
          const w = [0.5, 0.3, 0.2];
          az = Math.atan2(Math.sin(samping) * w[0] + Math.sin(arah) * w[1] + Math.sin(depan) * w[2], Math.cos(samping) * w[0] + Math.cos(arah) * w[1] + Math.cos(depan) * w[2]);
          break;
        }
        default:
          az = depan + sisi * rad(sh.preset === "estab" || sh.preset === "drone" ? 18 : 12);
      }
    }
    // subjek lewat pintu (masuk/keluar): kamera di dalam ruangan menghadap pintu, supaya pintu terlihat membuka
    // dan kamera tidak menyusur dinding dari samping
    const pintu = c.r.latar?.pintu, bt = c.r.latar?.batas;
    if (pintu && bt && sh.sudutTetap === undefined && c.r.awal[sh.on[0]] && sh.preset !== "twoShot" && sh.preset !== "ots") {
      const dekat = [0.02, 0.2, 0.4, 0.6, 0.8, 0.98].map((u) => Math.round(sh.f0 + (sh.f1 - sh.f0) * u)).some((fu) => {
        const g = this.dunia.gerak(c, sh.on[0], fu);
        return g.tampak && Math.hypot(g.pos[0] - pintu.pos[0], g.pos[2] - pintu.pos[1]) < 2.2;
      });
      if (dekat) {
        const nx = jepit(pintu.pos[0], bt[0], bt[2]) - pintu.pos[0], nz = jepit(pintu.pos[1], bt[1], bt[3]) - pintu.pos[1];
        const normal = Math.atan2(nx, nz);
        az = Math.atan2(Math.sin(normal) * 0.75 + Math.sin(depan) * 0.25, Math.cos(normal) * 0.75 + Math.cos(depan) * 0.25);
      }
    }
    az = jepitAz(az);
    // hindari halangan (latar dan robot lain): coba geser ±20°, ±40°, ±60°
    const kecuali = [...sh.on, ...(sh.preset === "ots" && sh.ke ? [sh.ke] : [])];
    // follow: kamera bergerak sepanjang shot, jadi uji juga ujung-ujungnya (robot yang berjalan ke pintu/dinding)
    const uji = sh.preset === "follow" ? [0.02, 0.35, 0.65, 0.95].map((u) => Math.round(sh.f0 + (sh.f1 - sh.f0) * u)) : [sh.f0 + 1, Math.round((sh.f0 + sh.f1) / 2)];
    const coba = [0, 20, -20, 40, -40, 60, -60, 80, -80, 100, -100].map((d) => jepitAz(az + rad(d)));
    // nilai tiap sudut (kecil = baik): garis pandang tertutup benda = 100, kamera menempel/di balik dinding
    // (harus dijepit > 0,35 m) = 10 per meter, robot lain di latar depan = 1. Sudut pertama bernilai 0 langsung dipakai.
    let terbaik = az, nilaiMin = Infinity;
    for (const z of coba) {
      sh.az = z;
      let nilai = 0;
      for (const fu of uji) {
        const p = this.poseDasar(c, sh, fu);
        const h = this.terhalang(c, p, fu, kecuali, TUNGGAL.has(sh.preset) ? 0.95 : 0.5);
        const j = p.dijepit ?? 0;
        nilai = Math.max(nilai, (h === 2 ? 100 : h === 1 ? 1 : 0) + (j > 0.35 ? 10 * j : 0));
      }
      if (nilai === 0) return;
      if (nilai < nilaiMin) { nilaiMin = nilai; terbaik = z; }
    }
    sh.az = terbaik;
  }

  /** kotak robot lain yang tampak (bukan subjek shot) */
  private kotakRobot(c: KonteksAdegan, f: number, kecuali: string[]) {
    const hasil: { min: V3; max: V3 }[] = [];
    for (const id of Object.keys(c.r.awal)) {
      if (kecuali.includes(id) || !this.dunia.gerak(c, id, f).tampak) continue;
      const k = this.dunia.robot(c, id, f);
      const u = ukuranRobot(k);
      const r = adaRobot(id) ? cariRobot(id).radius : 0.3;
      hasil.push({ min: [k.pos[0] - r, u.bawah, k.pos[2] - r], max: [k.pos[0] + r, u.atas, k.pos[2] + r] });
    }
    return hasil;
  }

  /** garis pandang tertutup (latar/robot), atau robot lain di latar depan masuk bingkai
   *  (lebih dekat ke kamera dari `batasDepan` × jarak subjek; shot kelompok hanya menolak yang sangat dekat) */
  private terhalang(c: KonteksAdegan, p: PoseKamera, f: number, kecuali: string[], batasDepan: number): 0 | 1 | 2 {
    const dari = p.pos, ke = p.look;
    const robot = this.kotakRobot(c, f, kecuali);
    const jarakSubjek = Math.hypot(ke[0] - dari[0], ke[1] - dari[1], ke[2] - dari[2]);
    const tv = Math.tan(rad(p.fov) / 2);
    let depan: 0 | 1 = 0;
    for (const h of robot) {
      const pusat: V3 = [(h.min[0] + h.max[0]) / 2, (h.min[1] + h.max[1]) / 2, (h.min[2] + h.max[2]) / 2];
      const jarak = Math.hypot(pusat[0] - dari[0], pusat[1] - dari[1], pusat[2] - dari[2]);
      if (jarak > batasDepan * jarakSubjek) continue;
      const b = diBingkai(p, pusat, this.aspek);
      if (!b.dalam) continue;
      const ex = (h.max[0] - h.min[0]) / 2 / (jarak * tv * this.aspek), ey = (h.max[1] - h.min[1]) / 2 / (jarak * tv);
      if (Math.abs(b.x) - ex < 0.97 && Math.abs(b.y) - ey < 0.97) { depan = 1; break; }
    }
    for (const h of [...(c.r.latar?.penghalang ?? []), ...robot]) {
      // uji beberapa titik di sepanjang garis pandang (tidak termasuk ujung subjek)
      for (let i = 1; i < 12; i++) {
        const t = i / 12 * 0.9;
        const x = dari[0] + (ke[0] - dari[0]) * t, y = dari[1] + (ke[1] - dari[1]) * t, z = dari[2] + (ke[2] - dari[2]) * t;
        if (x > h.min[0] && x < h.max[0] && y > h.min[1] && y < h.max[1] && z > h.min[2] && z < h.max[2]) return 2;
      }
    }
    return depan;
  }

  /** jarak supaya lebar `setengah` (m) muat di bingkai horizontal */
  private jarakMuat(setengah: number, fov: number) {
    return setengah / (Math.tan(rad(fov) / 2) * this.aspek);
  }

  /** pose shot tanpa dorong/getar/luncur */
  private poseDasar(c: KonteksAdegan, sh: Shot, f: number): PoseKamera {
    const fov = FOV[sh.preset];
    const tanV = Math.tan(rad(fov) / 2);
    const subj = sh.on.map((id) => this.subjek(c, id, f)).filter((x): x is Subjek => !!x);
    if (!subj.length) {
      const look: V3 = [0, 0.8, 0];
      return { pos: [Math.sin(sh.az) * 8, 3, Math.cos(sh.az) * 8], look, fov, roll: 0, dof: 0, focus: look };
    }
    const A = subj[0];
    const h = Math.max(0.3, A.atas - A.bawah);
    const keluar = (look: V3, d: number, camY: number): PoseKamera => {
      const mentah: V3 = [look[0] + Math.sin(sh.az) * d, camY, look[2] + Math.cos(sh.az) * d];
      const pos = this.amankan(c, mentah);
      const dijepit = Math.hypot(pos[0] - mentah[0], pos[2] - mentah[2]);
      return { pos, look, fov, roll: 0, dof: 0, focus: A.titik ?? [A.base[0], A.mata, A.base[2]], dijepit };
    };
    const kelompok = () => {
      const cx = subj.reduce((s, x) => s + x.base[0], 0) / subj.length, cz = subj.reduce((s, x) => s + x.base[2], 0) / subj.length;
      const rx = Math.cos(sh.az), rz = -Math.sin(sh.az);
      let setengah = 0, atas = 0, bawah = Infinity;
      for (const s of subj) {
        setengah = Math.max(setengah, Math.abs((s.base[0] - cx) * rx + (s.base[2] - cz) * rz) + s.lebar + 0.2);
        atas = Math.max(atas, s.atas);
        bawah = Math.min(bawah, s.bawah);
      }
      return { cx, cz, setengah, atas, bawah };
    };
    switch (sh.preset) {
      case "close": {
        const H = tinggiClose(A);
        const look: V3 = [A.base[0], A.mata - 0.04 * H, A.base[2]];
        return keluar(look, sh.jarak ?? Math.max(H / (2 * tanV), this.jarakMuat(0.6 * A.lebar, fov)) + A.tebal, A.mata + 0.02);
      }
      case "medium": {
        const H = tinggiMedium(h);
        const look: V3 = [A.base[0], A.mata - 0.12 * H, A.base[2]];
        return keluar(look, sh.jarak ?? Math.max(H / (2 * tanV), this.jarakMuat(0.75 * A.lebar + 0.1, fov)) + A.tebal, A.mata + 0.04 * H + (sh.tinggi ?? 0));
      }
      case "full":
      case "follow": {
        const H = tinggiFull(h);
        const look: V3 = [A.base[0], A.bawah + 0.5 * h, A.base[2]];
        const d = (sh.jarak ?? Math.max(H / (2 * tanV), this.jarakMuat(A.lebar + 0.25, fov)) + A.tebal) * (sh.preset === "follow" ? 1.15 : 1);
        return keluar(look, d, look[1] + 0.12 * H + (sh.tinggi ?? 0));
      }
      case "insert": {
        const p = A.titik ?? [A.base[0], A.bawah + 0.1, A.base[2]];
        return keluar(p, sh.jarak ?? 0.45 / (2 * tanV), p[1] + 0.22);
      }
      case "lowHero": {
        const H = 1.35 * h + 0.2;
        const look: V3 = [A.base[0], A.bawah + 0.62 * h, A.base[2]];
        return keluar(look, sh.jarak ?? H / (2 * tanV) + A.tebal, A.bawah + 0.1);
      }
      case "highDown": {
        const look: V3 = [A.base[0], A.bawah + 0.3 * h, A.base[2]];
        return keluar(look, sh.jarak ?? 0.9 * h + 0.9, A.atas + Math.max(1.6, 1.3 * h));
      }
      case "twoShot":
      case "wide":
      case "orbit":
      case "estab":
      case "drone": {
        const g = kelompok();
        const tinggiG = Math.max(0.6, g.atas - g.bawah);
        if (sh.preset === "twoShot") {
          const look: V3 = [g.cx, g.bawah + 0.55 * tinggiG, g.cz];
          const H = Math.max(1.0, 1.45 * tinggiG);
          const d = sh.jarak ?? Math.max(H / (2 * tanV), this.jarakMuat(g.setengah, fov) * 1.15);
          const mataRata = subj.reduce((s, x) => s + x.mata, 0) / subj.length;
          return keluar(look, d, mataRata + 0.05);
        }
        const look: V3 = [g.cx, g.bawah + 0.42 * tinggiG, g.cz];
        const H = Math.max(sh.preset === "wide" || sh.preset === "orbit" ? 2.4 : 5, 1.8 * tinggiG);
        let d = sh.jarak ?? Math.max(H / (2 * tanV), this.jarakMuat(g.setengah, fov) * 1.12);
        let camY = look[1] + (sh.preset === "estab" ? Math.max(2.6, 0.5 * d) : sh.preset === "drone" ? Math.max(4, 0.8 * d) : 0.32 * H);
        if (sh.preset === "estab") d = Math.max(d, 9);
        if (sh.preset === "drone") d = Math.max(d, 11);
        if (sh.tinggi !== undefined) camY = g.bawah + sh.tinggi;
        return keluar(look, d, camY);
      }
      case "ots": {
        const B = sh.ke ? this.subjek(c, sh.ke, f) : null;
        const lookA: V3 = [A.base[0], A.mata - 0.05, A.base[2]];
        if (!B) return keluar(lookA, 1.6, A.mata);
        const dx = A.base[0] - B.base[0], dz = A.base[2] - B.base[2];
        const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
        const garis = Math.atan2(ux, uz);
        const sisi = Math.sign(bungkus(c.r.depan - garis)) || 1;
        // lawan bicara melayang tinggi atau jauh beda tinggi: bahunya tidak bisa jadi bingkai -> medium dari arahnya
        if (B.terbang || Math.abs(B.mata - A.mata) > 0.9) {
          const H = tinggiMedium(h);
          const look: V3 = [A.base[0], A.mata - 0.12 * H, A.base[2]];
          const d = Math.max(H / (2 * tanV), this.jarakMuat(0.75 * A.lebar + 0.1, fov)) + A.tebal;
          const az = garis + Math.PI + sisi * rad(-30);
          const pos = this.amankan(c, [look[0] + Math.sin(az) * d, A.mata + 0.04 * H, look[2] + Math.cos(az) * d]);
          return { pos, look, fov, roll: 0, dof: 0, focus: lookA };
        }
        const mundur = B.tebal + 0.35 + 0.25 * Math.max(0.6, B.atas - B.bawah);
        const geser = B.tebal * 1.15 + 0.12;
        const px = -uz * sisi, pz = ux * sisi;
        const y = jepit(B.mata + 0.05, A.mata - 0.15, A.mata + 0.5);
        let pos: V3 = [B.base[0] - ux * mundur + px * geser, y, B.base[2] - uz * mundur + pz * geser];
        pos = this.amankan(c, pos);
        return { pos, look: lookA, fov, roll: 0, dof: 0, focus: lookA };
      }
      case "pov": {
        const B = sh.ke ? this.subjek(c, sh.ke, f) : null;
        const lookA: V3 = [A.base[0], A.mata, A.base[2]];
        if (!B) return keluar(lookA, 1.4, A.mata);
        const u = yawKe(B.base, A.base);
        const pos: V3 = [B.base[0] + Math.sin(u) * 0.15, B.mata, B.base[2] + Math.cos(u) * 0.15];
        return { pos, look: lookA, fov, roll: 0, dof: 0, focus: lookA };
      }
    }
    return keluar([A.base[0], A.mata, A.base[2]], 3, A.mata);
  }

  /** kamera tetap di daerah aman latar (dan di bawah atap interior) */
  private amankan(c: KonteksAdegan, p: V3): V3 {
    const k = c.r.latar?.kameraAman;
    let [x, y, z] = p;
    if (k) {
      x = jepit(x, k.min[0], k.max[0]);
      y = jepit(y, k.min[1], k.max[1]);
      z = jepit(z, k.min[2], k.max[2]);
    }
    if (c.r.latar?.atap) y = Math.min(y, c.r.latar.atap - 0.3);
    return [x, Math.max(0.08, y), z];
  }

  /** shot aktif pada frame f */
  shotPada(a: number, f: number) {
    const daftar = this.shot(a);
    let i = 0;
    for (let k = 0; k < daftar.length; k++) if (daftar[k].f0 <= f) i = k;
    return { shot: daftar[i], i, daftar };
  }

  /** pose kamera lengkap pada frame f (dorong pelan, getar, luncur) */
  pose(a: number, f: number): PoseKamera {
    const c = this.dunia.konteks(a);
    const { shot: sh, i, daftar } = this.shotPada(a, f);
    const p = this.poseShot(c, sh, f);
    if (sh.luncur > 0 && i > 0 && f - sh.f0 < sh.luncur) {
      const q = this.poseShot(c, daftar[i - 1], f);
      const t = halus((f - sh.f0) / sh.luncur);
      const l = (u: V3, v: V3): V3 => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t];
      return { pos: l(q.pos, p.pos), look: l(q.look, p.look), fov: q.fov + (p.fov - q.fov) * t, roll: q.roll + (p.roll - q.roll) * t, dof: p.dof, focus: l(q.focus, p.focus) };
    }
    return p;
  }

  private poseShot(c: KonteksAdegan, sh: Shot, f: number): PoseKamera {
    // posisi kamera dikunci di awal shot (kecuali follow/orbit/drone), pandangan mengikuti subjek
    const ikut = sh.preset === "follow" || sh.preset === "pov" || sh.preset === "ots";
    const awal = this.poseDasar(c, sh, ikut ? f : sh.f0 + 1);
    const kini = ikut ? awal : this.poseDasar(c, sh, f);
    const look = kini.look;
    let pos = awal.pos;
    if (sh.preset === "orbit" || sh.preset === "drone") {
      const t = (f - sh.f0) / FPS;
      const putar = sh.preset === "orbit" ? t * 0.1 : t * 0.025;
      const dx = pos[0] - look[0], dz = pos[2] - look[2];
      const cs = Math.cos(putar), sn = Math.sin(putar);
      pos = [look[0] + dx * cs + dz * sn, pos[1] + (sh.preset === "drone" ? -t * 0.05 : 0), look[2] - dx * sn + dz * cs];
    }
    // dorong pelan: kamera mendekati titik pandang
    const x = Math.max(0, f - sh.f0);
    let s = typeof sh.dorong === "number" ? sh.dorong * x : 0.002 * x;
    if (sh.dorong === "punch") for (let i = 0; i < Math.min(x, 24); i++) s += 0.0035 * jepit(Math.min((i + 0.5) / 6, (24 - i - 0.5) / 6));
    const k = Math.exp(-BATAS_DORONG * (1 - Math.exp(-s / BATAS_DORONG)));
    pos = [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k];
    // getar (benturan): roll bolak-balik yang meluruh
    let roll = kini.roll;
    for (const g of sh.getar) {
      const d = f - g.f;
      if (d >= 0 && d < 10) roll += g.kuat * (1 - d / 10) ** 2 * (d % 2 ? -1 : 1) * 0.02;
    }
    return { ...kini, pos, look, roll };
  }
}

/** di mana titik dunia jatuh di bingkai: x,y -1..1 bila di dalam (untuk cek "subjek terpotong") */
export const diBingkai = (c: PoseKamera, w: V3, aspek: number) => {
  const n = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const F = n([c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]]);
  const R = n([-F[2], 0, F[0]]);
  const U: V3 = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
  const d: V3 = [w[0] - c.pos[0], w[1] - c.pos[1], w[2] - c.pos[2]];
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = dot(d, F), ty = Math.tan(rad(c.fov) / 2);
  return { x: dot(d, R) / (z * ty * aspek), y: dot(d, U) / (z * ty), dalam: z > 0.05 };
};

export type { KeadaanRobot };
