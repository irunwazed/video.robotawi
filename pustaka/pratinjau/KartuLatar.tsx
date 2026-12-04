// Kartu pustaka satu latar: tiap FRAME = satu sel (5 pandangan x siang/senja/malam). Pandangan "estab" dan "denah"
// memasang pin titik bernama (pink = berdiri, biru = atas/terbang; panah = arah hadap) dan label namanya; "denah"
// juga menggambar kotak penghalang (merah) dan batas jalan robot (kuning) supaya registri bisa dicocokkan dengan
// bangunan 3D. Tawi berdiri di titik pertama sebagai patokan ukuran.
// `npm run pustaka -- latar <id|semua>` merender semua frame lalu merangkainya jadi satu lembar PNG.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { keadaanDasar } from "../mesin/keadaan";
import type { Kualitas, Waktu } from "../mesin/tipe";
import { cariLatar, type InfoLatar } from "../latar";
import { buatSet } from "../latar/3d";
import "../latar/3d/semua";
import { cariRobot, modulDariMode } from "../robot";
import { buatRig } from "../robot/3d";
import { terapkanDasar } from "../robot/3d/bagian";
import { buatBlob } from "../panggung/bahan";
import { presetCahaya } from "../panggung/cahaya";
import { Kanvas, type Dunia3D } from "../panggung/Kanvas";
import { Lingkungan } from "../panggung/langit";
import { NOINK } from "../panggung/kit/core/ink";

type V3 = [number, number, number];
export type Pandang = "estab" | "lebar" | "kiri" | "kanan" | "denah";
export type SelLatar = { label: string; waktu: Waktu; pandang: Pandang };
const PANDANG: Pandang[] = ["estab", "lebar", "kiri", "kanan", "denah"];
const WAKTU: Waktu[] = ["siang", "senja", "malam"];
export const LEBAR_KARTU = 640, TINGGI_KARTU = 360;

export const selLatar = (): SelLatar[] => WAKTU.flatMap((w) => PANDANG.map((p) => ({ label: `${p} · ${w}`, waktu: w, pandang: p })));

const jepit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** kamera tiap pandangan, murni dari registri (dipakai dunia 3D dan label HTML) */
export const kameraLatar = (L: InfoLatar, p: Pandang): { pos: V3; look: V3; fov: number } => {
  const [x0, z0, x1, z1] = L.batas;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, span = Math.max(x1 - x0, z1 - z0);
  const d = (L.depan * Math.PI) / 180;
  const putar = (x: number, z: number, a: number): [number, number] => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  let off: V3, look: V3, fov = 45;
  if (p === "denah") {
    const [ox, oz] = putar(0, span * 0.32, d);
    return { pos: [cx + ox, span * 1.2 + 4, cz + oz], look: [cx, 0, cz - 0.3], fov: 48 };
  }
  if (p === "estab") {
    const D = span * 0.85 + 4;
    off = [0, Math.min(D * 0.42, (L.atap ?? 99) - 0.8), D];
    look = [cx, 1.0, cz - 0.8];
    fov = 46;
  } else {
    const D = span * 0.62 + 3;
    off = [0, p === "lebar" ? 1.7 : 2.4, D];
    look = [cx, 1.2, cz - 0.6];
  }
  const a = d + (p === "kiri" ? -50 : p === "kanan" ? 50 : 0) * (Math.PI / 180);
  const [ox, oz] = putar(off[0], off[2], a);
  const A = L.kameraAman;
  const pos: V3 = [jepit(cx + ox, A.min[0], A.max[0]), jepit(off[1], A.min[1], A.max[1]), jepit(cz + oz, A.min[2], A.max[2])];
  return { pos, look, fov };
};

const pinTitik = (L: InfoLatar) => {
  const g = new THREE.Group();
  const bahan = (hex: string) => new THREE.MeshBasicMaterial({ color: hex, fog: false, toneMapped: false });
  for (const t of Object.values(L.titik)) {
    if (t.jenis === "luar") continue;
    const y = t.y ?? 0, m = bahan(t.jenis === "atas" ? "#3dc8ff" : "#ff3d7f");
    const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6).translate(0, 0.5, 0), m);
    const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), m);
    kepala.position.y = 1.05;
    const cincin = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 4, 24).rotateX(Math.PI / 2), m);
    const pin = new THREE.Group();
    pin.add(tiang, kepala, cincin);
    if (t.hadap !== undefined) {
      const a = (t.hadap * Math.PI) / 180;
      const panah = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 6).rotateX(Math.PI / 2), m);
      panah.position.set(Math.sin(a) * 0.48, 0.03, Math.cos(a) * 0.48);
      panah.rotation.y = a;
      pin.add(panah);
    }
    pin.position.set(t.pos[0], y + 0.02, t.pos[1]);
    g.add(pin);
  }
  g.traverse((o) => o.layers.set(NOINK));
  return g;
};

