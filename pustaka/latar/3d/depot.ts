// THE DEPOT: terminal bus beratap panel surya, rumah bersama para robot. Posisi tiap benda mengikuti registri
// (pustaka/latar/index.ts): bus tua berlumut di belakang kiri, bangku halte, papan jadwal bergambar, bengkel Grit
// (kanan), bedeng kebun Sprout (kiri), bantalan isi daya bercahaya, gerbang kanan. Atap surya kantilever di
// belakang (panggung tengah tetap terbuka untuk kamera tinggi). Lampu untai di tepi atap menyala di malam hari.
import * as THREE from "three";
import { Batch, box, boxC, col, cyl, glow, lam, lathe, mat4, part, quad, rod, sphere, tex, type V3 } from "../../panggung/bahan";
import { ctex, planksHD } from "../../panggung/kit/core/paint";
import { tileTex, metalTex } from "../../panggung/kit/sets/textures";
import { skyline, tower } from "../../panggung/kit/sets/buildings";
import { hillRing, rock, tree } from "../../panggung/kit/sets/nature";
import { barrel, bench, crate, lamp } from "../../panggung/kit/sets/furniture";
import { fence, sign } from "../../panggung/kit/sets/outdoor";
import type { LampuPraktis } from "../../panggung/langit";
import { daftarSet, type OpsiSet, type Set3D } from "./index";
import { aturBayangan, kabel, lumut, mobilRusak, retak, rumpun, rumput, sulur, tiraiSulur } from "./rusak";
import { rng } from "../../mesin/acak";

const ATAP_Y = 4.3;

/** tekstur panel surya: sel biru tua bergaris (1 m per ulang) */
const panelTex = () =>
  ctex("panel-surya", 256, 256, (g) => {
    g.fillStyle = "#1d3a66";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#7f9cc0";
    g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); }
    for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(0, i * 42.7); g.lineTo(256, i * 42.7); g.stroke(); }
    g.fillStyle = "rgba(255,255,255,0.08)";
    g.fillRect(0, 0, 256, 60);
  });

