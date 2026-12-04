// Bentuk 3D properti KATALOG (properti/index.ts). Low-poly flat-shaded seperti robot; asal = alas benda, depan = +z.
// Benda yang bisa menyala memakai bahan `nyala` sendiri (warna diatur per frame dari keadaan nyala 0..1).
import * as THREE from "three";
import { Batch, boxC, cyl, glass, lathe, mat4, rata, rod, sphere } from "../../panggung/bahan";
import { NOINK } from "../../panggung/kit/core/ink";
import { ctex } from "../../panggung/kit/core/paint";
import { lam } from "../../panggung/kit/sets/prims";
import { cariProperti } from "..";
import { daftarProperti3D, type Properti3D } from "./index";

const LOGAM = "#c8ccd0", LOGAM_GELAP = "#7d848a";

/** bahan menyala yang berpindah warna mati -> nyala */
const lampuBenda = (mati: string, hidup: string, kuat = 2.2) => {
  const m = new THREE.MeshBasicMaterial({ color: mati, toneMapped: true, fog: false });
  const a = new THREE.Color(mati), b = new THREE.Color(hidup).multiplyScalar(kuat);
  return { m, atur: (n: number) => m.color.copy(a).lerp(b, n) };
};

const bangun = (id: string, isi: (b: Batch, root: THREE.Group) => Omit<Properti3D, "root" | "lampu"> | void, posLampu?: [number, number, number]) =>
  daftarProperti3D(id, () => {
    const info = cariProperti(id);
    const root = new THREE.Group();
    const b = new Batch();
    const ekstra = isi(b, root) ?? {};
    b.build(root);
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && !(m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial && !(m.material as THREE.Material).transparent) m.castShadow = true;
    });
    return {
      root,
      genggam: info?.genggam,
      lampu: info?.lampu && posLampu ? { pos: posLampu, ...info.lampu } : undefined,
      ...ekstra,
    };
  });

// ---- baut: kepala heksagon + batang berulir, tergeletak (sumbu x) ----
bangun("baut", (b) => {
  const m = rata(LOGAM);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.024, 6).rotateZ(Math.PI / 2), m, mat4([-0.048, 0.03, 0]));
  b.add(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 8).rotateZ(Math.PI / 2), m, mat4([0.012, 0.03, 0]));
  for (let i = 0; i < 6; i++) b.add(new THREE.TorusGeometry(0.0145, 0.003, 3, 8).rotateY(Math.PI / 2), rata(LOGAM_GELAP), mat4([0.0 + i * 0.012, 0.03, 0]));
});

// ---- sel baterai: silinder biru tua, tutup hijau, strip indikator 4 segmen ----
bangun("sel-baterai", (b, root) => {
  cyl(b, [0, 0, 0], 0.045, 0.17, rata("#2a3a5a"), 12);
  cyl(b, [0, 0.17, 0], 0.046, 0.03, rata("#4fbf6a"), 12);
  cyl(b, [0, 0.2, 0], 0.014, 0.012, rata(LOGAM), 8);
  const led = lampuBenda("#1a2a22", "#7dff9a");
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 0.006), led.m);
    s.position.set(0, 0.04 + i * 0.03, 0.045);
    s.layers.set(NOINK);
    root.add(s);
  }
  return { perbarui: (n) => led.atur(n) };
}, [0, 0.1, 0.08]);

// ---- senter: badan kuning sepanjang z, kepala lebar, lensa + berkas cahaya ----
bangun("senter", (b, root) => {
  b.add(new THREE.CylinderGeometry(0.024, 0.024, 0.17, 10).rotateX(Math.PI / 2), rata("#e8c430"), mat4([0, 0.03, -0.02]));
  b.add(new THREE.CylinderGeometry(0.036, 0.026, 0.05, 12).rotateX(Math.PI / 2), rata("#3a3e44"), mat4([0, 0.036, 0.085]));
  boxC(b, [0, 0.056, -0.03], [0.012, 0.008, 0.03], rata("#d0312d"));
  const lensa = lampuBenda("#8a8f96", "#fff1c8", 2.6);
  const l = new THREE.Mesh(new THREE.CircleGeometry(0.032, 14), lensa.m);
  l.position.set(0, 0.036, 0.111);
  l.layers.set(NOINK);
  const berkasM = new THREE.MeshBasicMaterial({ color: "#fff1c8", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const berkas = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.4, 16, 1, true).rotateX(-Math.PI / 2).translate(0, 0.036, 0.81), berkasM);
  berkas.layers.set(NOINK);
  root.add(l, berkas);
  return { perbarui: (n) => { lensa.atur(n); berkasM.opacity = 0.16 * n; berkas.visible = n > 0.02; } };
}, [0, 0.036, 0.3]);

