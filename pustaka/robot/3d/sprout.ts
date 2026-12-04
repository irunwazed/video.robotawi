// SPROUT: robot kebun berkaki empat. Badan kotak hijau lebar dengan panel wajah LED lebar di depan, kubah rumah
// kaca berisi tanaman di punggung (tanaman bergoyang pelan), lengan capit di kanan (memegang) dan lengan penyiram
// di kiri. Jalan derap (kaki diagonal berpasangan), pelan dan berat.
import * as THREE from "three";
import { cariRobot } from "..";
import type { KeadaanRobot } from "../../mesin/keadaan";
import { Batch, boxC, cyl, glass, mat4, rata, sphere } from "../../panggung/bahan";
import { LayarLED } from "../../panggung/LayarLED";
import { Kaki, Lengan, bahasaTubuh, gerakLengan, kotakTumpul, type RigRobot } from "./bagian";

const HIJAU = "#8fbf7a", HIJAU_TUA = "#4f7d4a", DAUN = "#5fae4e", KREM = "#efe6d2", GELAP = "#33403a", TANAH = "#6b4a32", TERRA = "#c4683a";
const ALAS = 0.5, ATAS = 1.02, LEBAR = 0.86, DALAM = 0.9;

export const buatSprout = (): RigRobot => {
  const info = cariRobot("sprout");
  const root = new THREE.Group();
  const tubuh = new THREE.Group();
  root.add(tubuh);

  const b = new Batch();
  b.add(kotakTumpul(LEBAR, ATAS - ALAS, DALAM, 0.08, 2).translate(0, (ALAS + ATAS) / 2, 0), rata(HIJAU));
  // perut gelap + bumper krem di depan
  boxC(b, [0, ALAS + 0.02, 0], [LEBAR - 0.1, 0.04, DALAM - 0.1], rata(GELAP));
  b.add(kotakTumpul(LEBAR + 0.02, 0.07, 0.08, 0.03, 1).translate(0, ALAS + 0.08, DALAM / 2 - 0.02), rata(KREM));
  // bingkai panel wajah
  b.add(kotakTumpul(0.58, 0.27, 0.03, 0.03, 1).translate(0, info.tinggiMata, DALAM / 2 + 0.002), rata(GELAP));
  // ventilasi samping (bentuk daun)
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) boxC(b, [sx * (LEBAR / 2 + 0.003), 0.72 + i * 0.07, -0.1], [0.01, 0.025, 0.3], rata(HIJAU_TUA));
  // pangkal kaki
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) sphere(b, [sx * 0.34, ALAS + 0.04, sz * 0.3], 0.06, rata(GELAP), [1, 1, 1], 8);
  // kubah rumah kaca: cincin dasar, tanah, kaca
  const kz = -0.1;
  cyl(b, [0, ATAS, kz], 0.4, 0.05, rata(KREM), 16);
  cyl(b, [0, ATAS + 0.05, kz], 0.37, 0.025, rata(TANAH), 16);
  b.build(tubuh);

  const kaca = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), glass("#d6f2e2", 0.26));
  kaca.position.set(0, ATAS + 0.05, kz);
  kaca.renderOrder = 2;
  tubuh.add(kaca);

  // tanaman di dalam kubah (satu grup yang bergoyang)
  const tanaman = new THREE.Group();
  tanaman.position.set(0, ATAS + 0.07, kz);
  tubuh.add(tanaman);
  const t = new Batch();
  // tomat: batang + rumpun daun + buah merah
  cyl(t, [-0.14, 0, 0.04], 0.012, 0.2, rata(HIJAU_TUA), 5);
  for (const [x, y, z, r] of [[-0.14, 0.2, 0.04, 0.07], [-0.2, 0.15, 0.0, 0.05], [-0.09, 0.14, 0.09, 0.05]] as const) sphere(t, [x, y, z], r, rata(DAUN), [1, 0.8, 1], 6);
  for (const [x, y, z] of [[-0.18, 0.11, 0.08], [-0.1, 0.18, 0.12], [-0.21, 0.19, 0.05]] as const) sphere(t, [x, y, z], 0.025, rata("#e0442e"), [1, 1, 1], 6);
  // tunas dua daun
  cyl(t, [0.12, 0, 0.1], 0.008, 0.1, rata(HIJAU_TUA), 5);
  for (const sx of [-1, 1]) t.add(new THREE.SphereGeometry(0.04, 6, 4).scale(1, 0.3, 0.6), rata(DAUN), mat4([0.12 + sx * 0.035, 0.11, 0.1], 0, [1, 1, 1], 0, sx * 0.4));
  // bunga kuning tinggi
  cyl(t, [0.08, 0, -0.13], 0.008, 0.26, rata(HIJAU_TUA), 5);
  sphere(t, [0.08, 0.27, -0.13], 0.035, rata("#ffd23f"), [1, 0.6, 1], 6);
  sphere(t, [0.08, 0.285, -0.13], 0.014, rata(TERRA), [1, 1, 1], 5);
  // rumput rendah
  for (let i = 0; i < 6; i++) { const a = i * 1.1; t.add(new THREE.ConeGeometry(0.02, 0.07, 4), rata(DAUN), mat4([Math.sin(a) * 0.24, 0.035, Math.cos(a) * 0.2])); }
  t.build(tanaman);

  const layar = new LayarLED(info.wajah!, info.warnaLED, 0.5, 0.2);
  layar.mesh.position.set(0, info.tinggiMata, DALAM / 2 + 0.019);
  tubuh.add(layar.mesh);

  // empat kaki (lutut menekuk ke luar dan ke atas)
  const kaki = [] as { k: Kaki; fase: number }[];
  let i = 0;
  for (const sz of [1, -1]) for (const sx of [-1, 1]) {
    const k = new Kaki(
      tubuh, new THREE.Vector3(sx * 0.34, ALAS + 0.04, sz * 0.3), new THREE.Vector3(sx * 0.44, 0.03, sz * 0.36), 0.3, 0.34,
      new THREE.Vector3(sx, 0.7, 0).normalize(), 0.034, GELAP, HIJAU_TUA, KREM, new THREE.CylinderGeometry(0.075, 0.085, 0.035, 8),
    );
    // derap: kiri-depan & kanan-belakang sefase
    kaki.push({ k, fase: (i === 0 || i === 3) ? 0 : Math.PI });
    i++;
  }

  // lengan: kanan capit (memegang), kiri penyiram
  const kanan = new Lengan(0.26, 0.24, 0.024, GELAP, KREM, "capit", -1);
  const kiri = new Lengan(0.26, 0.24, 0.024, GELAP, TERRA, "penyiram", 1);
  kanan.bahu.position.set(-0.3, 0.66, DALAM / 2 - 0.02);
  kiri.bahu.position.set(0.3, 0.66, DALAM / 2 - 0.02);
  tubuh.add(kanan.bahu, kiri.bahu);

  return {
    id: "sprout",
    root,
    pegangan: kanan.ujung,
    layar,
    puncak: () => 1.5,
    perbarui: (k: KeadaanRobot) => {
      const { condong, pantul } = bahasaTubuh(k);
      const naik = pantul + Math.abs(Math.sin(k.fase * 2)) * 0.015 * k.laju + Math.sin(k.t * 1.6 + k.seed) * 0.004;
      tubuh.position.y = naik;
      tubuh.rotation.x = condong * 0.6;
      tubuh.rotation.z = Math.sin(k.fase) * 0.015 * k.laju;
      kaki.forEach(({ k: kk, fase }) => kk.perbarui(k.fase + fase, k.laju, 0.13, 0.08, naik));
      // tanaman bergoyang (lebih banyak saat berjalan)
      tanaman.rotation.z = Math.sin(k.t * 1.1 + k.seed) * 0.04 + Math.sin(k.fase) * 0.05 * k.laju;
      tanaman.rotation.x = Math.sin(k.t * 0.8 + 1 + k.seed) * 0.03;
      gerakLengan(root, tubuh, kanan, kiri, k);
      layar.perbarui({ ekspresi: k.ekspresi, buka: k.buka, bicara: k.bicara, lihat: k.lihat, t: k.t, daya: k.daya });
    },
  };
};
