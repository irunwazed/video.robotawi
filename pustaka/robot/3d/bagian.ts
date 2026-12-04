// Bagian robot yang dipakai bersama: ruas antar-sendi, lengan (raih/tunjuk/lambai), roda, kaki (IK 2 tulang),
// baling-baling. Semua digerakkan dari KeadaanRobot (murni), tidak ada animasi berbasis waktu nyata.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { KeadaanRobot } from "../../mesin/keadaan";
import { glow, part, rata } from "../../panggung/bahan";
import type { LayarLED } from "../../panggung/LayarLED";

export type RigRobot = {
  id: string;
  /** diletakkan di dunia oleh panggung (posisi alas + yaw) */
  root: THREE.Group;
  /** id properti yang dipegang menempel ke sini */
  pegangan: THREE.Object3D | null;
  layar: LayarLED | null;
  /** tinggi puncak di atas alas (m) untuk letak gelembung simbol */
  puncak: (k: KeadaanRobot) => number;
  perbarui: (k: KeadaanRobot) => void;
};

const Y = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();

/** kotak bersudut tumpul (low-poly) */
export const kotakTumpul = (w: number, h: number, d: number, r: number, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, r);

/** batang silinder dari a ke b (diatur ulang tiap frame) */
export class Ruas {
  mesh: THREE.Mesh;
  constructor(r: number, warna: string, seg = 7, rUjung = r) {
    this.mesh = part(new THREE.CylinderGeometry(rUjung, r, 1, seg).translate(0, 0.5, 0), rata(warna));
  }
  atur(a: THREE.Vector3, b: THREE.Vector3) {
    _d.subVectors(b, a);
    const L = _d.length();
    this.mesh.position.copy(a);
    this.mesh.quaternion.setFromUnitVectors(Y, L > 1e-5 ? _d.multiplyScalar(1 / L) : Y);
    this.mesh.scale.set(1, Math.max(L, 1e-4), 1);
  }
}

/** IK dua tulang: posisi lutut/siku dari pangkal a ke ujung c dengan panjang L1, L2, menekuk ke arah `tekuk` */
export const ik2 = (a: THREE.Vector3, c: THREE.Vector3, L1: number, L2: number, tekuk: THREE.Vector3, keluar = new THREE.Vector3()) => {
  _d.subVectors(c, a);
  let D = _d.length();
  const maks = (L1 + L2) * 0.999;
  if (D > maks) { _d.multiplyScalar(maks / D); D = maks; }
  if (D < 1e-5) return keluar.copy(a).addScaledVector(tekuk, L1);
  const u = _d.clone().multiplyScalar(1 / D);
  const x = (L1 * L1 - L2 * L2 + D * D) / (2 * D);
  const h = Math.sqrt(Math.max(0, L1 * L1 - x * x));
  // arah tekuk tegak lurus terhadap u
  const n = tekuk.clone().addScaledVector(u, -tekuk.dot(u));
  if (n.lengthSq() < 1e-8) n.set(0, 0, 1);
  n.normalize();
  return keluar.copy(a).addScaledVector(u, x).addScaledVector(n, h);
};

export type JenisUjung = "capit" | "sarung" | "bendera" | "kait" | "alat" | "penyiram" | "kosong";

/**
 * Lengan dua ruas yang menggantung (-y). Letakkan `bahu` pada badan; `perbarui` menerima sasaran dalam
 * koordinat induk bahu (atau null = istirahat).
 */
