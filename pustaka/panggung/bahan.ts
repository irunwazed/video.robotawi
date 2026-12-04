// Bahan & primitif 3D Robotawi. Semua bahan dunia memakai shading dua-nada dari kit part1 (shade.ts) supaya
// siang/senja/malam konsisten. Robot memakai flat shading (sisi-sisi low-poly terlihat).
import * as THREE from "three";
import { lam } from "./kit/sets/prims";

export {
  Batch, V, box, boxC, boxGeo, col, cyl, extrude, flat, glass, glow, lam, lathe, mat4, part, quad, rod, sphere, tex,
} from "./kit/sets/prims";
export type { V3 } from "./kit/sets/prims";
export { NOINK } from "./kit/core/ink";

/** bahan flat-shaded (sisi low-poly tampak tegas), di-cache per warna */
export const rata = (hex: string) => lam("rata" + hex, () => ({ color: hex, flatShading: true }));

/** bahan flat-shaded dua sisi (cangkang terbuka: tudung lampu, corong megafon) */
export const rataDua = (hex: string) => lam("rata2" + hex, () => ({ color: hex, flatShading: true, side: THREE.DoubleSide }));

/** bahan nyala yang warnanya diubah tiap frame (lampu suasana hati, sirine): TIDAK di-cache, satu per lampu */
export const nyala = (hex: string) => new THREE.MeshBasicMaterial({ color: hex, toneMapped: true, fog: false });

/** bahan logam mengilap sedikit (flat-shaded), untuk panel robot */
export const logam = (hex: string) => lam("logam" + hex, () => ({ color: hex, flatShading: true }));

const hitam = new Map<string, THREE.MeshBasicMaterial>();
/** kaca gelap layar (tidak terkena cahaya, tidak ikut garis tepi) */
export const kacaGelap = (hex = "#0b1517") => {
  let m = hitam.get(hex);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: hex });
    hitam.set(hex, m);
  }
  return m;
};

/** bayangan bulat palsu di lantai (selalu ada, juga di pratinjau tanpa bayangan asli) */
let teksturBlob: THREE.CanvasTexture | null = null;
const blobTex = () => {
  if (teksturBlob) return teksturBlob;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  gr.addColorStop(0, "rgba(0,0,0,0.62)");
  gr.addColorStop(0.55, "rgba(0,0,0,0.32)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  teksturBlob = new THREE.CanvasTexture(cv);
  return teksturBlob;
};
export const buatBlob = (radius: number) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.4, radius * 2.4).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, fog: true }),
  );
  m.renderOrder = 1;
  return m;
};

/** buang semua geometri & bahan milik sebuah objek (bahan cache tidak ikut dibuang) */
export const buang = (o: THREE.Object3D) => {
  o.traverse((x) => {
    const m = x as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
  });
};
