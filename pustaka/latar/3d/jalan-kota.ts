// JALAN KOTA: pertigaan kota yang ditelan rumput. Jalan A melintang (sumbu x, z -5.2..1.6), jalan B menuju kamera
// (x -3.4..3.4). Di seberang: deretan toko kosong (dua baris, celah gang di x -7.8..-5.4) dan menara berlumut di
// belakangnya. Mobil berkarat dengan pohon tumbuh menembus kabinnya, halte berkaca retak, zebra cross pudar,
// tiang lampu lalu lintas mati (kerabat Sema), tiang listrik berkabel kendur, lahan sudut yang jadi semak.
// Satu lampu jalan tenaga surya masih hidup dan berkedip di malam hari (lampu praktis).
import * as THREE from "three";
import { Batch, box, boxC, col, cyl, flat, glass, glow, lathe, quad, rod, sphere, tex, type V3 } from "../../panggung/bahan";
import { asphaltTex, tileTex } from "../../panggung/kit/sets/textures";
import { shopRow, skyline, tower } from "../../panggung/kit/sets/buildings";
import { rock, tree } from "../../panggung/kit/sets/nature";
import { bench, crate, lamp } from "../../panggung/kit/sets/furniture";
import { fence, sign } from "../../panggung/kit/sets/outdoor";
import type { LampuPraktis } from "../../panggung/langit";
import { daftarSet, type OpsiSet, type Set3D } from "./index";
import { aturBayangan, kabel, lampuLaluLintas, lumut, mobilRusak, retak, rumpun, rumput, sulur, tiraiSulur } from "./rusak";
import { rng } from "../../mesin/acak";

const ZA0 = -5.2, ZA1 = 1.6; // jalan A
const XB = 3.4; // setengah lebar jalan B
const Z_TOKO = -10.1; // pusat kedalaman deret toko (muka toko di z -8.6)
const GANG: [number, number] = [-7.8, -5.4];