export class Lengan {
  bahu = new THREE.Group();
  ujung = new THREE.Group();
  private atas: Ruas;
  private bawah: Ruas;
  private siku = new THREE.Vector3();
  private tangan = new THREE.Group();
  private jari: THREE.Object3D[] = [];
  constructor(
    public L1: number,
    public L2: number,
    r: number,
    warna: string,
    warnaUjung: string,
    public jenis: JenisUjung = "capit",
    public sisi: 1 | -1 = 1,
  ) {
    this.atas = new Ruas(r, warna);
    this.bawah = new Ruas(r * 0.85, warna);
    this.bahu.add(this.atas.mesh, this.bawah.mesh, this.tangan);
    const sendi = part(new THREE.SphereGeometry(r * 1.35, 8, 6), rata(warnaUjung));
    this.bahu.add(sendi);
    this.tangan.add(this.ujung);
    if (jenis === "capit") {
      for (let i = 0; i < 3; i++) {
        const j = new THREE.Group();
        const m = part(new THREE.BoxGeometry(r * 0.7, r * 3.2, r * 0.7).translate(0, -r * 1.6, 0), rata(warnaUjung));
        j.add(m);
        j.rotation.y = (i * Math.PI * 2) / 3;
        this.tangan.add(j);
        this.jari.push(j);
      }
      this.ujung.position.y = -r * 2.6;
    } else if (jenis === "sarung") {
      this.tangan.add(part(new THREE.SphereGeometry(r * 2, 8, 6).scale(1, 1.2, 0.8).translate(0, -r * 1.6, 0), rata("#f4f1ea")));
      this.ujung.position.y = -r * 2.6;
    } else if (jenis === "bendera") {
      // tongkat bendera semafor: tiang pendek + kain dua warna
      this.tangan.add(part(new THREE.CylinderGeometry(r * 0.35, r * 0.35, 0.36, 6).translate(0, -0.18, 0), rata("#d8dde3")));
      const kain = new THREE.Group();
      kain.add(part(new THREE.BoxGeometry(0.2, 0.2, 0.012).translate(0.1, -0.24, 0), rata(warnaUjung)));
      kain.add(part(new THREE.BoxGeometry(0.2, 0.2, 0.012).translate(0.1, -0.24, 0.002).applyMatrix4(new THREE.Matrix4().makeScale(0.5, 0.5, 1)).translate(0.05, -0.12, 0.004), rata("#f4f1ea")));
      kain.rotation.y = sisi > 0 ? 0 : Math.PI;
      this.tangan.add(kain);
      this.ujung.position.y = -0.36;
    } else if (jenis === "kait") {
      this.tangan.add(part(new THREE.TorusGeometry(r * 1.6, r * 0.45, 5, 10, Math.PI * 1.3).rotateZ(Math.PI * 0.85).translate(0, -r * 2, 0), rata(warnaUjung)));
      this.ujung.position.y = -r * 3.2;
    } else if (jenis === "alat") {
      this.tangan.add(part(new THREE.CylinderGeometry(r * 0.4, r * 0.9, r * 3, 6).translate(0, -r * 1.5, 0), rata(warnaUjung)));
      this.tangan.add(part(new THREE.SphereGeometry(r * 0.45, 6, 4).translate(0, -r * 3.1, 0), glow("#9fe8ff", 1.6)));
      this.ujung.position.y = -r * 3.2;
    } else if (jenis === "penyiram") {
      this.tangan.add(part(new THREE.CylinderGeometry(r * 1.4, r * 0.6, r * 2.2, 8).translate(0, -r * 1.1, 0), rata(warnaUjung)));
      this.ujung.position.y = -r * 2.4;
    }
  }
  /**
   * sasaran: titik di koordinat induk bahu. angkat 0..1 berbaur dari istirahat ke sasaran; lambai 0..1; t detik;
   * genggam 0..1 menutup capit.
   */
  perbarui(sasaran: THREE.Vector3 | null, angkat: number, lambai: number, t: number, genggam = 0, istirahat?: THREE.Vector3) {
    const a = this.bahu.position.clone().set(0, 0, 0);
    // posisi ujung saat istirahat: siku menekuk, capit terlipat di samping badan (tidak menjuntai ke tanah)
    const diam = istirahat ?? _a.set(this.sisi * 0.04, -(this.L1 + this.L2) * 0.44, (this.L1 + this.L2) * 0.36);
    let ujung = diam.clone();
    if (lambai > 0.01) {
      const atas = _b.set(this.sisi * (this.L1 + this.L2) * 0.45, (this.L1 + this.L2) * 0.78 + Math.sin(t * 11) * 0.03, (this.L1 + this.L2) * 0.25);
      atas.x += Math.sin(t * 11) * (this.L1 + this.L2) * 0.25 * this.sisi;
      ujung.lerp(atas, lambai);
    }
    if (sasaran && angkat > 0.001) {
      const s = sasaran.clone().sub(this.bahu.position);
      const L = s.length(), maks = (this.L1 + this.L2) * 0.98;
      if (L > maks) s.multiplyScalar(maks / L);
      ujung.lerp(s, angkat);
    }
    ik2(a, ujung, this.L1, this.L2, new THREE.Vector3(this.sisi * 0.3, 0.2, -1).normalize(), this.siku);
    this.atas.atur(a, this.siku);
    this.bawah.atur(this.siku, ujung);
    this.tangan.position.copy(ujung);
    _d.subVectors(ujung, this.siku).normalize();
    this.tangan.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), _d);
    const buka = 0.55 - 0.45 * genggam;
    this.jari.forEach((j) => (j.rotation.x = buka));
  }
}

