// Dekorasi dunia tanpa manusia, dipakai semua latar: rumput yang menembus retakan, retakan, sulur menjuntai,
// lumut, mobil berkarat, tiang lampu lalu lintas mati (kerabat Sema), kabel kendur, panel piktogram tanpa teks,
// dan culling "rumah boneka" untuk interior (dinding/atap yang membelakangi kamera disembunyikan).
import * as THREE from "three";
import { Batch, boxC, col, cyl, flat, mat4, rod, sphere, type V3 } from "../../panggung/bahan";
import { off } from "../../panggung/kit/sets/furniture";
import { rng } from "../../mesin/acak";

const HIJAU_RUMPUT = ["#7aa84a", "#6a9c3e", "#8cb456", "#5f8f3a"];
type Area = [number, number, number, number];
const diKotak = (x: number, z: number, k: Area) => x > k[0] && x < k[2] && z > k[1] && z < k[3];

/** satu rumpun rumput (3 bilah) di (x, z) */
export const rumpun = (b: Batch, x: number, z: number, h: number, r: () => number, y = 0) => {
  const m = col(HIJAU_RUMPUT[Math.floor(r() * HIJAU_RUMPUT.length)]);
  for (let j = 0; j < 3; j++) {
    const a = r() * Math.PI * 2, d = 0.03 + r() * 0.05, hh = h * (0.7 + 0.5 * r());
    b.add(new THREE.ConeGeometry(0.022 + r() * 0.014, hh, 3).translate(0, hh / 2, 0), m, mat4([x + Math.cos(a) * d, y, z + Math.sin(a) * d], r() * 3, [1, 1, 1], (r() - 0.5) * 0.6, (r() - 0.5) * 0.6));
  }
};

/** rumput tersebar di area [x0, z0, x1, z1], kecuali kotak-kotak `kecuali` */
export const rumput = (b: Batch, area: Area, n: number, seed: number, kecuali: Area[] = [], tinggi = 0.22) => {
  const r = rng(seed);
  for (let i = 0, coba = 0; i < n && coba < n * 12; coba++) {
    const x = area[0] + r() * (area[2] - area[0]), z = area[1] + r() * (area[3] - area[1]);
    if (kecuali.some((k) => diKotak(x, z, k))) continue;
    i++;
    rumpun(b, x, z, tinggi * (0.5 + r()), r);
  }
};

/** retak zigzag di lantai dari a ke c; rumput kecil tumbuh di sepanjang retak */
export const retak = (b: Batch, a: [number, number], c: [number, number], seed: number, y = 0.006) => {
  const r = rng(seed);
  const n = 6;
  let px = a[0], pz = a[1];
  for (let i = 1; i <= n; i++) {
    const t = i / n, akhir = i === n;
    const x = a[0] + (c[0] - a[0]) * t + (akhir ? 0 : (r() - 0.5) * 0.45);
    const z = a[1] + (c[1] - a[1]) * t + (akhir ? 0 : (r() - 0.5) * 0.45);
    const L = Math.hypot(x - px, z - pz);
    flat(b, [(x + px) / 2, y, (z + pz) / 2], 0.045, L + 0.03, col("#45413a"), Math.atan2(x - px, z - pz));
    if (r() > 0.35) rumpun(b, (x + px) / 2, (z + pz) / 2, 0.12 + r() * 0.12, r);
    px = x;
    pz = z;
  }
};

/** sulur menjuntai dari titik `atas` sepanjang `panjang` (daun bulat kecil berselang) */
export const sulur = (b: Batch, atas: V3, panjang: number, seed: number) => {
  const r = rng(seed);
  const daun = col(r() > 0.5 ? "#4f8f3a" : "#5c9a40"), batang = col("#5a6a2a");
  const n = Math.max(2, Math.round(panjang / 0.18));
  let p = atas;
  for (let i = 1; i <= n; i++) {
    const q: V3 = [atas[0] + Math.sin(i * 0.9 + seed) * 0.05, atas[1] - (panjang * i) / n, atas[2] + Math.cos(i * 1.3 + seed) * 0.03];
    rod(b, p, q, 0.008, batang, 4);
    sphere(b, q, 0.045 + r() * 0.03, daun, [1, 0.7, 0.6], 5);
    p = q;
  }
};

/** tirai sulur dari tepi atas (x0..x1 pada ketinggian y, bidang z) */
export const tiraiSulur = (b: Batch, x0: number, x1: number, y: number, z: number, n: number, seed: number, maks = 2.5) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) sulur(b, [x0 + ((x1 - x0) * (i + r())) / n, y, z], maks * (0.25 + 0.75 * r()), seed * 31 + i);
};

