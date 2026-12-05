// THE ARCHIVE: perpustakaan tua tempat Tawi menyimpan petunjuk tentang manusia. Ruang "rumah boneka" terbuka ke
// kamera (+z): rak buku di dinding belakang + balkon dengan rak atas, dua rak dua-muka (c, d), tangga putar ke
// balkon, lemari katalog kartu + jam dinding yang berhenti, meja baca dengan lampu bankir hijau, papan petunjuk
// misteri "Hari Hening" di dinding kiri (foto piktogram + benang merah + "?"), dan jendela atap pecah: berkas cahaya
// berdebu jatuh ke lantai tempat lumut dan tunas tumbuh. Sarang Kraa di atas rak c. Tanpa tulisan.
import * as THREE from "three";
import { Batch, NOINK, box, boxC, col, cyl, flat, glass, glow, lam, lathe, quad, rod, sphere, tex, type V3 } from "../../panggung/bahan";
import { ctex, planksHD } from "../../panggung/kit/core/paint";
import { wallTex, woodPanelTex } from "../../panggung/kit/sets/textures";
import { daunPintu, room } from "../../panggung/kit/sets/arch";
import { chair, lamp, rug, shelf, wallClock } from "../../panggung/kit/sets/furniture";
import { tree } from "../../panggung/kit/sets/nature";
import { sign } from "../../panggung/kit/sets/outdoor";
import type { LampuPraktis } from "../../panggung/langit";
import type { Waktu } from "../../mesin/tipe";
import { daftarSet, type OpsiSet, type Set3D } from "./index";
import { aturBayangan, cullRumahBoneka, grupCull, lumut, rumpun, sulur } from "./rusak";
import { rng } from "../../mesin/acak";

const W = 13.6, D = 11.2, H = 6.6;
const X0 = -W / 2, X1 = W / 2, ZB = -D / 2;
const Y_BALKON = 3.3;
/** lubang jendela atap [x0, z0, x1, z1] dan jejak cahayanya di lantai */
const LUBANG: [number, number, number, number] = [-0.5, -4.1, 1.7, -2.5];
const JEJAK: [number, number, number, number] = [-0.45, -3.5, 1.95, -1.55];
const KAYU = "#6b4426", KAYU_TUA = "#4a2e1a";

const CAHAYA: Record<Waktu, { warna: string; kuat: number }> = {
  fajar: { warna: "#ffd2a8", kuat: 0.55 },
  siang: { warna: "#fff0c8", kuat: 0.7 },
  senja: { warna: "#ffae6a", kuat: 0.6 },
  malam: { warna: "#9ab4ff", kuat: 0.28 },
};

