// Kartu pustaka satu robot: tiap FRAME = satu sel (putar 4 sudut, mode/pose, semua ekspresi, bicara + simbol).
// `npm run pustaka -- robot <id>` merender semua frame lalu merangkainya jadi satu lembar PNG.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { DAFTAR_EKSPRESI, type Ekspresi, type Simbol } from "../mesin/led";
import { keadaanDasar, type KeadaanRobot } from "../mesin/keadaan";
import type { Kualitas } from "../mesin/tipe";
import { cariRobot, modulDariMode } from "../robot";
import { buatRig } from "../robot/3d";
import { terapkanDasar } from "../robot/3d/bagian";
import { buatBlob, rata } from "../panggung/bahan";
import { presetCahaya } from "../panggung/cahaya";
import { Kanvas, type Dunia3D } from "../panggung/Kanvas";
import { Lingkungan } from "../panggung/langit";
import { GelembungSimbol } from "../panggung/LayarLED";

export type SelKartu = {
  label: string;
  yaw: number;
  dekat?: boolean;
  mode?: string;
  ekspresi?: Ekspresi;
  bicara?: number;
  simbol?: Simbol;
  lambai?: number;
  tunjuk?: boolean;
  laju?: number;
};

export const selRobot = (id: string): SelKartu[] => {
  const putar: SelKartu[] = [0, 90, 180, 270].map((d) => ({ label: `putar ${d}`, yaw: (d * Math.PI) / 180, mode: id === "tawi" ? "roda+tangan+antena" : undefined }));
  const pose: SelKartu[] =
    id === "tawi"
      ? [
          { label: "kubus", yaw: 0.6, mode: "kubus" },
          { label: "roda", yaw: 0.6, mode: "roda", laju: 1 },
          { label: "kaki", yaw: 0.6, mode: "kaki", laju: 1 },
          { label: "roda+tangan (tunjuk)", yaw: 0.6, mode: "roda+tangan", tunjuk: true },
          { label: "kaki+tangan+antena (lambai)", yaw: 0.4, mode: "kaki+tangan+antena", lambai: 1, bicara: 0.7 },
        ]
      : [
          { label: "jalan", yaw: 0.6, laju: 1 },
          { label: "tunjuk", yaw: 0.6, tunjuk: true },
          { label: "lambai", yaw: 0.4, lambai: 1 },
        ];
  const eks: SelKartu[] = DAFTAR_EKSPRESI.map((e) => ({ label: e, yaw: 0.25, dekat: true, ekspresi: e, mode: id === "tawi" ? "kubus" : undefined }));
  const lain: SelKartu[] = [
    { label: "bicara + !", yaw: 0.3, bicara: 0.8, simbol: "!", mode: id === "tawi" ? "roda+antena" : undefined },
    { label: "bingung + ?", yaw: -0.3, ekspresi: "bingung", simbol: "?", mode: id === "tawi" ? "roda" : undefined },
  ];
  return [...putar, ...pose, ...eks, ...lain];
};