/** roda yang berputar pada sumbu x (badan bergerak ke +z) */
export const buatRoda = (r: number, w: number, warna: string, warnaPelek: string) => {
  const g = new THREE.Group();
  g.add(part(new THREE.CylinderGeometry(r, r, w, 12).rotateZ(Math.PI / 2), rata(warna)));
  const pelek = part(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w * 1.08, 6).rotateZ(Math.PI / 2), rata(warnaPelek));
  g.add(pelek);
  // jari-jari supaya putaran terlihat
  for (let i = 0; i < 3; i++) {
    const j = part(new THREE.BoxGeometry(w * 1.12, r * 1.5, r * 0.16), rata(warnaPelek));
    j.rotation.x = (i * Math.PI) / 3;
    g.add(j);
  }
  return g;
};

/** baling-baling: piringan tipis berputar + bilah (bilah disembunyikan saat sangat cepat supaya tidak berkedip aneh) */
export const buatRotor = (r: number, warna: string) => {
  const g = new THREE.Group();
  const bilah = new THREE.Group();
  for (let i = 0; i < 2; i++) {
    const b = part(new THREE.BoxGeometry(r * 2, 0.008, r * 0.22), rata(warna));
    b.rotation.y = (i * Math.PI) / 2;
    bilah.add(b);
  }
  const cakram = part(new THREE.CylinderGeometry(r, r, 0.004, 18), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.16, depthWrite: false }));
  g.add(bilah, cakram);
  return {
    g,
    putar: (t: number, laju: number) => {
      // laju penuh: bilah diputar lambat-semu (tidak sinkron frame) + cakram transparan
      bilah.rotation.y = t * 7.3 * laju;
      cakram.visible = laju > 0.3;
    },
  };
};

/** sinar kecil (lampu) yang dipakai banyak robot */
export const lampu = (r: number, warna: string, k = 2.2) => part(new THREE.SphereGeometry(r, 8, 6), glow(warna, k));

/** bahasa tubuh dari ekspresi (semua robot): condong badan (radian, + = ke depan) dan pantul (m) */
export const bahasaTubuh = (k: KeadaanRobot) => {
  const lama = k.t - k.sejak / 30;
  let condong = 0, pantul = 0;
  switch (k.ekspresi) {
    case "sedih": case "lemah": case "ngantuk": condong = 0.08; break;
    case "kaget": condong = -0.1 * Math.max(0, 1 - lama * 2.5); break;
    case "marah": condong = 0.06; break;
    case "takut": condong = -0.04; break;
    case "gembira": pantul = Math.abs(Math.sin(k.t * 7)) * 0.025; break;
    case "senang": case "cinta": pantul = Math.abs(Math.sin(k.t * 3.2)) * 0.008; break;
  }
  if (k.daya < 0.5) condong += 0.12 * (1 - k.daya * 2);
  return { condong, pantul };
};