const kotakRegistri = (L: InfoLatar) => {
  const g = new THREE.Group();
  const merah = new THREE.LineBasicMaterial({ color: "#ff3030", fog: false, toneMapped: false });
  for (const k of L.penghalang) {
    const s = k.max.map((v, i) => v - k.min[i]) as V3;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(...s)), merah);
    e.position.set((k.min[0] + k.max[0]) / 2, (k.min[1] + k.max[1]) / 2, (k.min[2] + k.max[2]) / 2);
    g.add(e);
  }
  const [x0, z0, x1, z1] = L.batas;
  const batas = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, 0.06, z0), new THREE.Vector3(x1, 0.06, z0), new THREE.Vector3(x1, 0.06, z1), new THREE.Vector3(x0, 0.06, z1)]),
    new THREE.LineBasicMaterial({ color: "#ffd030", fog: false, toneMapped: false }),
  );
  g.add(batas);
  g.traverse((o) => o.layers.set(NOINK));
  return g;
};

const buatDunia = (L: InfoLatar, waktu: Waktu, kualitas: Kualitas, sel: SelLatar[]) => (): Dunia3D => {
  const root = new THREE.Group();
  const ling = new Lingkungan(kualitas === "final");
  root.add(ling.root);
  const set = buatSet(L.id, { waktu, cuaca: "cerah", kualitas });
  root.add(set.root);
  const pin = pinTitik(L), kotak = kotakRegistri(L);
  root.add(pin, kotak);
  // Tawi sebagai patokan ukuran di titik berdiri pertama
  const pertama = Object.values(L.titik).find((t) => t.jenis !== "luar" && t.jenis !== "atas");
  const rig = buatRig("tawi");
  const blob = buatBlob(cariRobot("tawi").radius);
  root.add(rig.root, blob);
  const pos: V3 = [pertama?.pos[0] ?? 0, pertama?.y ?? 0, (pertama?.pos[1] ?? 0) + 0.7];
  const k = keadaanDasar("tawi", 5, pos);
  const m = modulDariMode("roda+antena");
  k.modul = { roda: m.roda ? 1 : 0, kaki: 0, tangan: 0, antena: m.antena ? 1 : 0 };
  k.ekspresi = "senang";
  k.yaw = 0.3;
  const cahaya = presetCahaya(waktu, "cerah", !!L.dalam);
  const fokus = new THREE.Vector3();
  return {
    root,
    perbarui: (f, cam, scene) => {
      const s = sel[Math.min(sel.length - 1, Math.max(0, f))];
      const kam = kameraLatar(L, s.pandang);
      cam.position.set(...kam.pos);
      cam.up.set(0, 1, 0);
      cam.lookAt(...kam.look);
      cam.fov = kam.fov;
      cam.near = 0.05;
      cam.far = 1500;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      fokus.set(...kam.look);
      pin.visible = s.pandang === "estab" || s.pandang === "denah";
      kotak.visible = s.pandang === "denah";
      k.t = 2 + f * 0.1;
      terapkanDasar(rig.root, k, 0);
      rig.perbarui(k);
      blob.position.set(pos[0], pos[1] + 0.01, pos[2]);
      set.perbarui?.(k.t, cam);
      ling.terapkan(cahaya, L.depan, scene, fokus, cam.position, 0, set.lampu);
      return { grade: cahaya.grade };
    },
  };
};

/** label nama titik (HTML) diproyeksikan dengan kamera yang sama */
const Label: React.FC<{ L: InfoLatar; s: SelLatar; w: number; h: number }> = ({ L, s, w, h }) => {
  if (s.pandang !== "estab" && s.pandang !== "denah") return null;
  const kam = kameraLatar(L, s.pandang);
  const cam = new THREE.PerspectiveCamera(kam.fov, w / h, 0.05, 1500);
  cam.position.set(...kam.pos);
  cam.lookAt(...kam.look);
  cam.updateMatrixWorld();
  const v = new THREE.Vector3();
  return (
    <>
      {Object.entries(L.titik).map(([nama, t]) => {
        if (t.jenis === "luar") return null;
        v.set(t.pos[0], (t.y ?? 0) + 1.3, t.pos[1]).project(cam);
        if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) return null;
        return (
          <div key={nama} style={{ position: "absolute", left: ((v.x + 1) / 2) * w, top: ((1 - v.y) / 2) * h, transform: "translate(-50%, -100%)", color: "#fff", background: "rgba(20,24,32,0.72)", padding: "1px 5px", borderRadius: 4, fontFamily: "Segoe UI, Arial", fontSize: Math.round(h * 0.034), fontWeight: 600, whiteSpace: "nowrap" }}>
            {nama}
          </div>
        );
      })}
    </>
  );
};

export const KartuLatar: React.FC<{ latar: string; kualitas: Kualitas; garis: boolean }> = ({ latar, kualitas, garis }) => {
  const f = useCurrentFrame();
  const sel = selLatar();
  const s = sel[Math.min(sel.length - 1, f)];
  const L = cariLatar(latar);
  return (
    <AbsoluteFill style={{ backgroundColor: "#141820" }}>
      <Kanvas
        lebar={LEBAR_KARTU}
        tinggi={TINGGI_KARTU}
        kualitas={kualitas}
        garis={garis}
        buat={buatDunia(L, s.waktu, kualitas, sel)}
        kunci={`${latar}|${s.waktu}|${kualitas}|${garis}`}
        f={f}
      />
      <Label L={L} s={s} w={LEBAR_KARTU} h={TINGGI_KARTU} />
      <div style={{ position: "absolute", left: 12, top: 8, color: "#ffffff", fontFamily: "Segoe UI, Arial", fontSize: 20, fontWeight: 700, textShadow: "0 2px 6px #000" }}>
        {L.nama} · {s.label}
      </div>
    </AbsoluteFill>
  );
};
