// KRAA: burung gagak (bukan robot, tanpa layar LED). Low-poly hitam kebiruan. Paruh bawah membuka saat bersuara
// (badan ikut mengangguk tiap "Kraa!"), kepala menoleh mengikuti lirikan, sayap mengepak saat di udara, dan
// bahasa tubuh menggantikan wajah: kaget = bulu mengembang, marah = kepala maju + sayap setengah terbuka,
// sedih/ngantuk = kepala tertunduk, bingung/curiga = kepala miring. Benda dipegang di ujung paruh.
import * as THREE from "three";
import type { KeadaanRobot } from "../../mesin/keadaan";
import { Batch, mat4, part, rata, rod, sphere } from "../../panggung/bahan";
import { bahasaTubuh, type RigRobot } from "./bagian";

const BULU = "#2a2a36", KILAP = "#3d4160", PARUH = "#3a3a42", KAKI = "#24242c";

export const buatKraa = (): RigRobot => {
  const root = new THREE.Group();
  const tubuh = new THREE.Group();
  root.add(tubuh);

  // badan miring (dada naik, ekor turun)
  const badan = new THREE.Group();
  badan.position.set(0, 0.15, 0);
  badan.rotation.x = -0.35;
  tubuh.add(badan);
  const b = new Batch();
  sphere(b, [0, 0, 0], 0.1, rata(BULU), [0.85, 0.82, 1.45], 9);
  b.add(new THREE.BoxGeometry(0.1, 0.014, 0.16), rata(BULU), mat4([0, -0.02, -0.19], 0, [1, 1, 1], 0.25));
  b.add(new THREE.BoxGeometry(0.06, 0.012, 0.06), rata(KILAP), mat4([0, -0.015, -0.27], 0, [1, 1, 1], 0.25));
  b.build(badan);

  // sayap: berporos di bahu, terlipat di sisi badan
  const sayap = [-1, 1].map((sx) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.07, 0.03, 0.04);
    const w = new Batch();
    w.add(new THREE.BoxGeometry(0.018, 0.08, 0.2).translate(0, -0.03, -0.07), rata(KILAP));
    w.add(new THREE.BoxGeometry(0.014, 0.05, 0.1).translate(0, -0.05, -0.19), rata(BULU));
    w.build(g);
    badan.add(g);
    return { g, sx };
  });

  // kaki + jari
  const k = new Batch();
  for (const sx of [-1, 1]) {
    rod(k, [sx * 0.03, 0.09, 0.0], [sx * 0.034, 0.0, 0.01], 0.007, rata(KAKI), 4);
    for (const a of [-0.5, 0, 0.5]) k.add(new THREE.BoxGeometry(0.006, 0.006, 0.04).translate(0, 0, 0.02), rata(KAKI), mat4([sx * 0.034, 0.004, 0.01], a));
    k.add(new THREE.BoxGeometry(0.006, 0.006, 0.03).translate(0, 0, -0.015), rata(KAKI), mat4([sx * 0.034, 0.004, 0.01]));
  }
  k.build(tubuh);

  // kepala dengan paruh, mata berkilau; paruh bawah berengsel
  const kepala = new THREE.Group();
  kepala.position.set(0, 0.25, 0.09);
  tubuh.add(kepala);
  const h = new Batch();
  sphere(h, [0, 0, 0], 0.062, rata(BULU), [0.9, 0.95, 1.05], 8);
  h.add(new THREE.ConeGeometry(0.022, 0.085, 5).rotateX(Math.PI / 2), rata(PARUH), mat4([0, 0.005, 0.09]));
  for (const sx of [-1, 1]) {
    sphere(h, [sx * 0.04, 0.018, 0.035], 0.012, rata("#0a0a0c"), [1, 1, 1], 6);
    sphere(h, [sx * 0.046, 0.024, 0.042], 0.004, rata("#ffffff"), [1, 1, 1], 4);
  }
  h.build(kepala);
  const rahang = new THREE.Group();
  rahang.position.set(0, -0.012, 0.05);
  rahang.add(part(new THREE.ConeGeometry(0.016, 0.07, 4).rotateX(Math.PI / 2).translate(0, 0, 0.035), rata(PARUH)));
  kepala.add(rahang);
  const pegangan = new THREE.Group();
  pegangan.position.set(0, -0.01, 0.13);
  kepala.add(pegangan);

  return {
    id: "kraa",
    root,
    pegangan,
    layar: null,
    puncak: () => 0.36,
    perbarui: (s: KeadaanRobot) => {
      const { pantul } = bahasaTubuh(s);
      const e = s.ekspresi;
      const lama = Math.max(0, s.t - s.sejak / 30);
      const diUdara = s.pos[1] > 0.02;
      // lompatan kecil saat berjalan
      tubuh.position.y = Math.abs(Math.sin(s.fase)) * 0.04 * s.laju + pantul;
      // mengembang (kaget), menyusut (takut)
      const kembang = e === "kaget" ? 1 + 0.14 * Math.max(0, 1 - lama * 1.5) : e === "takut" ? 0.92 : 1;
      badan.scale.setScalar(kembang);
      // badan mengangguk saat bersuara
      tubuh.rotation.x = (e === "marah" ? 0.12 : e === "takut" ? -0.08 : 0) + s.bicara * 0.18;
      // kepala: menoleh mengikuti lirikan, miring saat bingung/curiga, tunduk saat sedih
      kepala.rotation.y = Math.max(-0.9, Math.min(0.9, s.lihat[0] * 0.8)) + Math.sin(s.t * 0.9 + s.seed) * 0.15;
      kepala.rotation.z = e === "bingung" ? 0.35 : e === "curiga" ? 0.22 : 0;
      kepala.rotation.x = e === "sedih" || e === "ngantuk" || e === "lemah" ? 0.45 : s.lihat[1] * 0.3;
      kepala.position.z = 0.09 + (e === "marah" ? 0.025 : 0) + s.bicara * 0.015;
      rahang.rotation.x = s.bicara > 0.02 ? 0.12 + s.bicara * 0.55 : 0;
      // sayap: kepak di udara, setengah terbuka saat marah/kaget, terlipat saat diam
      const buka = diUdara ? 0.7 + 0.65 * Math.sin(s.t * 28) : e === "marah" ? 0.35 : e === "kaget" ? 0.5 * Math.max(0, 1 - lama * 2) : 0.04;
      sayap.forEach(({ g, sx }) => (g.rotation.z = sx * buka));
    },
  };
};
