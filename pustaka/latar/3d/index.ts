// Pembangun 3D tiap latar (id dari pustaka/latar/index.ts). Latar yang belum punya bangunan memakai panggung
// polos (tanah luas + beberapa bongkah), supaya adegan tetap bisa dipratinjau.
import * as THREE from "three";
import type { Cuaca, Waktu } from "../../mesin/tipe";
import { Batch, rata, sphere } from "../../panggung/bahan";
import type { LampuPraktis } from "../../panggung/langit";
import { rng } from "../../mesin/acak";

export type OpsiSet = { waktu: Waktu; cuaca: Cuaca; kualitas: "draf" | "final" };
export type Set3D = {
  root: THREE.Group;
  /** lampu praktis di set (jalan, jendela): panggung memilih 4 terdekat */
  lampu: LampuPraktis[];
  /** animasi set yang murni dari waktu (daun, air, kedip lampu) dan keadaan dunia (bukaan pintu 0..1) */
  perbarui?: (t: number, kamera: THREE.Camera, keadaan?: { pintu: number }) => void;
};

const PEMBANGUN: Record<string, (o: OpsiSet) => Set3D> = {};

/** daftarkan pembangun (dipanggil oleh file latar/3d/<id>.ts) */
export const daftarSet = (id: string, f: (o: OpsiSet) => Set3D) => {
  PEMBANGUN[id] = f;
};
export const adaSet = (id: string) => id in PEMBANGUN;

export const setPolos = (o: OpsiSet): Set3D => {
  const root = new THREE.Group();
  const tanah = new THREE.Mesh(new THREE.CircleGeometry(220, 48).rotateX(-Math.PI / 2), rata(o.waktu === "malam" ? "#6d6a5e" : "#b9ad8c"));
  tanah.receiveShadow = true;
  root.add(tanah);
  const b = new Batch();
  const r = rng(17);
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, d = 9 + r() * 40;
    const s = 0.3 + r() * 1.4;
    sphere(b, [Math.cos(a) * d, s * 0.25, Math.sin(a) * d], s, rata(r() > 0.5 ? "#8f876e" : "#7c8a5c"), [1.2, 0.6, 1], 6);
  }
  b.build(root);
  root.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; }
  });
  return { root, lampu: [] };
};

export const buatSet = (id: string, o: OpsiSet): Set3D => (PEMBANGUN[id] ?? setPolos)(o);