const _s = new THREE.Vector3();
/**
 * Gerakkan sepasang lengan dari KeadaanRobot: lengan aktif dipilih k.lengan.sisi (memegang/meraih = kanan),
 * sasaran dunia diubah ke koordinat `tubuh` (induk bahu). Robot berlengan satu: isi salah satunya saja.
 */
export const gerakLengan = (
  root: THREE.Object3D, tubuh: THREE.Object3D, kanan: Lengan | null, kiri: Lengan | null, k: KeadaanRobot,
  istirahat: { kanan?: THREE.Vector3; kiri?: THREE.Vector3 } = {},
) => {
  let sasaran: THREE.Vector3 | null = null;
  if (k.lengan.raih && k.lengan.angkat > 0.001) {
    root.updateMatrixWorld(true);
    sasaran = tubuh.worldToLocal(_s.set(...k.lengan.raih)).clone();
  }
  const aktif = (k.lengan.sisi === "kiri" ? kiri : kanan) ?? kanan ?? kiri;
  const pasif = aktif === kanan ? kiri : kanan;
  aktif?.perbarui(sasaran, k.lengan.angkat, k.lengan.lambai, k.t, aktif === kanan && k.pegang ? 1 : 0, aktif === kanan ? istirahat.kanan : istirahat.kiri);
  pasif?.perbarui(null, 0, 0, k.t, pasif === kanan && k.pegang ? 1 : 0, pasif === kanan ? istirahat.kanan : istirahat.kiri);
};

/** kaki serangga/mekanis: pangkal (koordinat tubuh), telapak menapak di lantai, langkah dari fase */
export class Kaki {
  private paha: Ruas;
  private betis: Ruas;
  private lutut = new THREE.Vector3();
  private sendi: THREE.Mesh;
  telapak: THREE.Mesh;
  constructor(
    induk: THREE.Object3D, public pangkal: THREE.Vector3, public pijak: THREE.Vector3, public L1: number, public L2: number,
    public tekuk: THREE.Vector3, r: number, warna: string, warnaBetis: string, warnaSendi: string, telapak: THREE.BufferGeometry,
  ) {
    this.paha = new Ruas(r, warna);
    this.betis = new Ruas(r * 0.85, warnaBetis, 7, r * 0.6);
    this.sendi = part(new THREE.SphereGeometry(r * 1.25, 8, 6), rata(warnaSendi));
    this.telapak = part(telapak, rata(warna));
    induk.add(this.paha.mesh, this.betis.mesh, this.sendi, this.telapak);
  }
  /** fase langkah (radian), laju 0..1, ayun (m) maju-mundur, angkat (m), naik = tinggi tubuh di atas lantai saat ini */
  perbarui(fase: number, laju: number, ayun: number, angkat: number, naik: number) {
    const c = _b.copy(this.pijak);
    c.z += Math.sin(fase) * ayun * laju;
    c.y = this.pijak.y - naik + Math.max(0, Math.cos(fase)) * angkat * laju;
    ik2(this.pangkal, c, this.L1, this.L2, this.tekuk, this.lutut);
    this.paha.atur(this.pangkal, this.lutut);
    this.betis.atur(this.lutut, c);
    this.sendi.position.copy(this.lutut);
    this.telapak.position.copy(c);
  }
}

/** terapkan posisi, arah, jatuh, getar, condong ke root robot; kembalikan sudut getar (untuk dipakai ulang) */
export const terapkanDasar = (root: THREE.Group, k: KeadaanRobot, tinggiPusat: number) => {
  const getar = k.getar > 0 ? Math.sin(k.t * 63 + k.seed) * 0.025 * k.getar : 0;
  root.position.set(k.pos[0] + getar, k.pos[1], k.pos[2]);
  root.rotation.set(0, 0, 0);
  root.rotation.order = "YXZ";
  root.rotation.y = k.yaw + k.geleng;
  // jatuh terguling ke samping di sekitar alas
  root.rotation.z = (k.jatuh * Math.PI) / 2 * 0.95;
  root.rotation.x = k.condong + k.angguk;
  void tinggiPusat;
  root.visible = k.tampak;
};