// ---- lentera surya: alas, kaca dengan inti menyala, tutup berpanel surya, gagang ----
bangun("lentera", (b, root) => {
  cyl(b, [0, 0, 0], 0.07, 0.03, rata("#3a3e44"), 12);
  cyl(b, [0, 0.19, 0], 0.074, 0.03, rata("#3a3e44"), 12);
  boxC(b, [0, 0.225, 0], [0.11, 0.01, 0.11], rata("#1d3a66"));
  for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) rod(b, [Math.sin(a) * 0.062, 0.03, Math.cos(a) * 0.062], [Math.sin(a) * 0.062, 0.19, Math.cos(a) * 0.062], 0.006, rata("#3a3e44"), 4);
  b.add(new THREE.TorusGeometry(0.05, 0.006, 4, 12, Math.PI), rata("#3a3e44"), mat4([0, 0.235, 0]));
  cyl(b, [0, 0.03, 0], 0.06, 0.16, glass("#fff4dc", 0.3), 12);
  const inti = lampuBenda("#8a8070", "#ffd39a", 2.8);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 8).translate(0, 0.11, 0), inti.m);
  m.layers.set(NOINK);
  root.add(m);
  return { perbarui: (n) => inti.atur(n) };
}, [0, 0.12, 0]);

// ---- buku: sampul kain merah tua, halaman krem ----
bangun("buku", (b) => {
  boxC(b, [0, 0.02, 0], [0.16, 0.04, 0.22], rata("#7a2a2a"));
  boxC(b, [0.006, 0.02, 0], [0.152, 0.032, 0.212], rata("#f0e6cc"));
  boxC(b, [-0.078, 0.02, 0], [0.012, 0.042, 0.222], rata("#5a1e1e"));
  boxC(b, [0, 0.0405, 0.06], [0.1, 0.002, 0.02], rata("#c9a54a"));
});

