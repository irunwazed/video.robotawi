// Preset cahaya Robotawi: waktu (fajar/siang/senja/malam) x cuaca (cerah/mendung/hujan/badai/kabut).
// Dasarnya preset dua-nada kit part1 (kit/core/lights.ts); arah matahari TETAP per waktu (bukan ikut kamera)
// supaya cahaya konsisten antar-potongan dalam satu adegan.
import { LIGHTS, LOOK, type LightPreset, type WorldLook } from "./kit/core/lights";
import type { GradeKey } from "./kit/core/grade";
import type { Cuaca, Waktu } from "../mesin/tipe";

type C3 = [number, number, number];
const mix3 = (a: C3, b: C3, t: number): C3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const abu = (c: C3, t: number): C3 => {
  const y = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  return mix3(c, [y, y, y], t);
};

const FAJAR: LightPreset = {
  ...LIGHTS.golden,
  lit: [1.42, 1.22, 1.08], shade: [0.3, 0.3, 0.48], lift: [0.05, 0.05, 0.12],
  top: "#4a4a86", hor: "#ffc6a6", fog: "#c8a8b8", fogNear: 35, fogFar: 300,
  sunCol: "#ffc8a0", sunI: 2.8, sky: "#d8c8f0", ground: "#8a7a80",
  grade: "golden", charAmb: 0.95, ptK: 1.1,
};
const LOOK_FAJAR: WorldLook = {
  ...LOOK.golden,
  sky: { c: ["#ffcaa6", "#e8a8b0", "#a890c4", "#6a6aa8", "#3e3e7a"], e: [0, 3, 8, 16, 30] },
  bounce: [0.03, 0.02, 0.02],
  sat: 1.05,
};

// malam: kunci bulan lebih redup dari preset kit (lembar latar: rumput masih seterang siang); lampu praktis lebih kuat
const MALAM: LightPreset = {
  ...LIGHTS.night_street,
  lit: [0.44, 0.52, 0.84], shade: [0.15, 0.17, 0.34], lift: [0.03, 0.04, 0.11],
  sunI: 1.6, hemiI: 0.38, ptK: 1.5,
};
/** interior: sebagian besar ruangan ada di bayangan matahari, jadi warna bayangannya terang dan hangat
 *  (preset interior_warm kit); seberapa jauh bergeser tergantung waktu */
const BAYANG_DALAM: C3 = [0.56, 0.47, 0.48], LIFT_DALAM: C3 = [0.06, 0.05, 0.06];
const KADAR_DALAM: Record<Waktu, number> = { fajar: 0.75, siang: 1, senja: 0.65, malam: 0.3 };

const DASAR: Record<Waktu, { L: LightPreset; K: WorldLook; grade: GradeKey; az: number; el: number; bintang: boolean }> = {
  fajar: { L: FAJAR, K: LOOK_FAJAR, grade: "golden", az: -58, el: 13, bintang: false },
  siang: { L: LIGHTS.day, K: LOOK.day, grade: "day", az: 38, el: 52, bintang: false },
  senja: { L: LIGHTS.dusk, K: LOOK.dusk, grade: "golden", az: 62, el: 14, bintang: false },
  malam: { L: MALAM, K: LOOK.night_street, grade: "night", az: 28, el: 42, bintang: true },
};

export type PresetCahaya = {
  L: LightPreset;
  K: WorldLook;
  grade: GradeKey;
  /** arah ke matahari (derajat): az dari +z ke +x, el dari cakrawala */
  az: number;
  el: number;
  bintang: boolean;
  /** hujan (partikel) 0..1 */
  hujan: number;
  /** kilat mungkin muncul */
  kilat: boolean;
};

export const presetCahaya = (waktu: Waktu = "siang", cuaca: Cuaca = "cerah", dalam = false): PresetCahaya => {
  const d = DASAR[waktu] ?? DASAR.siang;
  let L: LightPreset = { ...d.L };
  if (dalam) {
    const k = KADAR_DALAM[waktu] ?? 1;
    L = { ...L, shade: mix3(L.shade, BAYANG_DALAM, k), lift: mix3(L.lift, LIFT_DALAM, k), term: 0.22, fogNear: 60, fogFar: 400 };
  }
  let K: WorldLook = { ...d.K, sky: { ...d.K.sky } };
  let hujan = 0, kilat = false, bintang = d.bintang;
  if (cuaca === "mendung" || cuaca === "hujan" || cuaca === "badai") {
    const k = cuaca === "mendung" ? 0.45 : cuaca === "hujan" ? 0.62 : 0.8;
    L = {
      ...L,
      lit: mix3(abu(L.lit, k), L.shade, k * 0.45),
      sunI: L.sunI * (1 - k * 0.6),
      fogNear: L.fogNear * (1 - k * 0.5),
      fogFar: L.fogFar * (1 - k * 0.55),
      term: L.term + k * 0.25,
    };
    const langit = cuaca === "badai" ? ["#5a6e72", "#465a60", "#36484e", "#28383e", "#1c2a30"] : ["#b4bcc4", "#a0aab4", "#8c98a4", "#7a8694", "#6a7684"];
    K = { ...K, sky: { c: waktu === "malam" ? langit.map(() => "#1a2430") : langit, e: K.sky.e }, sat: K.sat * (1 - k * 0.3) };
    L = { ...L, fog: cuaca === "badai" ? "#3a4c52" : waktu === "malam" ? "#202a38" : "#a8b2bc", top: langit[4], hor: langit[0] };
    bintang = false;
    hujan = cuaca === "hujan" ? 0.6 : cuaca === "badai" ? 1 : 0;
    kilat = cuaca === "badai";
  } else if (cuaca === "kabut") {
    L = { ...L, fogNear: 4, fogFar: waktu === "malam" ? 40 : 55, fog: waktu === "malam" ? "#2a3448" : "#d4d8dc", sunI: L.sunI * 0.7, lit: mix3(L.lit, L.shade, 0.25) };
    K = { ...K, sky: { c: K.sky.c.map(() => L.fog), e: K.sky.e } };
    bintang = false;
  }
  return { L, K, grade: d.grade, az: d.az, el: d.el, bintang, hujan, kilat };
};

/** arah (vektor satuan) ke matahari untuk preset + arah depan latar (derajat) */
export const arahMatahari = (p: PresetCahaya, depan = 0): [number, number, number] => {
  const az = ((p.az + depan) * Math.PI) / 180, el = (p.el * Math.PI) / 180;
  return [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
};