const buatDunia = (id: string, kualitas: Kualitas, sel: SelKartu[]) => (): Dunia3D => {
  const info = cariRobot(id);
  const root = new THREE.Group();
  const ling = new Lingkungan(kualitas === "final");
  root.add(ling.root);
  const lantai = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), rata("#cdbfa3"));
  lantai.receiveShadow = true;
  root.add(lantai);
  const rig = buatRig(id);
  root.add(rig.root);
  const blob = buatBlob(info.radius);
  root.add(blob);
  const gel = new GelembungSimbol(info.warnaLED === "#000000" ? "#ffffff" : info.warnaLED);
  root.add(gel.root);
  const cahaya = presetCahaya("siang", "cerah");
  const fokus = new THREE.Vector3();
  return {
    root,
    perbarui: (f, cam, scene) => {
      const s = sel[Math.min(sel.length - 1, Math.max(0, f))];
      const y0 = info.melayang ?? 0;
      const k: KeadaanRobot = keadaanDasar(id, 7, [0, y0, 0]);
      k.t = 1.3 + f * 0.37;
      k.yaw = s.yaw;
      k.ekspresi = s.ekspresi ?? "netral";
      k.bicara = s.bicara ?? 0;
      k.laju = s.laju ?? 0;
      k.fase = s.laju ? 0.9 : 0;
      k.jarak = s.laju ? 0.4 : 0;
      const m = modulDariMode(s.mode);
      k.modul = { roda: m.roda ? 1 : 0, kaki: m.kaki ? 1 : 0, tangan: m.tangan ? 1 : 0, antena: m.antena ? 1 : 0 };
      k.lengan.lambai = s.lambai ?? 0;
      if (s.tunjuk) {
        // tunjuk ke depan-kanan layar, setinggi mata
        k.lengan.angkat = 1;
        k.lengan.raih = [1.2, y0 + info.tinggiMata + 0.25, 1.2];
        k.lengan.sisi = "kiri";
      }
      k.simbol = s.simbol ? { jenis: s.simbol, k: 1 } : null;
      terapkanDasar(rig.root, k, 0);
      rig.perbarui(k);
      blob.position.set(k.pos[0], 0.01, k.pos[2]);
      blob.scale.setScalar(y0 > 0 ? 0.7 : 1);
      // kamera
      const tinggi = info.tinggi;
      const mata = id === "tawi" ? 0.36 + k.modul.roda * 0.12 + k.modul.kaki * 0.34 : (info.melayang ?? 0) + info.tinggiMata;
      if (s.dekat) {
        // wajah ±45% tinggi dan ±70% lebar bingkai (fov 30°: tinggi terlihat = 0,536 × jarak)
        const [lw, lh] = info.ukuranWajah;
        const jarak = Math.max(0.6, Math.max(lh / 0.45, lw / 0.7) / 0.536);
        fokus.set(0, mata, 0);
        cam.position.set(Math.sin(s.yaw) * jarak, mata + 0.06, Math.cos(s.yaw) * jarak);
        cam.fov = 30;
      } else {
        const atas = y0 + tinggi + (id === "tawi" ? 0.45 : 0.1) + (s.simbol ? 0.45 : 0);
        const tengah = id === "tawi" ? atas * 0.5 : y0 + tinggi * 0.5;
        const jarak = Math.max(1.7, (atas - (y0 > 0 ? y0 - 0.4 : 0)) * 2.3 + 0.4);
        fokus.set(0, tengah, 0);
        cam.position.set(0.35, tengah + jarak * 0.2, jarak);
        cam.fov = 32;
      }
      cam.near = 0.05;
      cam.far = 1500;
      cam.up.set(0, 1, 0);
      cam.lookAt(fokus);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      const puncak = rig.puncak(k);
      gel.root.position.set(k.pos[0] + 0.28, k.pos[1] + puncak + 0.05, k.pos[2]);
      gel.perbarui(k.simbol?.jenis ?? null, k.simbol?.k ?? 0, cam);
      ling.terapkan(cahaya, 0, scene, fokus, cam.position);
      return { grade: cahaya.grade };
    },
  };
};

export const KartuRobot: React.FC<{ robot: string; gaya: "flat" | "garis"; kualitas: Kualitas; ukuran: number }> = ({ robot, gaya, kualitas, ukuran }) => {
  const f = useCurrentFrame();
  const sel = selRobot(robot);
  return (
    <AbsoluteFill style={{ backgroundColor: "#141820" }}>
      <Kanvas
        lebar={ukuran}
        tinggi={ukuran}
        kualitas={kualitas}
        garis={gaya === "garis"}
        buat={buatDunia(robot, kualitas, sel)}
        kunci={`${robot}|${kualitas}|${gaya}`}
        f={f}
      />
      <div style={{ position: "absolute", left: 14, top: 10, color: "#ffffff", fontFamily: "Segoe UI, Arial", fontSize: Math.round(ukuran * 0.045), fontWeight: 700, textShadow: "0 2px 6px #000" }}>
        {sel[Math.min(sel.length - 1, f)]?.label}
      </div>
    </AbsoluteFill>
  );
};