// ---- foto berbingkai berdiri: siluet keluarga manusia di depan rumah (tanpa wajah/kata) ----
const fotoTex = () =>
  ctex("foto-keluarga", 256, 200, (g) => {
    g.fillStyle = "#f4efe2";
    g.fillRect(0, 0, 256, 200);
    const gr = g.createLinearGradient(0, 14, 0, 186);
    gr.addColorStop(0, "#b8c8d0");
    gr.addColorStop(1, "#d8c8a8");
    g.fillStyle = gr;
    g.fillRect(14, 14, 228, 172);
    g.fillStyle = "#a89880";
    g.fillRect(150, 70, 80, 80);
    g.beginPath(); g.moveTo(140, 72); g.lineTo(190, 36); g.lineTo(240, 72); g.fill();
    g.fillStyle = "#4a4238";
    const orang = (x: number, s: number) => {
      g.beginPath(); g.arc(x, 186 - 92 * s, 11 * s, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(x - 20 * s, 186); g.quadraticCurveTo(x, 186 - 150 * s, x + 20 * s, 186); g.fill();
    };
    orang(70, 1); orang(112, 0.95); orang(92, 0.6);
    g.fillStyle = "rgba(240,220,170,0.25)";
    g.fillRect(14, 14, 228, 172);
  });
bangun("foto", (b) => {
  boxC(b, [0, 0.055, 0], [0.14, 0.11, 0.008], rata("#e8e0cc"), 0, -0.12);
  b.add(new THREE.PlaneGeometry(0.124, 0.094), lam("foto-keluarga", () => ({ map: fotoTex() })), mat4([0, 0.0555, 0.0045], 0, [1, 1, 1], -0.12));
  rod(b, [0, 0.09, -0.008], [0, 0.0, -0.05], 0.004, rata("#e8e0cc"), 4);
});

// ---- kunci inggris: gagang pipih + kepala bercabang ----
bangun("kunci-inggris", (b) => {
  const m = rata("#aab3bb");
  boxC(b, [0, 0.01, -0.04], [0.034, 0.018, 0.22], m);
  boxC(b, [0, 0.01, -0.04], [0.02, 0.02, 0.16], rata(LOGAM_GELAP));
  boxC(b, [0, 0.01, 0.095], [0.08, 0.02, 0.05], m);
  for (const s of [-1, 1]) boxC(b, [s * 0.028, 0.01, 0.135], [0.024, 0.02, 0.045], m);
  b.add(new THREE.CylinderGeometry(0.014, 0.014, 0.022, 10), rata(LOGAM_GELAP), mat4([0, 0.01, 0.065]));
});

// ---- gembor siram: badan, corot panjang, gagang ----
bangun("penyiram", (b) => {
  const m = rata("#4fa8a0");
  lathe(b, [[0.07, 0], [0.08, 0.04], [0.08, 0.16], [0.06, 0.19], [0.001, 0.19]], m, [0, 0, 0], 12);
  rod(b, [0.06, 0.04, 0], [0.2, 0.17, 0], 0.012, m, 6);
  b.add(new THREE.CylinderGeometry(0.028, 0.014, 0.03, 10).rotateZ(-Math.PI / 4), m, mat4([0.21, 0.18, 0]));
  b.add(new THREE.TorusGeometry(0.06, 0.01, 4, 12, Math.PI), m, mat4([-0.02, 0.2, 0], Math.PI / 2));
});

// ---- radio transistor: badan kayu-krem, gril pengeras, skala jarum menyala, antena, gagang ----
bangun("radio", (b, root) => {
  boxC(b, [0, 0.08, 0], [0.28, 0.16, 0.09], rata("#c8a878"));
  boxC(b, [0, 0.08, 0.0], [0.284, 0.04, 0.094], rata("#7a4a2a"));
  b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 16).rotateX(Math.PI / 2), rata("#3a3430"), mat4([-0.07, 0.085, 0.047]));
  for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.012 + i * 0.011, 0.002, 3, 16), rata("#8a7a68"), mat4([-0.07, 0.085, 0.053]));
  for (const x of [0.04, 0.11]) b.add(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 10).rotateX(Math.PI / 2), rata("#3a3430"), mat4([x, 0.035, 0.05]));
  rod(b, [0.12, 0.16, -0.02], [0.17, 0.32, -0.02], 0.004, rata(LOGAM), 4);
  b.add(new THREE.TorusGeometry(0.07, 0.008, 4, 12, Math.PI), rata("#3a3430"), mat4([0, 0.16, 0]));
  const skala = lampuBenda("#5a5040", "#ffb45a", 2.0);
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.035), skala.m);
  s.position.set(0.075, 0.115, 0.0465);
  s.layers.set(NOINK);
  const jarum = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.03, 0.002), rata("#d0312d"));
  jarum.position.set(0.06, 0.115, 0.048);
  root.add(s, jarum);
  return { perbarui: (n, t) => { skala.atur(n); jarum.position.x = 0.075 + Math.sin(t * 0.7) * 0.035 * n; } };
}, [0.075, 0.12, 0.12]);

// ---- paket kardus bertali ----
bangun("paket", (b) => {
  boxC(b, [0, 0.08, 0], [0.22, 0.16, 0.18], rata("#c8a070"));
  boxC(b, [0, 0.1605, 0], [0.222, 0.002, 0.05], rata("#d8c8a0"));
  boxC(b, [0, 0.08, 0], [0.012, 0.164, 0.184], rata("#8a6a4a"));
  boxC(b, [0, 0.08, 0], [0.224, 0.164, 0.012], rata("#8a6a4a"));
  boxC(b, [0.05, 0.1, 0.0905], [0.06, 0.04, 0.002], rata("#f4efe2"));
});

