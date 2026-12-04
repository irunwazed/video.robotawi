// SEMA: robot lampu lalu lintas. Tiang ramping 2,25 m di atas alas peluncur, kepala rumah lampu kuning dengan
// papan latar hitam. Lampu merah (atas) dan hijau (bawah) mengikuti suasana hati; layar LED wajah menggantikan
// slot kuning di tengah. Dua lengan bendera semafor di tiang untuk isyarat (tidak bisa memegang benda).
import * as THREE from "three";
import { cariRobot } from "..";
import type { KeadaanRobot } from "../../mesin/keadaan";
import { Batch, boxC, cyl, mat4, nyala, part, rata, rataDua } from "../../panggung/bahan";
import { LayarLED } from "../../panggung/LayarLED";
import { Lengan, bahasaTubuh, gerakLengan, kotakTumpul, type RigRobot } from "./bagian";

const KUNING = "#e8c032", GELAP = "#2f353b", ABU = "#7a838b", HITAM = "#1b1f23", PUTIH = "#f1ede4";
const Y0 = 1.34, TINGGI = 0.91, LEBAR = 0.46, TEBAL = 0.32;
const MERAH = new THREE.Color("#ff3b30"), HIJAU = new THREE.Color("#34d058");
const R_LAMPU = 0.07;

/** tudung lampu: cangkang setengah silinder di atas lensa, menjorok ke depan */
const tudung = (b: Batch, y: number, z: number) =>
  b.add(new THREE.CylinderGeometry(R_LAMPU + 0.018, R_LAMPU + 0.018, 0.1, 12, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(0, 0, 0.05), rataDua(HITAM), mat4([0, y, z]));

export const buatSema = (): RigRobot => {
  const info = cariRobot("sema");
  const root = new THREE.Group();
  const tubuh = new THREE.Group();
  root.add(tubuh);

  const b = new Batch();
  // alas peluncur: piringan berat + rok
  cyl(b, [0, 0, 0], 0.34, 0.05, rata(HITAM), 16);
  cyl(b, [0, 0.05, 0], 0.3, 0.08, rata(GELAP), 16, 0.2);
  // tiang dengan pita hazard di bawah
  cyl(b, [0, 0.13, 0], 0.052, Y0 - 0.13, rata(ABU), 10);
  for (let i = 0; i < 6; i++) cyl(b, [0, 0.16 + i * 0.05, 0], 0.06, 0.05, rata(i % 2 ? HITAM : KUNING), 10);
  // klem bahu lengan bendera
  cyl(b, [0, 1.1, 0], 0.075, 0.1, rata(GELAP), 10);
  // kepala: rumah lampu + papan latar (tepi putih)
  b.add(kotakTumpul(LEBAR, TINGGI, TEBAL, 0.06, 2).translate(0, Y0 + TINGGI / 2, 0), rata(KUNING));
  boxC(b, [0, Y0 + TINGGI / 2, -TEBAL / 2 - 0.012], [0.66, 1.02, 0.022], rata(PUTIH));
  boxC(b, [0, Y0 + TINGGI / 2, -TEBAL / 2 - 0.016], [0.6, 0.96, 0.024], rata(HITAM));
  // bingkai layar wajah (slot tengah)
  b.add(kotakTumpul(0.39, 0.39, 0.03, 0.03, 1).translate(0, info.tinggiMata, TEBAL / 2 + 0.002), rata(HITAM));
  // lampu merah (atas) & hijau (bawah): dudukan gelap + tudung
  const yMerah = 2.04, yHijau = 1.45;
  for (const y of [yMerah, yHijau]) {
    b.add(new THREE.CylinderGeometry(R_LAMPU + 0.012, R_LAMPU + 0.012, 0.02, 14).rotateX(Math.PI / 2), rata(HITAM), mat4([0, y, TEBAL / 2 + 0.004]));
    tudung(b, y, TEBAL / 2);
  }
  // baut sudut kepala
  for (const [x, y] of [[-0.18, Y0 + 0.06], [0.18, Y0 + 0.06], [-0.18, Y0 + TINGGI - 0.06], [0.18, Y0 + TINGGI - 0.06]]) {
    b.add(new THREE.SphereGeometry(0.014, 6, 4), rata(GELAP), mat4([x, y, TEBAL / 2 + 0.002]));
  }
  b.build(tubuh);

  // lensa lampu (warna diubah tiap frame)
  const lensa = (y: number) => {
    const m = nyala("#000000");
    tubuh.add(part(new THREE.CylinderGeometry(R_LAMPU, R_LAMPU, 0.012, 16).rotateX(Math.PI / 2), m, [0, y, TEBAL / 2 + 0.016]));
    return m;
  };
  const lampuMerah = lensa(yMerah), lampuHijau = lensa(yHijau);

  const layar = new LayarLED(info.wajah!, info.warnaLED, 0.34, 0.34);
  layar.mesh.position.set(0, info.tinggiMata, TEBAL / 2 + 0.019);
  tubuh.add(layar.mesh);

  // lengan bendera (kanan = -x)
  const kanan = new Lengan(0.3, 0.28, 0.022, ABU, "#d9412b", "bendera", -1);
  const kiri = new Lengan(0.3, 0.28, 0.022, ABU, "#d9412b", "bendera", 1);
  kanan.bahu.position.set(-0.085, 1.15, 0);
  kiri.bahu.position.set(0.085, 1.15, 0);
  tubuh.add(kanan.bahu, kiri.bahu);
  const diam = { kanan: new THREE.Vector3(-0.06, -0.5, 0.08), kiri: new THREE.Vector3(0.06, -0.5, 0.08) };

  const _c = new THREE.Color();
  return {
    id: "sema",
    root,
    pegangan: null,
    layar,
    puncak: () => 2.3,
    perbarui: (k: KeadaanRobot) => {
      const { condong, pantul } = bahasaTubuh(k);
      // meluncur: badan sedikit bergoyang, condong bawaan dari root
      tubuh.position.y = pantul + Math.sin(k.t * 1.9 + k.seed) * 0.003;
      tubuh.rotation.x = condong * 0.6;
      tubuh.rotation.z = Math.sin(k.t * 1.3 + k.seed) * 0.006 + Math.sin(k.fase) * 0.01 * k.laju;
      gerakLengan(root, tubuh, kanan, kiri, k, diam);
      // lampu suasana hati: merah = marah/kaget/takut/error, hijau = senang/gembira/cinta; menyala pelan
      const lama = Math.min(1, Math.max(0, (k.t - k.sejak / 30) * 4));
      const e = k.ekspresi;
      const merah = e === "marah" || e === "kaget" || e === "takut" || e === "error" ? lama : 0;
      const hijau = e === "senang" || e === "gembira" || e === "cinta" ? lama : 0;
      const kedip = e === "error" ? (Math.floor(k.t * 6) % 2 ? 1 : 0.2) : 1;
      lampuMerah.color.copy(_c.copy(MERAH).multiplyScalar((0.14 + 2.4 * merah * kedip) * k.daya));
      lampuHijau.color.copy(_c.copy(HIJAU).multiplyScalar((0.14 + 2.4 * hijau) * k.daya));
      layar.perbarui({ ekspresi: k.ekspresi, buka: k.buka, bicara: k.bicara, lihat: k.lihat, t: k.t, daya: k.daya });
    },
  };
};
