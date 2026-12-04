// BOW: pelayan hotel beroda satu. Badan kerucut ramping biru tua (jas berekor) dengan dada kemeja putih dan
// kancing emas, dasi kupu-kupu logam emas, kepala bulat seperti tudung saji dengan wajah LED oval dan kenop
// emas, sarung tangan putih, serbet tersampir di tangan kiri. Menyeimbangkan diri di atas satu roda.
import * as THREE from "three";
import { cariRobot } from "..";
import type { KeadaanRobot } from "../../mesin/keadaan";
import { Batch, boxC, cyl, mat4, part, rata, sphere } from "../../panggung/bahan";
import { LayarLED } from "../../panggung/LayarLED";
import { Lengan, bahasaTubuh, buatRoda, gerakLengan, type RigRobot } from "./bagian";

const NAVY = "#24345c", NAVY_TUA = "#18233f", PUTIH = "#f4f1ea", EMAS = "#d4a83a", GELAP = "#2a2e33", HITAM = "#11151a";
const R_RODA = 0.16;
/** profil badan (jari-jari, tinggi): lebar di bawah, ramping di bahu */
const PROFIL: [number, number][] = [[0.0, 0.26], [0.25, 0.28], [0.29, 0.36], [0.27, 0.55], [0.22, 0.82], [0.17, 1.05], [0.13, 1.2], [0.0, 1.24]];
/** jari-jari badan pada tinggi y (interpolasi profil) */
const jari = (y: number) => {
  for (let i = 1; i < PROFIL.length; i++) {
    const [r0, y0] = PROFIL[i - 1], [r1, y1] = PROFIL[i];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-6, y1 - y0);
  }
  return 0;
};
const Y_KEPALA = 1.44, R_KEPALA = 0.16;

export const buatBow = (): RigRobot => {
  const info = cariRobot("bow");
  const root = new THREE.Group();
  const tubuh = new THREE.Group();
  root.add(tubuh);

  const b = new Batch();
  b.add(new THREE.LatheGeometry(PROFIL.map(([r, y]) => new THREE.Vector2(r, y)), 10), rata(NAVY));
  // dada kemeja putih (potongan lathe di depan, sedikit lebih besar)
  const dada = PROFIL.filter(([, y]) => y >= 0.8).map(([r, y]) => new THREE.Vector2(r * 1.012 + 0.002, y));
  b.add(new THREE.LatheGeometry(dada, 6, -0.45, 0.9), rata(PUTIH));
  // kancing emas
  for (const y of [0.74, 0.64, 0.54]) sphere(b, [0, y, jari(y) + 0.004], 0.016, rata(EMAS), [1, 1, 0.6], 6);
  // ekor jas di belakang
  for (const sx of [-1, 1]) boxC(b, [sx * 0.06, 0.5, -jari(0.5) - 0.01], [0.1, 0.34, 0.02], rata(NAVY_TUA), sx * 0.12, -0.08);
  // sabuk roda (spatbor) + leher
  b.add(new THREE.TorusGeometry(R_RODA + 0.03, 0.025, 4, 12, Math.PI).rotateY(Math.PI / 2), rata(NAVY_TUA), mat4([0, R_RODA, 0]));
  cyl(b, [0, 1.2, 0], 0.05, 0.1, rata(GELAP), 8);
  // dasi kupu-kupu emas: dua sayap kerucut + simpul
  for (const sx of [-1, 1]) b.add(new THREE.ConeGeometry(0.035, 0.07, 4).rotateZ((sx * Math.PI) / 2).translate(sx * 0.035, 0, 0), rata(EMAS), mat4([0, 1.27, 0.07]));
  sphere(b, [0, 1.27, 0.075], 0.017, rata(EMAS), [1, 1, 1], 6);
  // kepala: tudung saji + bingkai wajah + kenop
  sphere(b, [0, Y_KEPALA, 0], R_KEPALA, rata(NAVY), [1, 1, 0.95], 12);
  b.add(new THREE.TorusGeometry(R_KEPALA * 0.98, 0.012, 4, 16).rotateX(Math.PI / 2), rata(EMAS), mat4([0, Y_KEPALA - 0.09, 0]));
  b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 18).rotateX(Math.PI / 2).scale(1, 0.82, 1), rata(HITAM), mat4([0, Y_KEPALA, R_KEPALA - 0.035]));
  cyl(b, [0, Y_KEPALA + R_KEPALA - 0.01, 0], 0.012, 0.025, rata(EMAS), 6);
  sphere(b, [0, Y_KEPALA + R_KEPALA + 0.025, 0], 0.02, rata(EMAS), [1, 1, 1], 6);
  b.build(tubuh);

  const layar = new LayarLED(info.wajah!, info.warnaLED, 0.24, 0.19);
  layar.mesh.position.set(0, Y_KEPALA, R_KEPALA + 0.004);
  tubuh.add(layar.mesh);

  // satu roda (tidak ikut condong badan: roda di root)
  const roda = buatRoda(R_RODA, 0.08, GELAP, EMAS);
  roda.position.set(0, R_RODA, 0);
  root.add(roda);

  // lengan bersarung tangan; serbet tersampir di tangan kiri
  const kanan = new Lengan(0.3, 0.28, 0.022, NAVY, PUTIH, "sarung", -1);
  const kiri = new Lengan(0.3, 0.28, 0.022, NAVY, PUTIH, "sarung", 1);
  kanan.bahu.position.set(-jari(1.16) - 0.01, 1.16, 0);
  kiri.bahu.position.set(jari(1.16) + 0.01, 1.16, 0);
  tubuh.add(kanan.bahu, kiri.bahu);
  kiri.ujung.add(part(new THREE.BoxGeometry(0.08, 0.13, 0.012).translate(0, -0.05, 0), rata(PUTIH)));
  // istirahat: kanan lurus di samping, kiri terlipat di depan perut (gaya pelayan)
  const diam = { kanan: new THREE.Vector3(-0.04, -0.5, 0.07), kiri: new THREE.Vector3(-0.16, -0.32, 0.24) };

  return {
    id: "bow",
    root,
    pegangan: kanan.ujung,
    layar,
    puncak: () => 1.68,
    perbarui: (k: KeadaanRobot) => {
      const { condong, pantul } = bahasaTubuh(k);
      // menyeimbangkan diri: ayun kecil terus-menerus, lebih besar saat melaju
      tubuh.position.y = pantul;
      tubuh.rotation.x = condong * 0.6 + Math.sin(k.t * 3.1 + k.seed) * 0.012 + 0.06 * k.laju;
      tubuh.rotation.z = Math.sin(k.t * 2.3 + k.seed) * 0.008;
      roda.rotation.x = k.jarak / R_RODA;
      gerakLengan(root, tubuh, kanan, kiri, k, diam);
      layar.perbarui({ ekspresi: k.ekspresi, buka: k.buka, bicara: k.bicara, lihat: k.lihat, t: k.t, daya: k.daya });
    },
  };
};