/** papan gabus petunjuk: foto-foto piktogram dihubungkan benang merah ke "?" di tengah (tanpa kata) */
const papanTex = () =>
  ctex("papan-petunjuk", 768, 480, (g, r) => {
    g.fillStyle = "#b98a58";
    g.fillRect(0, 0, 768, 480);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(90,55,25,0.18)" : "rgba(255,230,190,0.14)";
      g.fillRect(r() * 768, r() * 480, 3, 3);
    }
    g.strokeStyle = "#6b4426";
    g.lineWidth = 18;
    g.strokeRect(9, 9, 750, 462);
    const foto: [number, number, number][] = [[120, 110, -0.08], [300, 90, 0.05], [600, 105, 0.07], [130, 340, 0.06], [470, 360, -0.05], [640, 330, -0.1]];
    const pusat: [number, number] = [384, 230];
    // benang merah dulu (di bawah foto)
    g.strokeStyle = "#c8302a";
    g.lineWidth = 4;
    foto.forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y - 40); g.lineTo(pusat[0], pusat[1] - 30); g.stroke(); });
    g.beginPath(); g.moveTo(120, 70); g.lineTo(130, 300); g.moveTo(600, 65); g.lineTo(640, 290); g.stroke();
    const gambar = [
      // manusia (siluet)
      (x: number, y: number) => { g.beginPath(); g.arc(x, y - 22, 13, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(x - 20, y + 30); g.quadraticCurveTo(x, y - 18, x + 20, y + 30); g.fill(); },
      // kalender: kisi dengan satu hari dilingkari
      (x: number, y: number) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) g.fillRect(x - 38 + i * 16, y - 26 + j * 15, 11, 10); g.strokeStyle = "#c8302a"; g.lineWidth = 4; g.beginPath(); g.arc(x + 10, y + 6, 11, 0, Math.PI * 2); g.stroke(); },
      // jam berhenti
      (x: number, y: number) => { g.lineWidth = 5; g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 22); g.moveTo(x, y); g.lineTo(x + 16, y + 6); g.stroke(); },
      // kota gelap (lampu padam)
      (x: number, y: number) => { for (let i = 0; i < 5; i++) { const h = 20 + ((i * 37) % 30); g.fillRect(x - 45 + i * 18, y + 30 - h, 14, h); } g.beginPath(); g.arc(x + 30, y - 25, 8, 0, Math.PI * 2); g.fill(); },
      // satelit
      (x: number, y: number) => { g.fillRect(x - 10, y - 10, 20, 20); g.fillRect(x - 46, y - 7, 30, 14); g.fillRect(x + 16, y - 7, 30, 14); },
      // jejak kaki
      (x: number, y: number) => { for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x - 30 + i * 26, y + (i % 2 ? -10 : 10), 7, 12, 0.3, 0, Math.PI * 2); g.fill(); } },
    ];
    foto.forEach(([x, y, a], i) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = "#f4efe2";
      g.fillRect(-62, -52, 124, 104);
      g.fillStyle = ["#7a90a8", "#a8b890", "#c8b088", "#8898b0", "#b0a0b8", "#a8a898"][i];
      g.fillRect(-54, -44, 108, 76);
      g.fillStyle = "#2a2e33";
      g.strokeStyle = "#2a2e33";
      gambar[i](0, -6);
      g.restore();
      g.fillStyle = "#d8302a";
      g.beginPath(); g.arc(x, y - 46, 7, 0, Math.PI * 2); g.fill();
    });
    // tanda tanya besar di tengah
    g.fillStyle = "#f4efe2";
    g.fillRect(pusat[0] - 58, pusat[1] - 78, 116, 150);
    g.fillStyle = "#c8302a";
    g.font = "900 120px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("?", pusat[0], pusat[1]);
    g.beginPath(); g.arc(pusat[0], pusat[1] - 70, 8, 0, Math.PI * 2); g.fill();
  });

/** genangan cahaya di lantai: persegi bertepi lembut */
const genanganTex = () =>
  ctex("genangan-cahaya", 256, 256, (g) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 14; i++) {
      const m = 8 + i * 6;
      g.fillStyle = `rgba(255,255,255,${0.09 + i * 0.012})`;
      g.fillRect(m, m, 256 - 2 * m, 256 - 2 * m);
    }
  });

