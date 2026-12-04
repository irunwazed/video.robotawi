// Robot sementara untuk pemeran yang bentuk 3D-nya belum dibuat: badan sederhana seukuran dan sewarna data
// katalognya, dengan layar LED wajah asli. Dipakai supaya adegan bisa dipratinjau sebelum semua model jadi.
import * as THREE from "three";
import { cariRobot } from "..";
import type { KeadaanRobot } from "../../mesin/keadaan";
import { part, rata } from "../../panggung/bahan";
import { LayarLED } from "../../panggung/LayarLED";
import { buatRotor, kotakTumpul, type RigRobot } from "./bagian";

export const buatPolos = (id: string): RigRobot => {
  const info = cariRobot(id);
  const root = new THREE.Group();
  const tubuh = new THREE.Group();
  root.add(tubuh);
  const terbang = info.gerak === "terbang";
  const h = info.tinggi;
  const w = Math.max(0.22, info.radius * 1.3), d = Math.max(0.2, info.radius * 1.1);
  let mataY = info.tinggiMata;
  const rotor: ReturnType<typeof buatRotor>[] = [];
  if (terbang) {
    // pusat badan di alas (pos = pusat), baling-baling di atas
    tubuh.add(part(kotakTumpul(w, h, d, Math.min(w, h) * 0.2, 2), rata(info.warna)));
    for (const sx of [-1, 1]) {
      const r = buatRotor(w * 0.45, "#3a4248");
      r.g.position.set(sx * w * 0.55, h / 2 + 0.05, 0);
      tubuh.add(r.g);
      rotor.push(r);
    }
  } else {
    tubuh.add(part(kotakTumpul(w, h, d, Math.min(w, h) * 0.16, 2).translate(0, h / 2, 0), rata(info.warna)));
    tubuh.add(part(new THREE.BoxGeometry(w * 0.8, 0.05, d * 0.8).translate(0, 0.025, 0), rata("#2a2e33")));
  }
  let layar: LayarLED | null = null;
  if (info.wajah) {
    const [lw, lh] = info.ukuranWajah;
    layar = new LayarLED(info.wajah, info.warnaLED, Math.min(lw, w * 0.92), Math.min(lh, h * 0.8));
    layar.mesh.position.set(0, mataY, d / 2 + 0.006);
    tubuh.add(layar.mesh);
  } else {
    // tanpa layar: dua mata bulat
    for (const sx of [-1, 1]) tubuh.add(part(new THREE.SphereGeometry(Math.max(0.018, w * 0.07), 8, 6), rata("#111111"), [sx * w * 0.22, mataY, d / 2]));
  }
  void mataY;
  return {
    id,
    root,
    pegangan: null,
    layar,
    puncak: () => (terbang ? h / 2 + 0.12 : h + 0.08),
    perbarui: (k: KeadaanRobot) => {
      const santai = Math.sin(k.t * 2.3 + k.seed) * (terbang ? 0.03 : 0.004);
      const langkah = info.gerak === "kaki" || info.gerak === "loncat" ? Math.abs(Math.sin(k.fase)) * 0.04 * k.laju : 0;
      tubuh.position.y = santai + langkah;
      tubuh.rotation.z = terbang ? Math.sin(k.t * 1.7 + k.seed) * 0.04 : 0;
      rotor.forEach((r, i) => r.putar(k.t + i * 0.3, 1));
      layar?.perbarui({ ekspresi: k.ekspresi, buka: k.buka, bicara: k.bicara, lihat: k.lihat, t: k.t, daya: k.daya });
    },
  };
};