daftarSet("jalan-kota", (o: OpsiSet): Set3D => {
  const root = new THREE.Group();
  const b = new Batch();
  const malam = o.waktu === "malam" || o.waktu === "senja";
  const r = rng(77);
  const lampu: LampuPraktis[] = [];

  // ---- tanah, jalan, trotoar ----
  const tanah = new THREE.Mesh(new THREE.CircleGeometry(240, 48).rotateX(-Math.PI / 2), col("#86a058"));
  tanah.position.y = -0.03;
  root.add(tanah);
  const aspal = tex("aspal", asphaltTex, 3);
  box(b, [-60, -0.02, ZA0], [60, 0, ZA1], aspal);
  box(b, [-XB, -0.02, ZA1], [XB, 0, 40], aspal);
  box(b, [GANG[0], -0.02, -40], [GANG[1], 0.005, -8.6], tex("aspal-gang", asphaltTex, 2.2, "#bcb4a8"));
  const ubin = tex("trotoar", () => tileTex("#c4bdae", "#b2ab9c"), 1.2);
  const kerb = col("#a39c8c");
  // trotoar seberang (terpotong mulut gang), trotoar dekat (dua sudut) + menyusuri jalan B
  for (const [x0, x1] of [[-60, GANG[0]], [GANG[1], 60]] as const) {
    box(b, [x0, 0, -8.6], [x1, 0.12, ZA0], ubin);
    box(b, [x0, 0, ZA0 - 0.12], [x1, 0.15, ZA0], kerb);
  }
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -60 : XB, xb = s < 0 ? -XB : 60;
    box(b, [xa, 0, ZA1], [xb, 0.12, 3.4], ubin);
    box(b, [xa, 0, ZA1], [xb, 0.15, ZA1 + 0.12], kerb);
    const xc = s < 0 ? -XB - 1.8 : XB, xd = s < 0 ? -XB : XB + 1.8;
    box(b, [xc, 0, 3.4], [xd, 0.12, 40], ubin);
    box(b, s < 0 ? [-XB - 0.12, 0, ZA1] : [XB, 0, ZA1], s < 0 ? [-XB, 0.15, 40] : [XB + 0.12, 0.15, 40], kerb);
  }
  // marka pudar: garis tengah putus-putus jalan A, garis tengah jalan B, zebra di x 4.2
  const cat = col("#e8e2cc"), catKuning = col("#d8b84a");
  for (let x = -40; x < 40; x += 3) if (Math.abs(x + 0.75) > XB + 1 && r() > 0.15) flat(b, [x + 0.75, 0.004, (ZA0 + ZA1) / 2], 1.5, 0.12, catKuning);
  for (let z = 4; z < 38; z += 3) if (r() > 0.2) flat(b, [0, 0.004, z + 0.75], 0.12, 1.5, cat);
  for (let i = 0; i < 7; i++) if (i !== 4) flat(b, [4.2 + (r() - 0.5) * 0.1, 0.005, ZA0 + 0.55 + i * 0.9], 2.6 - r() * 0.5, 0.45, cat);
  for (let i = 0; i < 6; i++) flat(b, [-XB + 0.5 + i * 1.1, 0.005, ZA1 + 0.9], 0.45, 1.8 - r() * 0.4, cat); // zebra jalan B (sebagian)
  // retak + rumput di retakan dan sepanjang kerb
  const retakan: [[number, number], [number, number]][] = [[[-9, -0.4], [-6.5, 1.2]], [[-1, -4.6], [2.2, -2.6]], [[6.4, -1.0], [9.6, 0.8]], [[-2.6, 6], [-0.8, 9.5]], [[1.4, 12], [2.8, 16]], [[-12, -3.6], [-14.5, -1]], [[11, -4.4], [13.5, -2.2]], [[0.5, 0.4], [3.0, 1.3]]];
  retakan.forEach(([a, c], i) => retak(b, a, c, 200 + i * 7));
  for (let x = -30; x < 30; x += 0.35) {
    if (r() > 0.55) rumpun(b, x, ZA0 + 0.08, 0.16 + r() * 0.14, r);
    if (Math.abs(x) > XB && r() > 0.55) rumpun(b, x, ZA1 - 0.08, 0.16 + r() * 0.14, r);
  }
  for (let z = ZA1; z < 30; z += 0.35) for (const s of [-1, 1]) if (r() > 0.5) rumpun(b, s * (XB - 0.08), z, 0.16 + r() * 0.16, r);
  rumput(b, [-30, -8.5, 30, -5.4], 160, 81, [[GANG[0], -9, GANG[1], -5]], 0.2);
  rumput(b, [GANG[0], -30, GANG[1], -8.6], 90, 82, [], 0.3);

  // ---- lahan sudut dekat yang jadi semak ----
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -40 : XB + 1.8, xb = s < 0 ? -XB - 1.8 : 40;
    rumput(b, [xa, 3.4, xb, 30], 520, s < 0 ? 83 : 84, [], 0.55);
    // pagar besi yang sudah roboh sebagian (dua potong tersisa)
    fence(b, [s * (XB + 2.2), 0, 3.6], [s * (XB + 4.6), 0, 3.6], "iron", 1.0, "#5d666e");
    fence(b, [s * 11, 0, 3.6], [s * 15, 0, 3.6], "iron", 1.0, "#5d666e");
    // pohon & semak besar di luar kotak kamera aman (|x| > 15): kamera samping tidak masuk ke dalam tajuk
    for (let i = 0; i < 6; i++) tree(b, [s * (16 + i * 3.4 + r() * 1.5), 0, 4 + r() * 12], r() > 0.7 ? "pine" : "round", 3.5 + r() * 3, 30 + i + (s > 0 ? 9 : 0));
    for (let i = 0; i < 6; i++) sphere(b, [s * (15.5 + r() * 10), 0.35, 4.2 + r() * 10], 0.55 + r() * 0.4, col(r() > 0.5 ? "#4f8f3a" : "#5f9a42"), [1.3, 0.8, 1.2], 7);
    for (let i = 0; i < 5; i++) sphere(b, [s * (6.5 + r() * 7), 0.2, 4.0 + r() * 2.2], 0.3 + r() * 0.15, col(r() > 0.5 ? "#4f8f3a" : "#5f9a42"), [1.3, 0.8, 1.2], 7);
  }
  // rumah kecil kosong di lahan dekat (ditelan semak)
  for (const [x, z, w, warna] of [[-15, 11, 6, "#c9b89a"], [16, 12, 7, "#b8c0b0"]] as const) {
    const t = tower(b, [x, 0, z], { floors: 2, cols: 3, w, d: 5, wall: warna, glass: "#2c3a44", ry: Math.PI, key: `jk-rumah${x}` });
    tiraiSulur(b, x - w / 2 + 0.3, x + w / 2 - 0.3, t.H, z - 2.55, 7, 300 + x, 3.5);
  }

  // ---- deret toko + menara di belakang (celah gang) ----
  const namaKiri = ["cup", "book", "fish", "star", "bolt"];
  const namaKanan = ["wrench", "leaf", "cup", "drop", "bus", "book", "fish", "star", "bolt"];
  const wK = (GANG[0] + 26) / namaKiri.length, wKa = (26 - GANG[1]) / namaKanan.length;
  shopRow(b, [(-26 + GANG[0]) / 2, 0, Z_TOKO], namaKiri, wK);
  shopRow(b, [(GANG[1] + 26) / 2, 0, Z_TOKO], namaKanan, wKa);
  // kerusakan muka toko: kaca gelap/pecah, sulur dari atap, rumput di kaki dinding
  const gelap = col("#1a2228");
  for (let i = 0; i < namaKiri.length + namaKanan.length; i++) {
    const kiri = i < namaKiri.length, w = kiri ? wK : wKa;
    const x = kiri ? -26 + (i + 0.5) * wK : GANG[1] + (i - namaKiri.length + 0.5) * wKa;
    if (i % 3 === 1) quad(b, [x - 0.6, 1.3, -8.6 + 0.012], 1.08, 1.08, gelap);
    tiraiSulur(b, x - w / 2 + 0.2, x + w / 2 - 0.2, 3.35 + (i % 2) * 0.8, -8.55, 3, 400 + i, 1.8);
    lumut(b, [x, 3.42 + (i % 2) * 0.8, Z_TOKO], w * 0.7, 2.2, 450 + i);
  }
  // dinding samping mulut gang (sisi toko) + gang: tong sampah, kotak, kabel melintang, sulur
  box(b, [GANG[0] - 0.12, 0, -40], [GANG[0], 3.4, -11.6], col("#b9ab90"));
  box(b, [GANG[1], 0, -40], [GANG[1] + 0.12, 3.8, -11.6], col("#a9b4b8"));
  cyl(b, [-7.35, 0, -12.6], 0.32, 0.9, col("#3f6a4a"), 10);
  crate(b, [-5.95, 0, -14.2], 0.55, 0.4);
  crate(b, [-6.05, 0.55, -14.1], 0.4, -0.2);
  for (let i = 0; i < 4; i++) kabel(b, [GANG[0], 3.2, -12.5 - i * 4], [GANG[1], 3.5, -13.3 - i * 4], 0.35);
  for (let i = 0; i < 6; i++) sulur(b, [GANG[0] + 0.02, 3.3, -12 - i * 2.8], 1.2 + r() * 1.4, 500 + i);
  tree(b, [-6.6, 0, -27], "round", 5.5, 4);
  const menara: [number, number, number, string][] = [[-21, 5, 4, "#b9ab90"], [-12.5, 7, 3, "#a9b4b8"], [1, 9, 4, "#c2a88a"], [12, 6, 4, "#9fa8a0"], [22, 8, 3, "#b0a890"]];
  menara.forEach(([x, lantai, kol, w], i) => {
    const t = tower(b, [x, 0, -17], { floors: lantai, cols: kol, wall: w, glass: "#33424e", key: `jk-m${i}` });
    const lebar = kol * 2.2;
    tiraiSulur(b, x - lebar / 2 + 0.3, x + lebar / 2 - 0.3, t.H, -17 + lebar / 2 + 0.03, 4 + kol, 600 + i, Math.min(t.H * 0.5, 8));
    lumut(b, [x, t.H + 0.02, -17], lebar * 0.8, lebar * 0.8, 650 + i);
    if (i % 2 === 0) tree(b, [x + lebar * 0.2, t.H, -17], "round", 2.4, i + 2);
  });
  // ujung jalan A kiri-kanan: menara jauh supaya pandangan menyamping tidak kosong
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) tower(b, [s * (36 + i * 9), 0, -12 - (i % 2) * 4], { floors: 4 + i * 2, cols: 3, wall: i % 2 ? "#a9b4b8" : "#c2b49a", glass: "#33424e", key: `jk-j${s}${i}` });

  // ---- mobil berkarat dengan pohon menembus kabin (penghalang x -5.2..-1.8, z -2.4..-0.7) ----
  mobilRusak(b, [-3.5, 0, -1.55], 0, "#5f7f9a", 7);
  tree(b, [-3.65, 0.4, -1.55], "round", 4.6, 2);
  for (let i = 0; i < 14; i++) rumpun(b, -3.5 + (r() - 0.5) * 3.6, -1.55 + (r() - 0.5) * 2, 0.35, r);
  lumut(b, [-3.6, 1.37, -1.55], 1.4, 1.2, 701);
  mobilRusak(b, [14, 0, -3.4], 0.25, "#9a5a4a", 8);
  mobilRusak(b, [-17, 0, 0.2], -0.1, "#c8b45a", 9);
  tree(b, [-17.2, 0.4, 0.2], "bush", 2, 3);

  // ---- halte (penghalang x 4..7, z -6.6..-5.4) ----
  const rangka = col("#4a5a6a");
  for (const x of [4.1, 6.9]) for (const z of [-6.5, -5.5]) cyl(b, [x, 0.12, z], 0.05, 2.45, rangka, 6);
  boxC(b, [5.5, 2.6, -6.0], [3.2, 0.1, 1.4], col("#5d6a78"), 0, 0.06);
  quad(b, [5.5, 1.3, -6.52], 2.7, 1.9, glass("#bfd8e0", 0.25));
  quad(b, [4.1, 1.3, -6.0], 0.95, 1.9, glass("#bfd8e0", 0.25), Math.PI / 2);
  for (let i = 0; i < 5; i++) rod(b, [5.2, 1.5, -6.5], [5.2 + Math.cos(i * 1.3) * 0.5, 1.5 + Math.sin(i * 1.3) * 0.5, -6.5], 0.006, col("#e8f0f4"), 3); // retak kaca
  bench(b, [5.6, 0.12, -6.2], 0, 2.0, "#7a8a96");
  cyl(b, [3.75, 0.12, -6.3], 0.04, 2.6, rangka, 6);
  sign(b, [3.75, 2.55, -6.25], "bus", 0.5, 0.5, 0, "#2f5fa8", "#f6efd8");
  lumut(b, [5.5, 2.67, -6.0], 2.0, 1.0, 702);
  tiraiSulur(b, 4.2, 6.8, 2.55, -5.3, 5, 703, 1.4);

  // ---- tiang lampu lalu lintas mati (lengan menjulur ke atas jalan) ----
  lampuLaluLintas(b, [-3.8, 0.12, 2.2], Math.PI / 2, 2.6);
  lampuLaluLintas(b, [3.4, 0.12, -5.8], 0, 2.4);
  sulur(b, [-3.8, 3.9, 2.25], 2.2, 710);

  // ---- lampu jalan: mati, kecuali satu tenaga surya yang masih berkedip ----
  for (const [x, z, ry] of [[-11, 2.9, Math.PI], [9.5, 2.9, Math.PI], [-12, -7.6, 0], [10.5, -7.6, 0], [-4.6, 9, Math.PI / 2]] as const) lamp(b, [x, 0.12, z], "street", ry, "#c8c4b8");
  const pLampu = lamp(b, [6.6, 0.12, 2.8], "street", Math.PI, "#ffd9a0");
  boxC(b, [6.6, 3.75, 2.8], [0.5, 0.03, 0.34], tex("panel-kecil", () => tileTex("#1d3a66", "#7f9cc0"), 0.3), 0, -0.4);
  const kedip: LampuPraktis = { pos: pLampu, warna: "#ffd39a", kuat: malam ? 1.2 : 0, jarak: 9 };
  lampu.push(kedip);
  const bohlam = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd9a0").multiplyScalar(malam ? 2.6 : 1.2), toneMapped: true, fog: false });
  const mBohlam = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), bohlam);
  mBohlam.position.set(pLampu[0], pLampu[1] + 0.02, pLampu[2]);
  root.add(mBohlam);

  // ---- tiang listrik + kabel kendur (trotoar seberang) ----
  const tiang: V3[] = [[-16, 0.12, -7.9], [-1.4, 0.12, -7.9], [13, 0.12, -7.9]];
  for (const p of tiang) {
    cyl(b, p, 0.13, 7.2, col("#6a5040"), 8, 0.1);
    boxC(b, [p[0], 6.8, p[2]], [1.6, 0.1, 0.1], col("#5a4030"));
    for (const dx of [-0.65, 0, 0.65]) cyl(b, [p[0] + dx, 6.85, p[2]], 0.035, 0.12, col("#d8d4c8"), 6);
  }
  for (let i = 0; i < tiang.length - 1; i++) for (const dx of [-0.65, 0, 0.65]) kabel(b, [tiang[i][0] + dx, 6.9, tiang[i][2]], [tiang[i + 1][0] + dx, 6.9, tiang[i + 1][2]], 0.8 + Math.abs(dx));
  kabel(b, [-1.4, 6.9, -7.9], [-1.4, 3.6, -8.55], 0.4);
  for (let i = 0; i < 4; i++) sulur(b, [-1.4 + (i - 1.5) * 0.15, 6.7, -7.85], 1.6 + r() * 2.2, 720 + i);

  // ---- perabot jalan: hidran, kotak pos, tong, bangku ----
  cyl(b, [2.4, 0.12, 3.0], 0.12, 0.55, col("#c8553d"), 10);
  sphere(b, [2.4, 0.68, 3.0], 0.12, col("#c8553d"), [1, 0.7, 1], 8);
  for (const s of [-1, 1]) rod(b, [2.4 + s * 0.08, 0.45, 3.0], [2.4 + s * 0.2, 0.45, 3.0], 0.04, col("#c8553d"), 6);
  boxC(b, [-8.6, 0.72, -7.8], [0.5, 1.2, 0.45], col("#2f5fa8"));
  lathe(b, [[0.25, 0], [0.24, 0.5], [0.001, 0.5]], col("#7a8a7a"), [-8.6, 0.74, -7.8], 10);
  cyl(b, [8.2, 0.12, -7.9], 0.28, 0.85, col("#5a6a5a"), 10);
  bench(b, [-13, 0.12, -7.6], 0, 1.8, "#8a6a4a");
  lumut(b, [-13, 0.58, -7.6], 1.2, 0.4, 730);
  for (const [x, z] of [[-20, -6.5], [18, -6.9], [-24, 2.6]] as const) rock(b, [x, 0.12, z], 0.35 + r() * 0.3);
  // daun kering di aspal
  for (let i = 0; i < 70; i++) flat(b, [(r() - 0.5) * 24, 0.006, ZA0 + r() * (ZA1 - ZA0 + 6)], 0.1, 0.07, col(r() > 0.5 ? "#b8863a" : "#8a6a3a"), r() * 3);

  skyline(b, 12, 110, o.waktu === "malam", 9);
  b.build(root);
  aturBayangan(root);

  const dasar = new THREE.Color("#ffd9a0");
  return {
    root,
    lampu,
    perbarui: (t) => {
      if (!malam) return;
      // kedip tidak teratur tapi deterministik (murni dari t)
      const k = Math.sin(t * 23.1) + Math.sin(t * 7.3 + 1.1) + Math.sin(t * 3.1);
      const n = k > 1.9 ? 0.15 : k > 1.6 ? 0.55 : 1;
      kedip.kuat = 1.2 * n;
      bohlam.color.copy(dasar).multiplyScalar(0.3 + 2.3 * n);
    },
  };
});