/** bola dunia: laut biru dengan benua hijau kasar (tanpa nama) */
const globeTex = () =>
  ctex("bola-dunia", 256, 128, (g, r) => {
    g.fillStyle = "#3d7fb0";
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#8fb05a";
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.ellipse(r() * 256, 20 + r() * 88, 10 + r() * 26, 8 + r() * 18, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });

/** berkas cahaya: limas terpancung dari lubang atap ke jejak lantai, warna puncak terang memudar ke bawah */
const buatBerkas = (warna: THREE.Color, kuat: number) => {
  const atas: [number, number][] = [[LUBANG[0], LUBANG[1]], [LUBANG[2], LUBANG[1]], [LUBANG[2], LUBANG[3]], [LUBANG[0], LUBANG[3]]];
  const bawah: [number, number][] = [[JEJAK[0], JEJAK[1]], [JEJAK[2], JEJAK[1]], [JEJAK[2], JEJAK[3]], [JEJAK[0], JEJAK[3]]];
  const pos: number[] = [], wr: number[] = [];
  const cA = warna.clone().multiplyScalar(kuat * 0.2), cB = warna.clone().multiplyScalar(kuat * 0.04);
  const sisi = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) => {
    const v = [[a[0], H, a[1], cA], [b[0], H, b[1], cA], [c[0], 0.02, c[1], cB], [a[0], H, a[1], cA], [c[0], 0.02, c[1], cB], [d[0], 0.02, d[1], cB]] as const;
    for (const [x, y, z, c] of v) { pos.push(x, y, z); wr.push(c.r, c.g, c.b); }
  };
  for (let i = 0; i < 4; i++) sisi(atas[i], atas[(i + 1) % 4], bawah[(i + 1) % 4], bawah[i]);
  // dua lembar diagonal di dalam supaya berkas terasa bervolume
  sisi(atas[0], atas[2], bawah[2], bawah[0]);
  sisi(atas[1], atas[3], bawah[3], bawah[1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(wr, 3));
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.Mesh(geo, m);
  mesh.layers.set(NOINK);
  mesh.renderOrder = 5;
  return mesh;
};

daftarSet("arsip", (o: OpsiSet): Set3D => {
  const root = new THREE.Group();
  const b = new Batch();
  const r = rng(91);
  const malam = o.waktu === "malam" || o.waktu === "senja";
  const lampu: LampuPraktis[] = [];
  const sinar = CAHAYA[o.waktu] ?? CAHAYA.siang;
  const warnaSinar = new THREE.Color(sinar.warna);

  // ---- luar: rumput + pohon yang terlihat dari jendela ----
  const tanah = new THREE.Mesh(new THREE.CircleGeometry(200, 40).rotateX(-Math.PI / 2), col("#7f9a52"));
  tanah.position.y = -0.12;
  root.add(tanah);
  for (const [x, z, h] of [[-10, 1.5, 6], [-11, -4, 7], [10.5, -3, 6.5], [11, 3, 5], [-9, 7, 4], [9, 8, 4.5]] as const) tree(b, [x, -0.1, z], "round", h, Math.abs(x + z) | 0);

  // ---- ruang: dinding plester, lantai papan, panel kayu bawah, pintu kanan, jendela kiri & kanan ----
  room(b, {
    w: W, d: D, h: H,
    wall: tex("arsip-dinding", () => wallTex("#d8cdb4"), 2),
    floor: tex("arsip-lantai", planksHD, 1.5, "#c29a70"),
    ceiling: null,
    wainscot: tex("arsip-panel", () => woodPanelTex("#7a5236"), 1),
    wainscotH: 1.1,
    openings: [
      { wall: "right", kind: "door", at: 0.6, w: 1.4, h: 2.6, animasi: true },
      { wall: "left", kind: "window", at: 1.6, w: 1.6, h: 2.2, sill: 1.1 },
      { wall: "right", kind: "window", at: -2.6, w: 1.6, h: 2.2, sill: 1.1 },
    ],
    skirting: KAYU_TUA,
    frame: "#e8e0cc",
  }, root);
  // daun pintu kanan berayun keluar saat robot lewat (bukaan dari dunia.pintu); ikut culling dinding kanan
  const pintu = daunPintu(grupCull(root, [-1, 0, 0], [X1 + 0.12, 0, 0]), [X1 + 0.06, 0, 0.6], 1.4, 2.6, -Math.PI / 2);
  pintu.atur(0);

  // ---- langit-langit sendiri (dengan lubang jendela atap), ikut culling rumah boneka ----
  const atap = new Batch();
  const mAtap = col("#cfc4a8"), balok = col(KAYU_TUA);
  const [lx0, lz0, lx1, lz1] = LUBANG, zf = D / 2 - 0.6;
  box(atap, [X0 - 0.2, H, ZB - 0.2], [X1 + 0.2, H + 0.12, lz0], mAtap);
  box(atap, [X0 - 0.2, H, lz1], [X1 + 0.2, H + 0.12, zf], mAtap);
  box(atap, [X0 - 0.2, H, lz0], [lx0, H + 0.12, lz1], mAtap);
  box(atap, [lx1, H, lz0], [X1 + 0.2, H + 0.12, lz1], mAtap);
  for (let z = ZB + 0.9; z < zf; z += 1.6) if (z < lz0 - 0.1 || z > lz1 + 0.1) box(atap, [X0, H - 0.22, z - 0.1], [X1, H, z + 0.1], balok);
  // bingkai jendela atap: kusen + sisa kaca + ruji patah
  const kusen = col("#5d666e");
  box(atap, [lx0 - 0.08, H - 0.1, lz0 - 0.08], [lx1 + 0.08, H + 0.25, lz0], kusen);
  box(atap, [lx0 - 0.08, H - 0.1, lz1], [lx1 + 0.08, H + 0.25, lz1 + 0.08], kusen);
  box(atap, [lx0 - 0.08, H - 0.1, lz0], [lx0, H + 0.25, lz1], kusen);
  box(atap, [lx1, H - 0.1, lz0], [lx1 + 0.08, H + 0.25, lz1], kusen);
  rod(atap, [(lx0 + lx1) / 2, H + 0.2, lz0], [(lx0 + lx1) / 2, H + 0.2, lz0 + 0.7], 0.03, kusen, 6);
  rod(atap, [lx0, H + 0.2, (lz0 + lz1) / 2], [lx0 + 0.9, H + 0.05, (lz0 + lz1) / 2 + 0.2], 0.03, kusen, 6);
  flat(atap, [lx0 + 0.45, H + 0.22, lz0 + 0.35], 0.85, 0.65, glass("#cfe6ee", 0.3));
  flat(atap, [lx1 - 0.35, H + 0.22, lz1 - 0.3], 0.6, 0.5, glass("#cfe6ee", 0.3), 0.4);
  atap.build(grupCull(root, [0, -1, 0], [0, H + 0.13, 0]));
  // sulur menjuntai lewat lubang atap
  for (let i = 0; i < 7; i++) sulur(b, [lx0 + 0.15 + i * 0.32, H + 0.15, i % 2 ? lz0 + 0.05 : lz1 - 0.05], 0.8 + r() * 2.2, 900 + i);

  // ---- balkon di sepanjang dinding belakang (berhenti di x 5.0: tangga putar naik di ujung kanan) ----
  const zBalkon = ZB + 1.0;
  box(b, [X0, Y_BALKON - 0.16, ZB], [5.0, Y_BALKON, zBalkon], tex("arsip-lantai", planksHD, 1.5, "#c29a70"));
  box(b, [X0, Y_BALKON - 0.3, zBalkon - 0.08], [5.0, Y_BALKON - 0.16, zBalkon], col(KAYU_TUA));
  for (let x = X0 + 0.2; x < 5.0; x += 0.42) cyl(b, [x, Y_BALKON, zBalkon - 0.06], 0.022, 0.95, col(KAYU), 6);
  box(b, [X0, Y_BALKON + 0.95, zBalkon - 0.1], [5.0, Y_BALKON + 1.02, zBalkon - 0.02], col(KAYU_TUA));
  for (const x of [-6.2, -3.95, 3.95]) {
    cyl(b, [x, 0, zBalkon - 0.12], 0.09, Y_BALKON - 0.16, col(KAYU_TUA), 8);
    rod(b, [x, Y_BALKON - 0.9, zBalkon - 0.12], [x, Y_BALKON - 0.2, ZB + 0.15], 0.04, col(KAYU_TUA), 5);
  }

  // ---- rak dinding belakang (bawah balkon) + rak atas (di balkon) ----
  const zRak = ZB + 0.18;
  for (const x of [-6.05, -4.95, -3.3, -2.2, -1.1, 1.1, 2.2, 3.3, 4.5]) shelf(b, [x, 0, zRak], 0, Math.abs(x) === 4.5 ? 0.9 : 1.1, 3.0, KAYU);
  for (let x = X0 + 0.75; x < 4.9; x += 1.1) shelf(b, [x, Y_BALKON, zRak], 0, 1.1, 2.7, KAYU);
  // buku-buku miring / tergeletak (kesan lama tak tersentuh)
  for (let i = 0; i < 10; i++) {
    const x = -3.6 + r() * 7.2, rak = Math.floor(r() * 3);
    if (Math.abs(x) < 0.6) continue;
    boxC(b, [x, 0.08 + rak * 0.725 + 0.03, zRak + 0.02], [0.22, 0.05, 0.16], col(["#8a3a2a", "#2f5a48", "#24324f", "#a8863a"][i % 4]), r() * 0.6);
  }
  for (let i = 0; i < 6; i++) boxC(b, [-2.6 + r() * 5, 0.04 + i * 0.002, -3.9 + r() * 0.6], [0.26, 0.05, 0.18], col(["#8a3a2a", "#2f5a48", "#c8a04a"][i % 3]), r() * 3);

  // ---- lemari katalog kartu + jam dinding yang berhenti ----
  boxC(b, [0, 0.7, ZB + 0.32], [1.1, 1.4, 0.55], col(KAYU));
  for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) {
    const c: V3 = [-0.39 + i * 0.26, 0.22 + j * 0.26, ZB + 0.6];
    boxC(b, c, [0.22, 0.2, 0.02], col("#8a5a36"));
    boxC(b, [c[0], c[1] - 0.04, c[2] + 0.015], [0.06, 0.02, 0.02], col("#c9a54a"));
  }
  boxC(b, [0.13, 0.48, ZB + 0.78], [0.22, 0.2, 0.36], col("#8a5a36")); // satu laci terbuka
  wallClock(b, [0, 2.25, ZB + 0.03], 0.3);

  // ---- rak dua-muka c (kiri) dan d (kanan): ujungnya menghadap kamera ----
  for (const s of [-1, 1]) {
    const x = s * 4.0;
    for (const zc of [-3.87, -2.8, -1.73]) {
      shelf(b, [x - 0.17, 0, zc], -Math.PI / 2, 1.06, 3.1, KAYU);
      shelf(b, [x + 0.17, 0, zc], Math.PI / 2, 1.06, 3.1, KAYU);
    }
    boxC(b, [x, 1.6, -1.18], [0.72, 3.2, 0.06], col(KAYU_TUA));
    boxC(b, [x, 3.17, -2.8], [0.74, 0.06, 3.26], col(KAYU_TUA));
    sign(b, [x, 2.4, -1.12], s < 0 ? "book" : "star", 0.4, 0.4, 0, "#2f5a48", "#f6efd8");
  }
  // sarang Kraa di atas rak c: lingkar ranting + baut berkilau
  const ranting = col("#7a5a3a");
  for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(0.22 - i * 0.03, 0.045, 5, 12).rotateX(Math.PI / 2), ranting, new THREE.Matrix4().makeTranslation(-4.0, 3.24 + i * 0.04, -3.0));
  for (let i = 0; i < 9; i++) rod(b, [-4.0 + (r() - 0.5) * 0.5, 3.24, -3.0 + (r() - 0.5) * 0.5], [-4.0 + (r() - 0.5) * 0.6, 3.32, -3.0 + (r() - 0.5) * 0.6], 0.012, ranting, 3);
  for (let i = 0; i < 4; i++) cyl(b, [-4.0 + (r() - 0.5) * 0.18, 3.25, -3.0 + (r() - 0.5) * 0.18], 0.025, 0.04, col("#d8dde2"), 6);

  // ---- tangga putar ke balkon ----
  const tc: V3 = [5.8, 0, -4.9];
  cyl(b, tc, 0.06, Y_BALKON + 1.1, col("#3a4248"), 8);
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a = Math.PI - (N - 1 - i) * ((Math.PI * 2) / N);
    const y = ((i + 1) * Y_BALKON) / N;
    boxC(b, [tc[0] + Math.cos(a) * 0.36, y - 0.025, tc[2] + Math.sin(a) * 0.36], [0.64, 0.05, 0.24], col("#5d666e"), -a);
    const p: V3 = [tc[0] + Math.cos(a) * 0.68, y, tc[2] + Math.sin(a) * 0.68];
    cyl(b, p, 0.012, 0.85, col("#3a4248"), 4);
    if (i > 0) {
      const a0 = a - (Math.PI * 2) / N, y0 = (i * Y_BALKON) / N;
      rod(b, [tc[0] + Math.cos(a0) * 0.68, y0 + 0.85, tc[2] + Math.sin(a0) * 0.68], [p[0], y + 0.85, p[2]], 0.018, col("#3a4248"), 5);
    }
  }

  // ---- meja baca (penghalang x -1.4..1.4, z -1.9..-0.6) ----
  const zm = -1.25, ym = 0.66;
  rug(b, [0, 0, -1.0], 4.4, 3.2, "#6a2a32", "#c9a54a");
  boxC(b, [0, ym - 0.03, zm], [2.8, 0.06, 1.3], col(KAYU));
  for (const sx of [-1.3, 1.3]) for (const sz of [-0.55, 0.55]) boxC(b, [sx, (ym - 0.06) / 2, zm + sz], [0.09, ym - 0.06, 0.09], col(KAYU_TUA));
  boxC(b, [0, ym - 0.12, zm], [2.5, 0.1, 1.1], col(KAYU_TUA));
  chair(b, [-0.7, 0, -2.25], 0, KAYU);
  chair(b, [1.95, 0, -0.95], -1.2, KAYU);
  // lampu bankir hijau (selalu menyala: lampu kerja Tawi)
  const lb: V3 = [-0.95, ym, -1.6];
  boxC(b, [lb[0], lb[1] + 0.02, lb[2]], [0.26, 0.04, 0.16], col("#c9a54a"));
  cyl(b, [lb[0], lb[1] + 0.04, lb[2]], 0.012, 0.3, col("#c9a54a"), 6);
  b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.36, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), lam("bankir", () => ({ color: "#2f7a4a", side: THREE.DoubleSide })), new THREE.Matrix4().makeTranslation(lb[0], lb[1] + 0.36, lb[2] + 0.02));
  boxC(b, [lb[0], lb[1] + 0.33, lb[2] + 0.02], [0.32, 0.03, 0.06], glow("#ffe2a0", 2.4));
  lampu.push({ pos: [lb[0], lb[1] + 0.25, lb[2] + 0.12], warna: "#ffdca0", kuat: malam ? 0.9 : 0.45, jarak: 3.5 });
  // buku terbuka, bola dunia, telepon putar, cangkir, kaca pembesar, tumpukan kertas
  for (const s of [-1, 1]) boxC(b, [0.2 + s * 0.15, ym + 0.02, -1.15], [0.28, 0.03, 0.38], col("#f2ead4"), 0, 0, s * -0.08);
  boxC(b, [0.2, ym + 0.005, -1.15], [0.62, 0.012, 0.42], col("#8a3a2a"));
  cyl(b, [1.0, ym, -1.6], 0.08, 0.03, col("#c9a54a"), 10);
  cyl(b, [1.0, ym + 0.03, -1.6], 0.012, 0.16, col("#c9a54a"), 6);
  sphere(b, [1.0, ym + 0.3, -1.6], 0.15, lam("bola-dunia", () => ({ map: globeTex() })), [1, 1, 1], 18);
  b.add(new THREE.TorusGeometry(0.165, 0.008, 4, 24, Math.PI), col("#c9a54a"), new THREE.Matrix4().makeTranslation(1.0, ym + 0.3, -1.6));
  boxC(b, [0.95, ym + 0.05, -0.92], [0.24, 0.1, 0.22], col("#24282c"));
  rod(b, [0.84, ym + 0.13, -0.92], [1.06, ym + 0.13, -0.92], 0.025, col("#24282c"), 6);
  cyl(b, [0.95, ym + 0.1, -0.86], 0.06, 0.012, col("#d8d4c8"), 12);
  lathe(b, [[0.045, 0], [0.05, 0.1], [0.001, 0.1]], col("#e8dcc0"), [-0.4, ym, -0.85], 10);
  b.add(new THREE.TorusGeometry(0.06, 0.01, 4, 16).rotateX(Math.PI / 2), col("#c9a54a"), new THREE.Matrix4().makeTranslation(0.55, ym + 0.012, -0.82));
  rod(b, [0.61, ym + 0.012, -0.82], [0.76, ym + 0.012, -0.76], 0.014, col(KAYU_TUA), 5);
  for (let i = 0; i < 5; i++) boxC(b, [-0.35 + r() * 0.1, ym + 0.006 + i * 0.006, -1.45 + r() * 0.1], [0.24, 0.004, 0.32], col("#f4efe2"), r() * 0.5);

  // ---- papan petunjuk misteri di dinding kiri ----
  const pz = -2.2, py = 1.9;
  boxC(b, [X0 + 0.05, py, pz], [0.06, 1.55, 2.45], col(KAYU));
  quad(b, [X0 + 0.085, py, pz], 2.35, 1.45, lam("papan-petunjuk", () => ({ map: papanTex() })), Math.PI / 2);
  lamp(b, [X0 + 0.1, py + 1.05, pz], "wall", Math.PI / 2, "#ffe0a0");
  if (malam) lampu.push({ pos: [X0 + 0.3, py + 0.9, pz], warna: "#ffd9a0", kuat: 0.6, jarak: 3 });
  // kursi baca dekat jendela kiri + lampu lantai
  chair(b, [-5.7, 0, 0.6], Math.PI * 0.6, "#7a3a3a");
  const ll = lamp(b, [-6.3, 0, -0.1], "floor", 0, "#ffe2a8");
  if (malam) lampu.push({ pos: ll, warna: "#ffd9a0", kuat: 0.7, jarak: 4 });

  // ---- lampu gantung (menyala di senja/malam) ----
  for (const [x, z] of [[-2.2, -0.4], [2.2, -0.4], [0, 2.2]] as const) {
    rod(b, [x, H - 0.05, z], [x, 4.0, z], 0.008, col("#3d4148"), 4);
    const p = lamp(b, [x, 4.6, z], "pendant", 0, malam ? "#ffe2a8" : "#bdb8a8");
    if (malam) lampu.push({ pos: p, warna: "#ffd9a0", kuat: 0.8, jarak: 6 });
  }

  // ---- cahaya jendela atap: berkas berdebu + genangan cahaya + lumut & tunas di lantai yang rusak ----
  const berkas = buatBerkas(warnaSinar, sinar.kuat);
  root.add(berkas);
  const mGenangan = new THREE.MeshBasicMaterial({ map: genanganTex(), color: warnaSinar.clone().multiplyScalar(sinar.kuat * 0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const genangan = new THREE.Mesh(new THREE.PlaneGeometry(JEJAK[2] - JEJAK[0], JEJAK[3] - JEJAK[1]).rotateX(-Math.PI / 2), mGenangan);
  genangan.position.set((JEJAK[0] + JEJAK[2]) / 2, 0.012, (JEJAK[1] + JEJAK[3]) / 2);
  genangan.layers.set(NOINK);
  root.add(genangan);
  const cx = (JEJAK[0] + JEJAK[2]) / 2, cz = (JEJAK[1] + JEJAK[3]) / 2;
  for (const [dx, dz, w] of [[0.6, -0.3, 0.7], [-0.5, 0.25, 0.5], [0.1, 0.5, 0.4]] as const) flat(b, [cx + dx, 0.004, cz + dz], w, 0.14, col("#3a2a1c"), 0.1);
  lumut(b, [cx + 0.5, 0.006, cz - 0.2], 1.2, 0.8, 950);
  for (let i = 0; i < 14; i++) rumpun(b, cx + 0.2 + (r() - 0.5) * 1.4, cz - 0.1 + (r() - 0.5) * 0.9, 0.18, r);
  tree(b, [cx + 0.75, 0, cz - 0.35], "bush", 0.8, 6);
  // debu melayang di dalam berkas (posisi murni dari t)
  const ND = 150;
  const debuBase = new Float32Array(ND * 4);
  for (let i = 0; i < ND; i++) { debuBase[i * 4] = r(); debuBase[i * 4 + 1] = r(); debuBase[i * 4 + 2] = 0.15 + r() * 0.85; debuBase[i * 4 + 3] = r() * 6.28; }
  const debuPos = new Float32Array(ND * 3);
  const debuGeo = new THREE.BufferGeometry();
  debuGeo.setAttribute("position", new THREE.BufferAttribute(debuPos, 3));
  const debu = new THREE.Points(debuGeo, new THREE.PointsMaterial({ color: warnaSinar.clone().multiplyScalar(1.6), size: 0.03, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  debu.layers.set(NOINK);
  debu.frustumCulled = false;
  root.add(debu);
  const aturDebu = (t: number) => {
    for (let i = 0; i < ND; i++) {
      const u = debuBase[i * 4], v = debuBase[i * 4 + 1], h = debuBase[i * 4 + 2], ph = debuBase[i * 4 + 3];
      const yy = (((h * H + Math.sin(t * 0.17 + ph) * 0.35 - t * 0.04) % H) + H) % H; // turun pelan, berputar
      const k = 1 - yy / H; // 0 di atap, 1 di lantai
      const x0 = LUBANG[0] + (JEJAK[0] - LUBANG[0]) * k, x1 = LUBANG[2] + (JEJAK[2] - LUBANG[2]) * k;
      const z0 = LUBANG[1] + (JEJAK[1] - LUBANG[1]) * k, z1 = LUBANG[3] + (JEJAK[3] - LUBANG[3]) * k;
      debuPos[i * 3] = x0 + (x1 - x0) * u + Math.sin(t * 0.3 + ph) * 0.12;
      debuPos[i * 3 + 1] = yy + 0.05;
      debuPos[i * 3 + 2] = z0 + (z1 - z0) * v + Math.cos(t * 0.23 + ph * 1.3) * 0.12;
    }
    (debuGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  };
  aturDebu(0);

  // ---- noda air & retak plester di dinding (kesan tua) ----
  for (const [x, y] of [[-5.2, 5.4], [2.8, 5.8], [6.0, 4.6]] as const) sphere(b, [x, y, ZB + 0.005], 0.5 + r() * 0.3, col("#c4b89c"), [1.4, 1, 0.02], 8);
  for (let i = 0; i < 4; i++) sulur(b, [X0 + 0.15, H - 0.2, 0.6 + i * 0.55], 0.8 + r() * 1.6, 960 + i);
  // sudut ruang dekat kamera: tumpukan buku & peti
  for (let i = 0; i < 6; i++) boxC(b, [5.3, 0.06 + i * 0.1, 3.4], [0.36 - i * 0.02, 0.09, 0.26], col(["#8a3a2a", "#2f5a48", "#24324f"][i % 3]), i * 0.2);
  b.build(root);
  aturBayangan(root);

  return {
    root,
    lampu,
    perbarui: (t, kamera, keadaan) => {
      pintu.atur(keadaan?.pintu ?? 0);
      cullRumahBoneka(root, kamera);
      aturDebu(t);
    },
  };
});
