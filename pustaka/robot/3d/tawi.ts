// TAWI (T-4W1): kubus krem 60 cm, aksen teal, layar LED di depan, panel surya di atas.
// Modul keluar-masuk (0..1 dari KeadaanRobot.modul): roda (4 roda di bawah), kaki (2 kaki teleskopik),
// tangan (2 lengan capit dari sisi), antena (menyala saat bernarasi).
import * as THREE from "three";
import { cariRobot, ANGKAT_TAWI } from "..";
import type { KeadaanRobot } from "../../mesin/keadaan";
import { Batch, boxC, cyl, part, rata, sphere } from "../../panggung/bahan";
import { LayarLED } from "../../panggung/LayarLED";
import { Lengan, Ruas, buatRoda, ik2, kotakTumpul, type RigRobot } from "./bagian";

const KREM = "#efe6d2", TEAL = "#2bb3a8", GELAP = "#3a4248", BAN = "#2a2e33";
const S = 0.6;

export const buatTawi = (): RigRobot => {
  const info = cariRobot("tawi");
  const root = new THREE.Group();
  const tubuh = new THREE.Group();
  root.add(tubuh);

  // ---- badan statis (digabung per bahan) ----
  const b = new Batch();
  b.add(kotakTumpul(S, S, S, 0.07, 2).translate(0, S / 2, 0), rata(KREM));
  boxC(b, [0, 0.018, 0], [S - 0.06, 0.036, S - 0.06], rata(GELAP));
  // bingkai layar
  b.add(kotakTumpul(0.52, 0.34, 0.03, 0.03, 1).translate(0, 0.36, S / 2 + 0.002), rata(GELAP));
  // garis teal di sisi atas depan + pintu modul di kiri-kanan
  boxC(b, [0, 0.56, S / 2 + 0.004], [0.4, 0.022, 0.012], rata(TEAL));
  for (const sx of [-1, 1]) {
    boxC(b, [sx * (S / 2 + 0.004), 0.32, 0.05], [0.012, 0.15, 0.26], rata(TEAL));
    boxC(b, [sx * (S / 2 + 0.006), 0.32, 0.05], [0.012, 0.11, 0.2], rata(GELAP));
  }
  // panel surya di atas (sel gelap dengan garis)
  boxC(b, [0, S + 0.008, 0.02], [0.44, 0.016, 0.44], rata("#1d3250"));
  for (let i = -1; i <= 1; i++) {
    boxC(b, [i * 0.11, S + 0.018, 0.02], [0.008, 0.006, 0.42], rata("#7f98b5"));
    boxC(b, [0, S + 0.018, 0.02 + i * 0.11], [0.42, 0.006, 0.008], rata("#7f98b5"));
  }
  // dudukan antena
  cyl(b, [-0.17, S, -0.17], 0.035, 0.025, rata(TEAL), 8);
  // lampu status kecil di sudut bawah depan
  sphere(b, [0.22, 0.1, S / 2 + 0.006], 0.012, rata(TEAL), [1, 1, 0.5], 6);
  // punggung: garis teal, pintu baterai berkisi ventilasi, colokan isi daya (tampak belakang tidak polos)
  boxC(b, [0, 0.56, -S / 2 - 0.004], [0.4, 0.022, 0.012], rata(TEAL));
  b.add(kotakTumpul(0.3, 0.3, 0.02, 0.02, 1).translate(0.07, 0.3, -S / 2 - 0.002), rata(GELAP));
  for (let i = 0; i < 5; i++) boxC(b, [0.07, 0.2 + i * 0.05, -S / 2 - 0.013], [0.22, 0.016, 0.008], rata("#68767f"));
  boxC(b, [-0.18, 0.18, -S / 2 - 0.005], [0.08, 0.06, 0.014], rata(TEAL));
  boxC(b, [-0.18, 0.18, -S / 2 - 0.013], [0.04, 0.022, 0.008], rata(GELAP));
  b.build(tubuh);

  const layar = new LayarLED(info.wajah!, info.warnaLED, 0.47, 0.274);
  layar.mesh.position.set(0, 0.36, S / 2 + 0.019);
  tubuh.add(layar.mesh);

  // ---- roda ----
  const rodaG = new THREE.Group();
  tubuh.add(rodaG);
  const roda: THREE.Group[] = [];
  const R = 0.085;
  for (const [x, z] of [[-0.25, 0.19], [0.25, 0.19], [-0.25, -0.19], [0.25, -0.19]] as const) {
    const w = buatRoda(R, 0.07, BAN, TEAL);
    w.position.set(x, -ANGKAT_TAWI.roda + R, z);
    rodaG.add(w);
    roda.push(w);
    rodaG.add(part(new THREE.BoxGeometry(0.03, ANGKAT_TAWI.roda - 0.01, 0.03).translate(0, -(ANGKAT_TAWI.roda - 0.01) / 2, 0), rata(GELAP), [x * 0.82, 0, z]));
  }

  // ---- kaki ----
  const kakiG = new THREE.Group();
  tubuh.add(kakiG);
  const kaki = [-1, 1].map((sx) => {
    const paha = new Ruas(0.028, GELAP);
    const betis = new Ruas(0.024, TEAL);
    const telapak = part(kotakTumpul(0.11, 0.035, 0.15, 0.012, 1), rata(GELAP));
    const lutut = part(new THREE.SphereGeometry(0.034, 8, 6), rata(TEAL));
    kakiG.add(paha.mesh, betis.mesh, telapak, lutut);
    return { sx, paha, betis, telapak, lutut };
  });
  const L1 = 0.19, L2 = 0.19;

  // ---- tangan ----
  const lenganKanan = new Lengan(0.17, 0.16, 0.022, GELAP, TEAL, "capit", -1);
  const lenganKiri = new Lengan(0.17, 0.16, 0.022, GELAP, TEAL, "capit", 1);
  lenganKanan.bahu.position.set(-S / 2 - 0.01, 0.34, 0.06);
  lenganKiri.bahu.position.set(S / 2 + 0.01, 0.34, 0.06);
  tubuh.add(lenganKanan.bahu, lenganKiri.bahu);

  // ---- antena ----
  const antenaG = new THREE.Group();
  antenaG.position.set(-0.17, S + 0.02, -0.17);
  tubuh.add(antenaG);
  antenaG.add(part(new THREE.CylinderGeometry(0.011, 0.016, 0.3, 6).translate(0, 0.15, 0), rata(GELAP)));
  const ujungAntena = new THREE.MeshBasicMaterial({ color: new THREE.Color(TEAL).multiplyScalar(2) });
  const bolaAntena = part(new THREE.SphereGeometry(0.034, 10, 8), ujungAntena, [0, 0.31, 0]);
  antenaG.add(bolaAntena);
  const warnaAntena = new THREE.Color("#56f2df");

  const _v = new THREE.Vector3();
  const tekukLutut = new THREE.Vector3(0, 0, 1);
  const kakiA = new THREE.Vector3(), kakiC = new THREE.Vector3(), lutut = new THREE.Vector3();

  return {
    id: "tawi",
    root,
    pegangan: lenganKanan.ujung,
    layar,
    puncak: (k) => k.modul.roda * ANGKAT_TAWI.roda + k.modul.kaki * ANGKAT_TAWI.kaki + S + 0.12 + 0.3 * k.modul.antena,
    perbarui: (k: KeadaanRobot) => {
      const m = k.modul;
      // badan naik sesuai modul; tanpa roda/kaki: meloncat-loncat kecil saat bergerak
      const tanpaPenggerak = (1 - m.roda) * (1 - m.kaki);
      const loncat = Math.abs(Math.sin(k.fase)) * 0.07 * k.laju * tanpaPenggerak;
      const ayun = m.kaki * Math.abs(Math.sin(k.fase)) * 0.02 * k.laju;
      const santai = Math.sin(k.t * 2.1 + k.seed) * 0.004;
      tubuh.position.y = m.roda * ANGKAT_TAWI.roda + m.kaki * ANGKAT_TAWI.kaki + loncat + ayun + santai;
      // bahasa tubuh kecil menurut ekspresi
      const lama = k.t - k.sejak / 30;
      let condong = 0;
      if (k.ekspresi === "sedih" || k.ekspresi === "lemah") condong = 0.07;
      else if (k.ekspresi === "kaget") condong = -0.09 * Math.max(0, 1 - lama * 2.5);
      else if (k.ekspresi === "marah") condong = 0.05;
      const pantul = k.ekspresi === "gembira" ? Math.abs(Math.sin(k.t * 7)) * 0.025 : 0;
      tubuh.position.y += pantul;
      tubuh.rotation.x = condong + (k.daya < 0.5 ? 0.12 * (1 - k.daya * 2) : 0);

      // roda
      rodaG.visible = m.roda > 0.02;
      rodaG.scale.setScalar(Math.max(0.001, m.roda));
      const sudutRoda = k.jarak / R;
      roda.forEach((w) => (w.rotation.x = sudutRoda));

      // kaki: IK, langkah bergantian
      kakiG.visible = m.kaki > 0.02;
      kakiG.scale.setScalar(Math.max(0.001, m.kaki));
      kaki.forEach((kk, i) => {
        const fase = k.fase + (i ? Math.PI : 0);
        const ayunZ = Math.sin(fase) * 0.11 * k.laju;
        const angkat = Math.max(0, Math.cos(fase)) * 0.07 * k.laju;
        kakiA.set(kk.sx * 0.16, 0.0, 0.0);
        kakiC.set(kk.sx * 0.18, -ANGKAT_TAWI.kaki + 0.02 + angkat, ayunZ + 0.02);
        ik2(kakiA, kakiC, L1, L2, tekukLutut, lutut);
        kk.paha.atur(kakiA, lutut);
        kk.betis.atur(lutut, kakiC);
        kk.lutut.position.copy(lutut);
        kk.telapak.position.set(kakiC.x, kakiC.y - 0.005, kakiC.z + 0.02);
      });

      // tangan
      const adaTangan = m.tangan > 0.02;
      lenganKanan.bahu.visible = lenganKiri.bahu.visible = adaTangan;
      lenganKanan.bahu.scale.setScalar(Math.max(0.001, m.tangan));
      lenganKiri.bahu.scale.setScalar(Math.max(0.001, m.tangan));
      if (adaTangan) {
        let sasaran: THREE.Vector3 | null = null;
        if (k.lengan.raih) {
          root.updateMatrixWorld(true);
          sasaran = tubuh.worldToLocal(_v.set(...k.lengan.raih));
        }
        const aktif = k.lengan.sisi === "kiri" ? lenganKiri : lenganKanan;
        const pasif = aktif === lenganKanan ? lenganKiri : lenganKanan;
        // bahu diskalakan: sasaran dalam koordinat tubuh dibagi skala
        const sk = Math.max(0.001, m.tangan);
        const sLokal = sasaran ? sasaran.clone().sub(aktif.bahu.position).divideScalar(sk).add(aktif.bahu.position) : null;
        aktif.perbarui(sLokal, k.lengan.angkat, k.lengan.lambai, k.t, k.pegang ? 1 : 0);
        pasif.perbarui(null, 0, 0, k.t, 0);
      }

      // antena: menyala mengikuti suara
      antenaG.visible = m.antena > 0.02;
      antenaG.scale.set(1, Math.max(0.001, m.antena), 1);
      ujungAntena.color.copy(warnaAntena).multiplyScalar(1.2 + 3.2 * k.bicara * k.daya);
      bolaAntena.scale.setScalar(1 + 0.5 * k.bicara);

      layar.perbarui({ ekspresi: k.ekspresi, buka: k.buka, bicara: k.bicara, lihat: k.lihat, t: k.t, daya: k.daya });
    },
  };
};
