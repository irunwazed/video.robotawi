// Pembangun 3D properti (benda yang bisa dipegang/dipencet). Jenis yang belum punya bentuk memakai kotak warna.
import * as THREE from "three";
import { hashKey } from "../../mesin/acak";
import { kotakTumpul } from "../../robot/3d/bagian";
import { rata } from "../../panggung/bahan";
import type { LampuPraktis } from "../../panggung/langit";

export type Properti3D = {
  root: THREE.Group;
  /** nyala 0..1 (lampu, layar); t detik */
  perbarui?: (nyala: number, t: number) => void;
  /** titik genggam relatif terhadap alas (dari KATALOG): ditempelkan ke ujung tangan pemegang */
  genggam?: [number, number, number];
  /** lampu praktis bila menyala (posisi relatif terhadap root) */
  lampu?: { pos: [number, number, number]; warna: string; kuat: number; jarak: number; redup?: number };
};

const PEMBANGUN: Record<string, () => Properti3D> = {};
export const daftarProperti3D = (jenis: string, f: () => Properti3D) => {
  PEMBANGUN[jenis] = f;
};
export const adaProperti3D = (jenis: string) => jenis in PEMBANGUN;

const WARNA = ["#c9743a", "#3a7fc9", "#c9b43a", "#5fa055", "#a0559a", "#cf5a5a"];
const kotakPolos = (jenis: string): Properti3D => {
  const root = new THREE.Group();
  const m = new THREE.Mesh(kotakTumpul(0.2, 0.16, 0.14, 0.03, 1).translate(0, 0.08, 0), rata(WARNA[hashKey(jenis) % WARNA.length]));
  m.castShadow = true;
  root.add(m);
  return { root };
};

export const buatProperti3D = (jenis: string): Properti3D => (PEMBANGUN[jenis] ?? (() => kotakPolos(jenis)))();
export type { LampuPraktis };
