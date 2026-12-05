// Panggung 3D satu adegan: set latar, robot, properti, langit/cahaya, hujan, gelembung simbol, bayangan bulat.
// Dibangun sekali per adegan; tiap frame semua objek diatur dari keadaan murni (mesin/dunia.ts) dan kamera dari
// sutradara (mesin/kamera.ts). Tidak ada keadaan yang dibawa antar-frame.
import * as THREE from "three";
import type { Kualitas } from "../mesin/tipe";
import { ukuranRobot, type Dunia } from "../mesin/dunia";
import type { Kamera } from "../mesin/kamera";
import { hh } from "../mesin/acak";
import { cariRobot } from "../robot";
import { adaRig, buatRig, type RigRobot } from "../robot/3d";
import { buatPolos } from "../robot/3d/polos";
import { terapkanDasar } from "../robot/3d/bagian";
import { buatSet } from "../latar/3d";
import "../latar/3d/semua";
import { buatProperti3D, type Properti3D } from "../properti/3d";
import "../properti/3d/semua";
import { NOINK, buatBlob, buang } from "./bahan";
import { presetCahaya } from "./cahaya";
import { Lingkungan, type LampuPraktis } from "./langit";
import { GelembungSimbol } from "./LayarLED";
import type { Dunia3D } from "./Kanvas";

