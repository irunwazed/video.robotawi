// WARDEN: drone keamanan. Badan kotak perak, visor LED merah (mata saja; bicara = mata berdenyut), bar sirine
// merah-biru di atas (berkedip saat bertugas: marah/curiga/kaget/error atau bicara), megafon di bawah depan
// yang menyala saat bicara, lencana emas, antena cambuk, 4 baling-baling. Tanpa tangan. pos = pusat badan.
import * as THREE from "three";
import { cariRobot } from "..";
import type { KeadaanRobot } from "../../mesin/keadaan";
import { Batch, boxC, cyl, mat4, nyala, part, rata, rataDua, rod } from "../../panggung/bahan";
import { LayarLED } from "../../panggung/LayarLED";
import { bahasaTubuh, buatRotor, kotakTumpul, type RigRobot } from "./bagian";

const PERAK = "#d9dee3", GELAP = "#3a4248", HITAM = "#14181b", EMAS = "#d4a83a", PUTIH = "#f4f1ea";
const MERAH = new THREE.Color("#ff2a2a"), BIRU = new THREE.Color("#2f6bff"), CINCIN = new THREE.Color("#ff5a3c");

export const buatWarden = (): RigRobot => {
  const info = cariRobot("warden");
  const root = new THREE.Group();
  const tubuh = new THREE.Group();
  root.add(tubuh);

  const b = new Batch();
  b.add(kotakTumpul(0.56, 0.3, 0.46, 0.06, 2), rata(PERAK));
  boxC(b, [0, -0.155, 0], [0.44, 0.03, 0.36], rata(GELAP));
  // garis polisi (hitam-putih) di sisi
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) boxC(b, [sx * 0.283, -0.02, -0.15 + i * 0.1], [0.008, 0.05, 0.05], rata(i % 2 ? PUTIH : HITAM));
  // bingkai visor
  b.add(kotakTumpul(0.46, 0.17, 0.03, 0.025, 1).translate(0, 0.03, 0.232), rata(HITAM));
  // lencana emas segi enam
  b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 6).rotateX(Math.PI / 2), rata(EMAS), mat4([0.17, -0.095, 0.234]));
  // dudukan sirine
  boxC(b, [0, 0.165, 0.02], [0.32, 0.035, 0.12], rata(GELAP));
  // megafon: pangkal + corong
  cyl(b, [0, -0.2, 0.08], 0.028, 0.06, rata(GELAP), 8);
  b.add(new THREE.CylinderGeometry(0.03, 0.075, 0.16, 10, 1, true).rotateX(Math.PI / 2), rataDua(PUTIH), mat4([0, -0.2, 0.2]));
  // lengan rotor + antena cambuk
  const pusatRotor: [number, number][] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    rod(b, [sx * 0.24, 0.08, sz * 0.17], [sx * 0.37, 0.12, sz * 0.27], 0.018, rata(GELAP), 6);
    cyl(b, [sx * 0.37, 0.1, sz * 0.27], 0.03, 0.04, rata(GELAP), 8);
    pusatRotor.push([sx * 0.37, sz * 0.27]);
  }
  rod(b, [-0.2, 0.15, -0.18], [-0.24, 0.4, -0.24], 0.006, rata(HITAM), 5);
  b.build(tubuh);

  const rotor = pusatRotor.map(([x, z]) => {
    const r = buatRotor(0.13, HITAM);
    r.g.position.set(x, 0.14, z);
    tubuh.add(r.g);
    return r;
  });

  // kubah sirine (warna diubah tiap frame)
  const sirine = [-1, 1].map((sx) => {
    const m = nyala("#000000");
    tubuh.add(part(new THREE.SphereGeometry(0.055, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m, [sx * 0.085, 0.18, 0.02]));
    return m;
  });
  // cincin corong megafon (menyala saat bicara)
  const cincin = nyala("#000000");
  tubuh.add(part(new THREE.TorusGeometry(0.075, 0.01, 4, 16), cincin, [0, -0.2, 0.28]));

  const layar = new LayarLED(info.wajah!, info.warnaLED, 0.4, 0.12);
  layar.mesh.position.set(0, 0.03, 0.249);
  tubuh.add(layar.mesh);

  const _c = new THREE.Color();
  return {
    id: "warden",
    root,
    pegangan: null,
    layar,
    puncak: () => 0.42,
    perbarui: (k: KeadaanRobot) => {
      const { condong, pantul } = bahasaTubuh(k);
      tubuh.position.y = Math.sin(k.t * 1.9 + k.seed) * 0.025 + pantul;
      // tunjuk/isyarat tanpa tangan: badan menunduk ke sasaran; lambai = goyang kiri-kanan
      const isyarat = k.lengan.angkat * 0.15;
      tubuh.rotation.x = 0.2 * k.laju + condong * 0.6 + isyarat;
      tubuh.rotation.z = Math.sin(k.t * 1.4 + k.seed) * 0.03 + Math.sin(k.t * 9) * 0.12 * k.lengan.lambai;
      rotor.forEach((r, i) => r.putar(k.t + i * 0.41, k.daya > 0.05 ? 1 : 0.15));
      const e = k.ekspresi;
      const tugas = e === "marah" || e === "curiga" || e === "kaget" || e === "error" || k.bicara > 0.05;
      const giliran = Math.floor(k.t * 4) % 2;
      const [m, bi] = tugas ? [giliran ? 2.6 : 0.15, giliran ? 0.15 : 2.6] : [0.2, 0.2];
      sirine[0].color.copy(_c.copy(MERAH).multiplyScalar(m * k.daya));
      sirine[1].color.copy(_c.copy(BIRU).multiplyScalar(bi * k.daya));
      cincin.color.copy(_c.copy(CINCIN).multiplyScalar((0.2 + 2.4 * k.bicara) * k.daya));
      layar.perbarui({ ekspresi: k.ekspresi, buka: k.buka, bicara: k.bicara, lihat: k.lihat, t: k.t, daya: k.daya });
    },
  };
};
