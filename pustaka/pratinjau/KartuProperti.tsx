// Kartu pustaka properti: tiap FRAME = satu benda KATALOG di atas meja kayu, sudut 3/4. Benda yang bisa menyala
// tampil dua kali (padam lalu menyala). `npm run pustaka -- properti` merangkainya jadi satu lembar PNG.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { Kualitas } from "../mesin/tipe";
import { KATALOG } from "../properti";
import { buatProperti3D } from "../properti/3d";
import "../properti/3d/semua";
import { rata } from "../panggung/bahan";
import { presetCahaya } from "../panggung/cahaya";
import { Kanvas, type Dunia3D } from "../panggung/Kanvas";
import { Lingkungan, type LampuPraktis } from "../panggung/langit";

export type SelProperti = { id: string; nyala: number; label: string };
export const selProperti = (): SelProperti[] =>
  KATALOG.flatMap((p) => (p.nyala ? [{ id: p.id, nyala: 0, label: `${p.id} (padam)` }, { id: p.id, nyala: 1, label: `${p.id} (menyala)` }] : [{ id: p.id, nyala: 0, label: p.id }]));

const buatDunia = (kualitas: Kualitas, sel: SelProperti[]) => (): Dunia3D => {
  const root = new THREE.Group();
  const ling = new Lingkungan(kualitas === "final");
  root.add(ling.root);
  const meja = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.04, 40).translate(0, -0.02, 0), rata("#a8784e"));
  meja.receiveShadow = true;
  const lantai = new THREE.Mesh(new THREE.CircleGeometry(30, 32).rotateX(-Math.PI / 2).translate(0, -0.9, 0), rata("#3a3e48"));
  root.add(meja, lantai);
  const benda = KATALOG.map((p) => {
    const b = buatProperti3D(p.id);
    b.root.visible = false;
    root.add(b.root);
    return { p, b };
  });
  const cahaya = presetCahaya("senja", "cerah", true);
  const fokus = new THREE.Vector3();
  return {
    root,
    perbarui: (f, cam, scene) => {
      const s = sel[Math.min(sel.length - 1, Math.max(0, f))];
      const lampu: LampuPraktis[] = [];
      for (const { p, b } of benda) {
        const ini = p.id === s.id;
        b.root.visible = ini;
        if (!ini) continue;
        b.root.rotation.y = -0.5;
        b.perbarui?.(s.nyala, 1.5);
        if (b.lampu && s.nyala > 0) {
          b.root.updateMatrixWorld(true);
          const v = new THREE.Vector3(...b.lampu.pos).applyMatrix4(b.root.matrixWorld);
          lampu.push({ pos: [v.x, v.y, v.z], warna: b.lampu.warna, kuat: b.lampu.kuat, jarak: b.lampu.jarak, redup: b.lampu.redup });
        }
        const [w, h, d] = p.ukuran;
        const r = Math.max(w, h, d);
        const jarak = r * 3.4 + 0.12;
        fokus.set(0, h * 0.45, 0);
        cam.position.set(jarak * 0.55, h * 0.45 + jarak * 0.42, jarak * 0.8);
        cam.fov = 30;
      }
      cam.near = 0.01;
      cam.far = 200;
      cam.up.set(0, 1, 0);
      cam.lookAt(fokus);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      ling.terapkan(cahaya, 0, scene, fokus, cam.position, 0, lampu);
      return { grade: cahaya.grade };
    },
  };
};

export const KartuProperti: React.FC<{ kualitas: Kualitas; ukuran: number }> = ({ kualitas, ukuran }) => {
  const f = useCurrentFrame();
  const sel = selProperti();
  return (
    <AbsoluteFill style={{ backgroundColor: "#141820" }}>
      <Kanvas lebar={ukuran} tinggi={ukuran} kualitas={kualitas} buat={buatDunia(kualitas, sel)} kunci={`properti|${kualitas}`} f={f} />
      <div style={{ position: "absolute", left: 12, top: 8, color: "#fff", fontFamily: "Segoe UI, Arial", fontSize: Math.round(ukuran * 0.05), fontWeight: 700, textShadow: "0 2px 6px #000" }}>
        {sel[Math.min(sel.length - 1, f)]?.label}
      </div>
    </AbsoluteFill>
  );
};