/** hujan: garis-garis jatuh di sekitar titik pandang, posisinya murni dari waktu */
class Hujan {
  readonly obj: THREE.LineSegments;
  private pos: Float32Array;
  constructor(private n: number) {
    this.pos = new Float32Array(n * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.obj = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#d6dee6", transparent: true, opacity: 0.32, fog: true, depthWrite: false }));
    this.obj.frustumCulled = false;
    this.obj.layers.set(NOINK);
  }
  perbarui(t: number, pusat: THREE.Vector3, kuat: number) {
    const L = 26, H = 12, aktif = Math.floor(this.n * kuat);
    for (let i = 0; i < this.n; i++) {
      const j = i * 6;
      if (i >= aktif) { this.pos.fill(0, j, j + 6); continue; }
      const x = pusat.x + (hh(i, 1) - 0.5) * L, z = pusat.z + (hh(i, 2) - 0.5) * L;
      const y = ((((hh(i, 3) * H - t * (8.5 + hh(i, 4) * 2)) % H) + H) % H) + Math.max(0, pusat.y - 3);
      this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z;
      this.pos[j + 3] = x - 0.04; this.pos[j + 4] = y + 0.42; this.pos[j + 5] = z;
    }
    (this.obj.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
}

type IsiRobot = { rig: RigRobot; blob: THREE.Mesh; gel: GelembungSimbol; terbang: boolean };

export const buatPanggung = (o: { dunia: Dunia; kamera: Kamera; a: number; kualitas: Kualitas }) => (): Dunia3D => {
  const c = o.dunia.konteks(o.a);
  const adg = c.adg;
  const final = o.kualitas === "final";
  const waktu = adg.waktu ?? c.r.latar?.waktu ?? "siang";
  const cuaca = adg.cuaca ?? "cerah";
  const root = new THREE.Group();
  const ling = new Lingkungan(final);
  root.add(ling.root);
  const set = buatSet(adg.latar, { waktu, cuaca, kualitas: o.kualitas });
  root.add(set.root);

  // robot
  const robot: Record<string, IsiRobot> = {};
  for (const id of Object.keys(c.r.awal)) {
    const info = cariRobot(id);
    const rig = adaRig(id) ? buatRig(id) : buatPolos(id);
    rig.root.traverse((x) => {
      const m = x as THREE.Mesh;
      if (m.isMesh && !m.layers.isEnabled(NOINK)) m.castShadow = final;
    });
    const blob = buatBlob(info.radius);
    const gel = new GelembungSimbol(info.warnaLED, Math.max(0.26, Math.min(0.42, info.tinggi * 0.3)));
    root.add(rig.root, blob, gel.root);
    robot[id] = { rig, blob, gel, terbang: info.gerak === "terbang" };
  }
  // properti
  const prop: Record<string, Properti3D> = {};
  for (const [id, p] of Object.entries(c.r.propertiAwal)) {
    const b = buatProperti3D(p.jenis);
    b.root.traverse((x) => {
      const m = x as THREE.Mesh;
      if (m.isMesh) m.castShadow = final;
    });
    root.add(b.root);
    prop[id] = b;
  }
  const cahaya = presetCahaya(waktu, cuaca, !!c.r.latar?.dalam);
  const hujan = cahaya.hujan > 0 ? new Hujan(final ? 1600 : 700) : null;
  if (hujan) root.add(hujan.obj);
  const fokus = new THREE.Vector3();
  const _v = new THREE.Vector3(), _g = new THREE.Vector3(), _sumbuY = new THREE.Vector3(0, 1, 0);
  const depanDeg = c.r.latar?.depan ?? 0;

  return {
    root,
    buang: () => buang(root),
    perbarui: (f, cam, scene) => {
      const t = f / 30;
      // kamera dulu (gelembung simbol menghadap kamera)
      const p = o.kamera.pose(o.a, f);
      cam.position.set(...p.pos);
      cam.up.set(0, 1, 0);
      cam.lookAt(p.look[0], p.look[1], p.look[2]);
      if (p.roll) cam.rotateZ(p.roll);
      cam.fov = p.fov;
      cam.near = 0.05;
      cam.far = 1500;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      fokus.set(...p.focus);

      const lampu: LampuPraktis[] = [...set.lampu];
      // robot
      for (const k of o.dunia.semuaRobot(c, f)) {
        const r = robot[k.id];
        if (!r) continue;
        terapkanDasar(r.rig.root, k, 0);
        r.rig.perbarui(k);
        const u = ukuranRobot(k);
        const lantai = r.terbang ? 0 : k.pos[1];
        const tinggiAtas = Math.max(0, u.bawah - lantai);
        r.blob.visible = k.tampak;
        r.blob.position.set(k.pos[0], lantai + 0.012, k.pos[2]);
        r.blob.scale.setScalar(1 / (1 + tinggiAtas * 0.6));
        (r.blob.material as THREE.MeshBasicMaterial).opacity = 1 / (1 + tinggiAtas * 0.9);
        r.gel.root.position.set(k.pos[0], k.pos[1] + r.rig.puncak(k) + 0.16, k.pos[2]);
        r.gel.perbarui(k.tampak ? k.simbol?.jenis ?? null : null, k.simbol?.k ?? 0, cam);
        r.rig.root.updateMatrixWorld(true);
      }
      // properti (yang dipegang menempel ke tangan)
      for (const s of o.dunia.properti(c, f)) {
        const b = prop[s.id];
        if (!b) continue;
        b.root.visible = s.tampak;
        b.root.scale.setScalar(s.skala);
        const pemegang = s.dipegang ? robot[s.dipegang] : null;
        if (pemegang) {
          if (pemegang.rig.pegangan) pemegang.rig.pegangan.getWorldPosition(_v);
          else {
            const k = pemegang.rig.root;
            _v.set(0, 0.45, 0.35).applyMatrix4(k.matrixWorld);
          }
          // titik genggam benda menempel di ujung tangan (bawaan: 8 cm di atas alas)
          const ry = pemegang.rig.root.rotation.y, [gx, gy, gz] = b.genggam ?? [0, 0.08, 0];
          b.root.position.copy(_v).sub(_g.set(gx, gy, gz).multiplyScalar(s.skala).applyAxisAngle(_sumbuY, ry));
          b.root.rotation.set(0, ry, 0);
        } else {
          b.root.position.set(...s.pos);
          b.root.rotation.set(0, s.yaw, 0);
        }
        b.perbarui?.(s.nyala, t);
        if (b.lampu && s.nyala > 0.05 && s.tampak) {
          b.root.updateMatrixWorld(true);
          _v.set(...b.lampu.pos).applyMatrix4(b.root.matrixWorld);
          lampu.push({ pos: [_v.x, _v.y, _v.z], warna: b.lampu.warna, kuat: b.lampu.kuat * s.nyala, jarak: b.lampu.jarak, redup: b.lampu.redup });
        }
      }
      set.perbarui?.(t, cam, { pintu: o.dunia.pintu(c, f) });
      hujan?.perbarui(t, fokus, cahaya.hujan);
      const kilat = o.dunia.kilat(c, f);
      ling.terapkan(cahaya, depanDeg, scene, fokus, cam.position, kilat, lampu);
      return { grade: cahaya.grade };
    },
  };
};