/** bercak lumut datar di permukaan */
export const lumut = (b: Batch, c: V3, w: number, d: number, seed: number) => {
  const r = rng(seed);
  for (let i = 0; i < 5; i++) {
    sphere(b, [c[0] + (r() - 0.5) * w, c[1], c[2] + (r() - 0.5) * d], 0.15 + r() * 0.25 * Math.min(w, d), col(i % 2 ? "#6f9a44" : "#5d8a3a"), [1.4, 0.12, 1.1], 6);
  }
};

/** mobil berkarat (panjang di sumbu x lokal): badan, kabin kaca gelap, ban kempis, karat, lampu pucat */
export const mobilRusak = (b: Batch, at: V3, ry: number, warna: string, seed: number) => {
  const r = rng(seed);
  const P = (x: number, y: number, z: number) => off(at, ry, x, y, z);
  boxC(b, P(0, 0.58, 0), [3.4, 0.56, 1.62], col(warna), ry);
  boxC(b, P(-0.15, 1.08, 0), [1.8, 0.46, 1.42], col("#26303a"), ry);
  boxC(b, P(-0.15, 1.33, 0), [1.72, 0.06, 1.44], col(warna), ry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10).rotateX(Math.PI / 2).scale(1, 0.82, 1), col("#1f2226"), mat4(P(sx * 1.1, 0.25, sz * 0.74), ry));
  }
  // karat, bumper, lampu
  for (let i = 0; i < 5; i++) boxC(b, P((r() - 0.5) * 3, 0.45 + r() * 0.3, (r() > 0.5 ? 1 : -1) * 0.815), [0.2 + r() * 0.4, 0.1 + r() * 0.15, 0.01], col("#8a4a24"), ry);
  for (const sx of [-1, 1]) {
    boxC(b, P(sx * 1.72, 0.4, 0), [0.08, 0.12, 1.6], col("#6a6f74"), ry);
    for (const sz of [-1, 1]) sphere(b, P(sx * 1.71, 0.66, sz * 0.55), 0.07, col("#e8e2c8"), [0.5, 1, 1], 6);
  }
};

/** tiang lampu lalu lintas mati dengan lengan menjulur `lengan` m ke arah ry (rumah lampu kuning pudar) */
export const lampuLaluLintas = (b: Batch, at: V3, ry: number, lengan = 2.2) => {
  const abu = col("#4a5258");
  cyl(b, at, 0.075, 4.2, abu, 8);
  const ujung = off(at, ry, 0, 4.0, lengan);
  rod(b, [at[0], at[1] + 4.0, at[2]], ujung, 0.045, abu, 6);
  const rumah = off(at, ry, 0, 3.45, lengan - 0.1);
  boxC(b, rumah, [0.34, 0.9, 0.28], col("#b39a3a"), ry);
  for (let i = -1; i <= 1; i++) {
    b.add(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 12).rotateX(Math.PI / 2), col("#22262a"), mat4(off(at, ry, 0, 3.45 + i * 0.27, lengan + 0.05), ry));
  }
  // rumah lampu kedua di tiang menghadap trotoar
  boxC(b, [at[0], at[1] + 2.6, at[2]], [0.3, 0.8, 0.26], col("#b39a3a"), ry + Math.PI / 2);
};

/** kabel kendur dari a ke c (kurva rantai sederhana) */
export const kabel = (b: Batch, a: V3, c: V3, kendur = 0.6) => {
  const m = col("#2a2c30");
  let p = a;
  for (let i = 1; i <= 10; i++) {
    const t = i / 10;
    const q: V3 = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - kendur * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t];
    rod(b, p, q, 0.012, m, 3);
    p = q;
  }
};

/** culling rumah boneka: grup dengan userData.cullN/cullP disembunyikan bila kamera di belakangnya */
export const cullRumahBoneka = (root: THREE.Object3D, kamera: THREE.Camera) => {
  const c = kamera.position;
  root.traverse((o) => {
    const n = o.userData.cullN as V3 | undefined, p = o.userData.cullP as V3 | undefined;
    if (!n || !p) return;
    o.visible = (c.x - p[0]) * n[0] + (c.y - p[1]) * n[1] + (c.z - p[2]) * n[2] >= 0;
  });
};

/** grup yang ikut culling rumah boneka (normal n menghadap ke dalam ruangan, p titik di bidangnya) */
export const grupCull = (root: THREE.Object3D, n: V3, p: V3) => {
  const g = new THREE.Group();
  g.userData.cullN = n;
  g.userData.cullP = p;
  root.add(g);
  return g;
};

/** bayangan semua mesh set (pemanggil memutuskan di akhir pembangunan) */
export const aturBayangan = (root: THREE.Object3D) => {
  root.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.isMesh && !(m.material as THREE.Material).transparent && !(m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
};