// ---- cangkir teh + tatakan ----
bangun("cangkir", (b) => {
  const putih = rata("#f4f1ea");
  cyl(b, [0, 0, 0], 0.06, 0.008, putih, 16);
  lathe(b, [[0.026, 0.008], [0.034, 0.03], [0.042, 0.064], [0.039, 0.064], [0.03, 0.032], [0.001, 0.012]], putih, [0, 0, 0], 16);
  b.add(new THREE.TorusGeometry(0.041, 0.002, 3, 16).rotateX(Math.PI / 2), rata("#d4a83a"), mat4([0, 0.064, 0]));
  b.add(new THREE.CircleGeometry(0.036, 14).rotateX(-Math.PI / 2), rata("#9a5a2a"), mat4([0, 0.054, 0]));
  b.add(new THREE.TorusGeometry(0.014, 0.004, 4, 10, Math.PI * 1.3), putih, mat4([0.045, 0.04, 0], 0, [1, 1, 1], 0, -Math.PI / 2 - 0.5));
});

// ---- bola lampu: kaca, filamen menyala, ulir logam ----
bangun("bola-lampu", (b, root) => {
  cyl(b, [0, 0, 0], 0.016, 0.03, rata(LOGAM_GELAP), 10);
  for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(0.017, 0.002, 3, 10).rotateX(Math.PI / 2), rata(LOGAM), mat4([0, 0.007 + i * 0.008, 0]));
  sphere(b, [0, 0.068, 0], 0.034, glass("#f4f8ff", 0.35), [1, 1.1, 1], 14);
  const fil = lampuBenda("#6a6458", "#ffd890", 3.0);
  const f = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 4, 10), fil.m);
  f.position.set(0, 0.066, 0);
  f.layers.set(NOINK);
  const pijar = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd890").multiplyScalar(1.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  pijar.position.set(0, 0.068, 0);
  pijar.layers.set(NOINK);
  root.add(f, pijar);
  return { perbarui: (n) => { fil.atur(n); (pijar.material as THREE.MeshBasicMaterial).opacity = 0.35 * n; } };
}, [0, 0.07, 0]);

// ---- pot bunga ----
bangun("pot-bunga", (b) => {
  lathe(b, [[0.05, 0], [0.07, 0.11], [0.075, 0.11], [0.075, 0.13], [0.001, 0.13]], rata("#c0643a"), [0, 0, 0], 12);
  rod(b, [0, 0.12, 0], [0.01, 0.26, 0.01], 0.006, rata("#4f7d3a"), 4);
  for (const [x, z] of [[0.04, 0.0], [-0.035, 0.02]] as const) sphere(b, [x, 0.17, z], 0.03, rata("#5aa83c"), [1.4, 0.4, 0.8], 6);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    sphere(b, [0.01 + Math.cos(a) * 0.028, 0.27, 0.01 + Math.sin(a) * 0.028], 0.02, rata("#f2c230"), [1, 0.4, 1], 6);
  }
  sphere(b, [0.01, 0.272, 0.01], 0.016, rata("#6a4a2a"), [1, 0.6, 1], 6);
});

// ---- peta tergulung + pita merah ----
bangun("peta", (b) => {
  b.add(new THREE.CylinderGeometry(0.024, 0.024, 0.32, 12).rotateZ(Math.PI / 2), rata("#e8dcc0"), mat4([0, 0.024, 0]));
  for (const x of [-0.16, 0.16]) b.add(new THREE.CircleGeometry(0.024, 12).rotateY(x > 0 ? Math.PI / 2 : -Math.PI / 2), rata("#c8b898"), mat4([x + Math.sign(x) * 0.001, 0.024, 0]));
  b.add(new THREE.TorusGeometry(0.025, 0.004, 4, 12).rotateY(Math.PI / 2), rata("#c8302a"), mat4([0.03, 0.024, 0]));
});
