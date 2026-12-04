// PIP: drone antar paket kecil. Bola kuning Ø34 cm dengan wajah LED bundar, 4 baling-baling berpelindung
// (konfigurasi X), antena berlampu, lampu ekor, dan kait pengantar di bawah badan (memegang benda).
// pos = pusat badan (melayang); badan menukik ke depan saat terbang cepat.
import * as THREE from "three";
import { cariRobot } from "..";
import type { KeadaanRobot } from "../../mesin/keadaan";
import { Batch, cyl, mat4, part, rata, rod, sphere } from "../../panggung/bahan";
import { LayarLED } from "../../panggung/LayarLED";
import { Lengan, bahasaTubuh, buatRotor, gerakLengan, lampu, type RigRobot } from "./bagian";

const KUNING = "#ffd23f", GELAP = "#2f353b", ABU = "#9aa3ab", HITAM = "#14181b";
const R = 0.17;

export const buatPip = (): RigRobot => {
  const info = cariRobot("pip");
  const root = new THREE.Group();
  const tubuh = new THREE.Group();
  root.add(tubuh);

  const b = new Batch();
  sphere(b, [0, 0, 0], R, rata(KUNING), [1, 0.94, 1], 14);
  // cincin bawah (sambungan cangkang) + perut gelap
  b.add(new THREE.TorusGeometry(R * 0.86, 0.012, 4, 18).rotateX(Math.PI / 2), rata(GELAP), mat4([0, -0.085, 0]));
  sphere(b, [0, -0.1, 0], R * 0.62, rata(GELAP), [1, 0.5, 1], 10);
  // layar wajah: bingkai tabung pendek yang menjorok dari bola
  b.add(new THREE.CylinderGeometry(0.118, 0.118, 0.08, 20).rotateX(Math.PI / 2), rata(HITAM), mat4([0, 0, R - 0.025]));
  // lengan rotor X + pelindung baling-baling
  const pusatRotor: [number, number][] = [];
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    const x = Math.sin(a) * 0.3, z = Math.cos(a) * 0.3;
    rod(b, [Math.sin(a) * 0.12, 0.05, Math.cos(a) * 0.12], [x, 0.09, z], 0.016, rata(GELAP), 6);
    cyl(b, [x, 0.07, z], 0.028, 0.045, rata(GELAP), 8);
    b.add(new THREE.TorusGeometry(0.125, 0.009, 4, 18).rotateX(Math.PI / 2), rata(KUNING), mat4([x, 0.115, z]));
    pusatRotor.push([x, z]);
  }
  // antena
  rod(b, [0.04, R * 0.9, -0.04], [0.06, R * 0.9 + 0.1, -0.06], 0.006, rata(GELAP), 5);
  b.build(tubuh);
  tubuh.add(lampu(0.016, "#ff5a5a", 2.4).translateX(0.06).translateY(R * 0.9 + 0.11).translateZ(-0.06));
  tubuh.add(lampu(0.018, "#ff3b30", 1.8).translateZ(-R * 0.98).translateY(0.02));

  const rotor = pusatRotor.map(([x, z]) => {
    const r = buatRotor(0.11, HITAM);
    r.g.position.set(x, 0.105, z);
    tubuh.add(r.g);
    return r;
  });

  const layar = new LayarLED(info.wajah!, info.warnaLED, 0.2, 0.2);
  layar.mesh.position.set(0, 0, R + 0.017);
  tubuh.add(layar.mesh);

  // kait pengantar di bawah (memegang benda)
  const kait = new Lengan(0.1, 0.09, 0.012, GELAP, ABU, "kait", -1);
  kait.bahu.position.set(0, -0.15, 0);
  tubuh.add(kait.bahu);
  const diamKait = new THREE.Vector3(0, -0.12, 0.02);

  return {
    id: "pip",
    root,
    pegangan: kait.ujung,
    layar,
    puncak: () => 0.24,
    perbarui: (k: KeadaanRobot) => {
      const { condong, pantul } = bahasaTubuh(k);
      tubuh.position.y = Math.sin(k.t * 2.3 + k.seed) * 0.03 + pantul;
      tubuh.rotation.x = 0.26 * k.laju + condong * 0.6;
      tubuh.rotation.z = Math.sin(k.t * 1.7 + k.seed) * 0.05;
      rotor.forEach((r, i) => r.putar(k.t + i * 0.37, k.daya > 0.05 ? 1 : 0.15));
      gerakLengan(root, tubuh, kait, null, k, { kanan: diamKait });
      layar.perbarui({ ekspresi: k.ekspresi, buka: k.buka, bicara: k.bicara, lihat: k.lihat, t: k.t, daya: k.daya });
    },
  };
};