/** papan jadwal tanpa kata: baris piktogram bus + jam + titik waktu */
const jadwalTex = () =>
  ctex("papan-jadwal", 512, 288, (g) => {
    g.fillStyle = "#24324f";
    g.fillRect(0, 0, 512, 288);
    g.strokeStyle = "#f2e6c8";
    g.lineWidth = 6;
    g.strokeRect(10, 10, 492, 268);
    const warna = ["#f2c230", "#5fc2b8", "#e8763a", "#a8d86a"];
    for (let i = 0; i < 4; i++) {
      const y = 52 + i * 62;
      // bus kecil
      g.fillStyle = warna[i];
      g.fillRect(34, y - 16, 58, 30);
      g.fillStyle = "#24324f";
      g.fillRect(40, y - 11, 14, 10); g.fillRect(58, y - 11, 14, 10); g.fillRect(76, y - 11, 12, 10);
      g.fillStyle = warna[i];
      g.beginPath(); g.arc(46, y + 16, 6, 0, Math.PI * 2); g.arc(82, y + 16, 6, 0, Math.PI * 2); g.fill();
      // jam
      g.strokeStyle = "#f2e6c8"; g.lineWidth = 4;
      g.beginPath(); g.arc(140, y, 18, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(140, y); g.lineTo(140 + Math.cos(i * 1.7) * 12, y - Math.abs(Math.sin(i * 1.7)) * 12); g.moveTo(140, y); g.lineTo(150, y + 4); g.stroke();
      // titik-titik waktu (pudar)
      for (let k = 0; k < 8; k++) {
        g.fillStyle = k < 3 + i ? "#f2e6c8" : "#4a5878";
        g.beginPath(); g.arc(200 + k * 36, y, 9, 0, Math.PI * 2); g.fill();
      }
    }
  });

daftarSet("depot", (o: OpsiSet): Set3D => {
  const root = new THREE.Group();
  const b = new Batch();
  const malam = o.waktu === "malam" || o.waktu === "senja";
  const r = rng(41);
  const lampu: LampuPraktis[] = [];

  // ---- tanah ----
  const tanah = new THREE.Mesh(new THREE.CircleGeometry(240, 48).rotateX(-Math.PI / 2), col("#8fa25e"));
  tanah.position.y = -0.03;
  root.add(tanah);
  box(b, [-9, -0.025, -6.2], [9, 0, 4.6], tex("depot-beton", () => tileTex("#bdb6a6", "#aca595"), 2.4));
  // pinggir plaza (kerb)
  for (const [x0, z0, x1, z1] of [[-9.1, 4.5, 9.1, 4.7], [-9.1, -6.3, -8.9, 4.7], [8.9, -6.3, 9.1, 4.7]] as const) box(b, [x0, -0.02, z0], [x1, 0.08, z1], col("#a39c8c"));
  for (const [a, c, s] of [[[-6, 4.4], [-3.5, 1.6], 1], [[2.2, 4.4], [4.4, 2.4], 2], [[-1.8, -2.4], [1.6, -0.6], 3], [[5.4, 3.8], [8.6, 1.9], 4], [[-8.8, -1.6], [-6.2, -2.8], 5], [[0.8, 4.5], [-0.6, 2.8], 6], [[3.6, -0.6], [6.2, -2.6], 7]] as const) retak(b, a as [number, number], c as [number, number], s * 13);
  // rumput: jarang di plaza (bukan di jalur utama), lebat di luar
  rumput(b, [-9, -6.2, 9, 4.6], 150, 11, [[-3, -1.2, 4.4, 2.6], [-8.6, -5.6, 0.2, -3.4]], 0.18);
  rumput(b, [-26, -16, 26, 14], 650, 12, [[-9.2, -6.4, 9.2, 4.8]], 0.38);
  lumut(b, [-8.2, 0.003, 3.8], 1.6, 1.2, 3);
  lumut(b, [8.1, 0.003, -5.4], 1.4, 1.4, 4);

  // ---- atap panel surya kantilever (tiang di belakang, atap menjorok ke depan) ----
  const baja = col("#8a939b"), bajaGelap = col("#5d666e");
  for (const x of [-6, -2, 2, 6]) {
    cyl(b, [x, 0, -3.15], 0.12, ATAP_Y, baja, 10);
    boxC(b, [x, ATAP_Y - 0.14, -1.8], [0.16, 0.24, 3.4], bajaGelap);
    rod(b, [x, ATAP_Y - 1.2, -3.1], [x, ATAP_Y - 0.25, -0.6], 0.05, bajaGelap, 6);
  }
  box(b, [-7.3, ATAP_Y - 0.02, -3.7], [7.3, ATAP_Y + 0.06, -0.15], col("#a7aeb4"));
  const panel = tex("panel-surya", panelTex, 1);
  for (let i = 0; i < 13; i++) for (let j = 0; j < 3; j++) {
    if ((i === 3 && j === 0) || (i === 9 && j === 2)) continue; // panel hilang
    const x = -6.6 + i * 1.1, z = -3.15 + j * 1.15;
    boxC(b, [x, ATAP_Y + 0.13, z], [1.02, 0.04, 1.05], panel, 0, -0.12);
    if ((i * 7 + j * 3) % 9 === 0) sphere(b, [x + 0.2, ATAP_Y + 0.17, z], 0.28, col("#7a9a3a"), [1.3, 0.12, 1], 6); // daun menumpuk
  }
  // kabel daya turun di tiang ke bantalan isi daya
  rod(b, [2.1, ATAP_Y - 0.1, -3.05], [2.1, 0.05, -3.05], 0.025, col("#22262a"), 4);
  kabel(b, [2.1, 0.08, -3.05], [3.25, 0.08, -0.45], 0.0);
  // lampu untai di tepi depan atap
  const untai = glow("#ffd48a", malam ? 2.6 : 1.1);
  for (let i = 0; i < 22; i++) {
    const t = i / 21, x = -7 + 14 * t, y = ATAP_Y - 0.12 - Math.sin(t * Math.PI * 4) * 0.12 - 0.05;
    sphere(b, [x, y, -0.18], 0.045, untai, [1, 1, 1], 6);
  }
  kabel(b, [-7, ATAP_Y - 0.12, -0.18], [-3.5, ATAP_Y - 0.12, -0.18], 0.12);
  kabel(b, [-3.5, ATAP_Y - 0.12, -0.18], [0, ATAP_Y - 0.12, -0.18], 0.12);
  kabel(b, [0, ATAP_Y - 0.12, -0.18], [3.5, ATAP_Y - 0.12, -0.18], 0.12);
  kabel(b, [3.5, ATAP_Y - 0.12, -0.18], [7, ATAP_Y - 0.12, -0.18], 0.12);
  if (malam) for (const x of [-4.5, 0, 4.5]) lampu.push({ pos: [x, ATAP_Y - 0.4, -0.3], warna: "#ffcf8a", kuat: 0.9, jarak: 6 });

  // ---- bus tua (penghalang x -8.6..0.2, z -5.6..-3.4) ----
  const bx0 = -8.5, bx1 = 0.1, bz0 = -5.5, bz1 = -3.5, cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2;
  boxC(b, [cx, 1.05, cz], [bx1 - bx0, 1.1, bz1 - bz0], col("#e2d6b8"));
  boxC(b, [cx, 2.4, cz], [bx1 - bx0, 1.6, bz1 - bz0], col("#ddd0b0"));
  boxC(b, [cx, 1.62, cz], [bx1 - bx0 + 0.02, 0.18, bz1 - bz0 + 0.02], col("#c8553d"));
  boxC(b, [cx, 3.24, cz], [bx1 - bx0 - 0.1, 0.1, bz1 - bz0 - 0.1], col("#b8ad94"));
  // jendela samping (gelap, beberapa pecah = lebih gelap) + pintu lipat terbuka dekat titik "bus-tua"
  for (let i = 0; i < 8; i++) {
    const x = bx0 + 0.6 + i * 1.02;
    if (Math.abs(x + 3.4) < 0.5) continue;
    quad(b, [x, 2.45, bz1 + 0.012], 0.86, 0.95, col(i % 3 === 1 ? "#11181e" : "#2c3a44"));
    quad(b, [x, 2.45, bz0 - 0.012], 0.86, 0.95, col("#2c3a44"), Math.PI);
  }
  quad(b, [-3.4, 1.55, bz1 + 0.014], 0.9, 2.0, col("#10161b"));
  boxC(b, [-3.0, 1.55, bz1 + 0.25], [0.05, 1.9, 0.45], col("#c8553d"), 0.4);
  // muka bus (kaca depan + lampu), roda kempis
  quad(b, [bx1 + 0.012, 2.35, cz], 1.7, 1.0, col("#2c3a44"), Math.PI / 2);
  for (const z of [bz0 + 0.35, bz1 - 0.35]) sphere(b, [bx1 + 0.01, 0.95, z], 0.11, col("#efe8cc"), [0.4, 1, 1], 6);
  for (const x of [-7.2, -1.4]) for (const z of [bz0 + 0.08, bz1 - 0.08]) b.add(new THREE.CylinderGeometry(0.48, 0.48, 0.3, 12).rotateX(Math.PI / 2).scale(1, 0.85, 1), col("#1f2226"), mat4([x, 0.38, z]));
  // lumut & pohon kecil di atap, sulur di sisi
  lumut(b, [cx - 1.5, 3.3, cz], 4, 1.4, 21);
  tree(b, [-6.4, 3.29, cz], "round", 2.2, 3);
  tiraiSulur(b, bx0 + 0.3, bx1 - 0.6, 3.15, bz1 + 0.03, 9, 22, 1.6);
  rumput(b, [bx0 - 0.4, bz1, bx1 + 0.2, bz1 + 0.5], 30, 23, [], 0.32);

  // ---- bangku halte + tiang piktogram ----
  bench(b, [-1.6, 0, -3.0], 0, 2.0, "#7a8a96");
  cyl(b, [-0.35, 0, -3.15], 0.04, 2.5, col("#5d666e"), 6);
  sign(b, [-0.35, 2.35, -3.1], "bus", 0.5, 0.5, 0, "#2f5fa8", "#f6efd8");

  // ---- papan jadwal bergambar (di belakang titik "papan-jadwal") ----
  for (const x of [0.15, 1.85]) cyl(b, [x, 0, -3.25], 0.05, 2.7, col("#5d666e"), 6);
  boxC(b, [1.0, 2.05, -3.25], [1.82, 1.04, 0.08], col("#3a4248"));
  quad(b, [1.0, 2.05, -3.2], 1.72, 0.96, lam("papan-jadwal", () => ({ map: jadwalTex() })));
  sulur(b, [1.75, 2.55, -3.18], 0.9, 31);

  // ---- bengkel Grit (penghalang x 5.9..7.0, z -2.4..0.2) ----
  const kayu = tex("depot-meja", () => metalTex("#8d8f86"), 1);
  boxC(b, [6.45, 0.95, -1.1], [1.0, 0.08, 2.5], kayu);
  for (const z of [-2.25, 0.05]) for (const x of [6.0, 6.9]) boxC(b, [x, 0.46, z], [0.07, 0.92, 0.07], col("#4a4f55"));
  boxC(b, [6.55, 0.45, -1.6], [0.7, 0.6, 0.9], col("#b04a2a")); // lemari laci merah
  for (let i = 0; i < 3; i++) boxC(b, [6.19, 0.3 + i * 0.18, -1.6], [0.02, 0.12, 0.8], col("#8a3a22"));
  boxC(b, [6.2, 1.06, -0.3], [0.22, 0.14, 0.18], col("#4a5a6a")); // ragum
  for (let i = 0; i < 6; i++) cyl(b, [6.3 + (r() - 0.5) * 0.4, 0.99, -1.8 + r() * 1.2], 0.025, 0.05, col("#c0c4c8"), 6); // baut
  boxC(b, [6.5, 1.0, -2.0], [0.32, 0.02, 0.06], col("#9aa3ab"), 0.5);
  // papan alat di belakang meja
  boxC(b, [7.05, 1.65, -1.1], [0.05, 1.2, 2.5], col("#c9b48a"));
  for (let i = 0; i < 7; i++) boxC(b, [7.02, 1.3 + (i % 3) * 0.3, -2.1 + i * 0.32], [0.02, 0.24, 0.05], col(i % 2 ? "#5d666e" : "#b04a2a"));
  const lampuMeja = lamp(b, [6.7, 0.99, 0.0], "desk", 0, "#ffe2a0");
  if (malam) lampu.push({ pos: lampuMeja, warna: "#ffd9a0", kuat: 0.8, jarak: 4 });
  // tumpukan ban & barang bekas
  for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.34, 0.12, 6, 12).rotateX(Math.PI / 2), col("#1f2226"), mat4([6.7, 0.12 + i * 0.22, -3.2]));
  crate(b, [5.6, 0, -4.3], 0.6, 0.3);
  crate(b, [6.3, 0, -4.6], 0.5, -0.2);
  barrel(b, [7.4, 0, -4.2], 0.85, "#3f6a8a");
  barrel(b, [7.6, 0, -3.5], 0.85, "#8a4a2a");

  // ---- kebun Sprout (penghalang x -7.6..-6.4, z -0.4..3.0) ----
  boxC(b, [-7.0, 0.32, 1.3], [1.2, 0.64, 3.4], tex("depot-papan", planksHD, 1));
  boxC(b, [-7.0, 0.62, 1.3], [1.08, 0.06, 3.28], col("#5a4030"));
  for (let i = 0; i < 6; i++) {
    const z = -0.1 + i * 0.55;
    if (i % 2 === 0) sphere(b, [-7.0, 0.74, z], 0.17, col("#7fbf5a"), [1, 0.7, 1], 7); // kubis
    else {
      for (let k = 0; k < 3; k++) sphere(b, [-7.0 + (k - 1) * 0.12, 0.85 + (k % 2) * 0.08, z], 0.12, col("#4f9a3c"), [1, 1, 1], 6);
      sphere(b, [-6.9, 0.8, z + 0.1], 0.04, col("#e0442e"), [1, 1, 1], 5);
    }
  }
  for (const z of [-0.2, 1.3, 2.8]) { // bunga matahari
    rod(b, [-7.35, 0.64, z], [-7.3, 1.85, z + 0.05], 0.025, col("#4f7d3a"), 5);
    b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12).rotateZ(Math.PI / 2).rotateY(-0.5), col("#f2c230"), mat4([-7.27, 1.88, z + 0.05]));
    b.add(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10).rotateZ(Math.PI / 2).rotateY(-0.5), col("#6a4a2a"), mat4([-7.25, 1.88, z + 0.05]));
  }
  lathe(b, [[0.12, 0], [0.13, 0.24], [0.001, 0.24]], col("#5fa0b0"), [-6.2, 0, 3.3], 12); // ember siram
  rod(b, [-6.2, 0.2, 3.3], [-5.95, 0.32, 3.45], 0.02, col("#5fa0b0"), 5);

  // ---- bantalan isi daya (titik "colokan" 2.6, 0.2) ----
  cyl(b, [2.6, 0, 0.2], 0.6, 0.04, col("#3a4248"), 20);
  const cincin = new THREE.MeshBasicMaterial({ color: new THREE.Color("#56f2df").multiplyScalar(2), toneMapped: true, fog: false });
  root.add(part(new THREE.TorusGeometry(0.5, 0.025, 4, 32).rotateX(Math.PI / 2), cincin, [2.6, 0.05, 0.2]));
  cyl(b, [3.3, 0, -0.4], 0.09, 0.9, col("#e6e0d0"), 8);
  cyl(b, [3.3, 0.55, -0.4], 0.095, 0.08, glow("#56f2df", 1.6), 8);
  lampu.push({ pos: [2.6, 0.4, 0.2], warna: "#56f2df", kuat: malam ? 0.8 : 0.3, jarak: 3 });

  // ---- gerbang kanan + pagar ----
  for (const z of [-0.5, 2.9]) boxC(b, [8.0, 1.1, z], [0.4, 2.2, 0.4], col("#b7ab94"));
  rod(b, [8.0, 1.05, -0.3], [8.9, 2.8, 0.6], 0.05, col("#d0312d"), 6); // palang patah terangkat
  for (let i = 0; i < 4; i++) rod(b, [8.0 + i * 0.22, 1.05 + i * 0.43, -0.3 + i * 0.22], [8.0 + (i + 0.5) * 0.22, 1.05 + (i + 0.5) * 0.43, -0.3 + (i + 0.5) * 0.22], 0.056, col("#f4f1ea"), 6);
  fence(b, [8.0, 0, -6.2], [8.0, 0, -0.7], "iron", 1.4, "#5d666e");
  fence(b, [8.0, 0, 3.1], [8.0, 0, 4.6], "iron", 1.4, "#5d666e");
  fence(b, [-9.0, 0, -6.2], [-9.0, 0, 0.0], "iron", 1.4, "#5d666e");
  fence(b, [-9.0, 0, 2.2], [-9.0, 0, 4.6], "iron", 1.4, "#5d666e");
  for (let i = 0; i < 10; i++) sulur(b, [8.0, 1.4, -6 + i * 0.55], 0.6 + r() * 0.6, 50 + i);

  // ---- lampu jalan depan (bertenaga surya, menyala malam) ----
  for (const x of [-5.2, 5.2]) {
    const p = lamp(b, [x, 0, 4.9], "street", Math.PI, malam ? "#ffd9a0" : "#d8d4c8");
    if (malam) lampu.push({ pos: p, warna: "#ffd39a", kuat: 1.1, jarak: 8 });
  }

  // ---- latar belakang: kota yang ditelan hutan ----
  const gedung: [number, number, number, number, string][] = [[-18, -22, 6, 3, "#b9ab90"], [-6, -26, 8, 4, "#a9b4b8"], [6, -21, 5, 3, "#c2a88a"], [17, -25, 7, 4, "#9fa8a0"], [-30, -14, 4, 3, "#b0a890"], [30, -15, 5, 3, "#a8a090"]];
  gedung.forEach(([x, z, lantai, kol, w], i) => {
    const t = tower(b, [x, 0, z], { floors: lantai, cols: kol, wall: w, glass: "#3a4a58", key: `depot-g${i}` });
    tiraiSulur(b, x - kol * 1.1 + 0.3, x + kol * 1.1 - 0.3, t.H, z + kol * 1.1 + 0.05, 5 + kol, 60 + i, Math.min(t.H * 0.6, 9));
    lumut(b, [x, t.H + 0.02, z], kol * 1.6, kol * 1.6, 70 + i);
  });
  for (let i = 0; i < 26; i++) {
    const x = -34 + i * 2.7 + (r() - 0.5) * 2, z = -9 - r() * 9;
    tree(b, [x, 0, z], r() > 0.85 ? "dead" : r() > 0.5 ? "round" : "pine", 3.5 + r() * 4, i + 5);
  }
  for (const [x, z] of [[-14, -2], [-16, 3], [14, -3], [15, 4], [-12, 8], [13, 9]] as const) tree(b, [x, 0, z], "round", 4 + r() * 2, Math.round(x + z) & 7);
  for (let i = 0; i < 8; i++) rock(b, [(i % 2 ? 1 : -1) * (12 + r() * 14), 0, 6 + r() * 10], 0.4 + r() * 0.6);
  mobilRusak(b, [-13, 0, -6.5], 0.4, "#5f7f9a", 3);
  for (let i = 0; i < 12; i++) rumpun(b, -13 + (r() - 0.5) * 3, -6.5 + (r() - 0.5) * 2, 0.5, r);
  hillRing(b, 9, 75, "#6f9a52", 2, 0.3);
  skyline(b, 12, 110, o.waktu === "malam", 5);
  b.build(root);
  aturBayangan(root);

  const dasarCincin = new THREE.Color("#56f2df");
  return {
    root,
    lampu,
    perbarui: (t) => {
      cincin.color.copy(dasarCincin).multiplyScalar(1.4 + 0.8 * Math.sin(t * 2.2));
    },
  };
});

