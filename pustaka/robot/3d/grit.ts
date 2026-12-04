// GRIT: montir berkaki enam. Badan segi enam oranye berkarat dengan pita hazard, kepala-visor di depan berisi
// layar LED lebar, kedok las di atas kepala (turun setengah saat marah/fokus = "alis"), lampu kerja, enam kaki
// laba-laba (gaya tripod), lengan capit di kanan (memegang) dan lengan las menyala di kiri.
import * as THREE from "three";
import { cariRobot } from "..";
import type { KeadaanRobot } from "../../mesin/keadaan";
import { Batch, boxC, cyl, mat4, part, rata, sphere } from "../../panggung/bahan";
import { LayarLED } from "../../panggung/LayarLED";
import { Kaki, Lengan, bahasaTubuh, gerakLengan, kotakTumpul, lampu, type RigRobot } from "./bagian";

const KARAT = "#c8642c", KARAT_TUA = "#8a4520", GELAP = "#33383d", KUNING = "#f2c230", HITAM = "#1c1f22", ABU = "#8c959c";
const Y_BADAN = 0.42, T_BADAN = 0.28;

export const buatGrit = (): RigRobot => {
  const info = cariRobot("grit");
  const root = new THREE.Group();
  const tubuh = new THREE.Group();
  root.add(tubuh);

  const b = new Batch();
  // badan segi enam (sisi datar menghadap depan)
  b.add(new THREE.CylinderGeometry(0.42, 0.46, T_BADAN, 6).rotateY(Math.PI / 6), rata(KARAT), mat4([0, Y_BADAN + T_BADAN / 2, 0]));
  b.add(new THREE.CylinderGeometry(0.36, 0.4, 0.05, 6).rotateY(Math.PI / 6), rata(GELAP), mat4([0, Y_BADAN + T_BADAN + 0.025, 0]));
  b.add(new THREE.CylinderGeometry(0.4, 0.34, 0.06, 6).rotateY(Math.PI / 6), rata(GELAP), mat4([0, Y_BADAN - 0.03, 0]));
  // pita hazard di sisi belakang + bercak karat
  for (let i = 0; i < 6; i++) boxC(b, [-0.15 + i * 0.06, Y_BADAN + 0.08, -0.395], [0.03, 0.06, 0.01], rata(i % 2 ? HITAM : KUNING), 0, 0, 0.6);
  for (const [x, y, z, ry] of [[0.33, 0.6, 0.12, 1.05], [-0.3, 0.52, -0.14, -2.1], [0.12, 0.64, -0.38, 0]] as const) boxC(b, [x, y, z], [0.1, 0.06, 0.012], rata(KARAT_TUA), ry);
  // tabung knalpot kecil di belakang
  cyl(b, [-0.2, Y_BADAN + T_BADAN, -0.22], 0.028, 0.16, rata(GELAP), 8);
  // kepala-visor
  b.add(kotakTumpul(0.52, 0.27, 0.24, 0.04, 1).translate(0, info.tinggiMata, 0.3), rata(KARAT));
  b.add(kotakTumpul(0.48, 0.245, 0.03, 0.025, 1).translate(0, info.tinggiMata, 0.415), rata(HITAM));
  b.build(tubuh);
  // engsel kedok las (silinder rebah sepanjang sumbu x)
  const engsel = part(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8).rotateZ(Math.PI / 2), rata(GELAP), [0, info.tinggiMata + 0.14, 0.4]);
  tubuh.add(engsel);

  // kedok las: berporos di engsel, terangkat ke belakang; turun setengah saat marah/fokus
  const kedok = new THREE.Group();
  kedok.position.set(0, info.tinggiMata + 0.14, 0.4);
  kedok.add(part(kotakTumpul(0.5, 0.2, 0.025, 0.02, 1).translate(0, -0.1, 0.02), rata("#20282e")));
  kedok.add(part(new THREE.BoxGeometry(0.3, 0.05, 0.01).translate(0, -0.1, 0.035), rata("#3a5560")));
  tubuh.add(kedok);

  // lampu kerja di kepala kiri atas
  const lampuKerja = lampu(0.022, "#ffe7a6", 2.6);
  lampuKerja.position.set(0.21, info.tinggiMata + 0.16, 0.32);
  tubuh.add(lampuKerja, part(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 8), rata(GELAP), [0.21, info.tinggiMata + 0.14, 0.32]));

  const layar = new LayarLED(info.wajah!, info.warnaLED, 0.44, 0.2);
  layar.mesh.position.set(0, info.tinggiMata, 0.432);
  tubuh.add(layar.mesh);

  // enam kaki laba-laba, gaya tripod: (kiri-depan, kanan-tengah, kiri-belakang) bergantian dengan sisanya
  const kaki: { k: Kaki; fase: number }[] = [];
  for (const sx of [1, -1]) for (const [j, sz] of [[0, 1], [1, 0], [2, -1]] as const) {
    // paha panjang supaya lutut naik di atas badan (siluet laba-laba)
    const pangkal = new THREE.Vector3(sx * 0.3, Y_BADAN + 0.08, sz * 0.2);
    const pijak = new THREE.Vector3(sx * 0.74, 0.02, sz * 0.46);
    const k = new Kaki(tubuh, pangkal, pijak, 0.5, 0.68, new THREE.Vector3(sx * 0.1, 1, 0).normalize(), 0.026, GELAP, ABU, KUNING, new THREE.SphereGeometry(0.03, 6, 4));
    const tripodA = (sx === 1 && j !== 1) || (sx === -1 && j === 1);
    kaki.push({ k, fase: tripodA ? 0 : Math.PI });
  }

  // lengan: kanan capit (memegang), kiri las menyala
  const kanan = new Lengan(0.24, 0.22, 0.022, GELAP, ABU, "capit", -1);
  const kiri = new Lengan(0.24, 0.22, 0.022, GELAP, ABU, "alat", 1);
  kanan.bahu.position.set(-0.2, 0.56, 0.36);
  kiri.bahu.position.set(0.2, 0.56, 0.36);
  tubuh.add(kanan.bahu, kiri.bahu);

  return {
    id: "grit",
    root,
    pegangan: kanan.ujung,
    layar,
    puncak: () => 1.0,
    perbarui: (k: KeadaanRobot) => {
      const { condong, pantul } = bahasaTubuh(k);
      const naik = pantul + Math.abs(Math.sin(k.fase * 2)) * 0.012 * k.laju + Math.sin(k.t * 2.2 + k.seed) * 0.003;
      tubuh.position.y = naik;
      tubuh.rotation.x = condong * 0.7;
      tubuh.rotation.z = Math.sin(k.fase * 2) * 0.012 * k.laju;
      kaki.forEach(({ k: kk, fase }) => kk.perbarui(k.fase + fase, k.laju, 0.12, 0.09, naik));
      // kedok: terangkat seperti pet (-1,45 rad) atau sedikit turun menutup tepi atas layar ("alis" marah/fokus)
      const lama = Math.min(1, Math.max(0, (k.t - k.sejak / 30) * 3));
      const turun = k.ekspresi === "marah" || k.ekspresi === "fokus" || k.ekspresi === "curiga" ? lama : 0;
      kedok.rotation.x = -1.45 + 0.4 * turun;
      gerakLengan(root, tubuh, kanan, kiri, k);
      layar.perbarui({ ekspresi: k.ekspresi, buka: k.buka, bicara: k.bicara, lihat: k.lihat, t: k.t, daya: k.daya });
    },
  };
};
