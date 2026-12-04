// Lingkungan satu panggung: kubah langit bergradasi, bintang, bulan, matahari (satu-satunya pembuat bayangan),
// kabut, dan 4 lampu praktis terdekat. Diatur ulang tiap frame dari PresetCahaya (murni dari waktu & cuaca).
import * as THREE from "three";
import { rng } from "../mesin/acak";
import { NOINK } from "./kit/core/ink";
import { TONE, untone } from "./kit/core/shade";
import { arahMatahari, type PresetCahaya } from "./cahaya";

/** lampu praktis; `redup` = decay (bawaan 2). Benda kecil di tangan memakai 1 supaya lantai di bawahnya tidak putih */
export type LampuPraktis = { pos: [number, number, number]; warna: string; kuat: number; jarak: number; redup?: number };

export class Lingkungan {
  root = new THREE.Group();
  sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private langit: THREE.Mesh;
  private bahanLangit: THREE.ShaderMaterial;
  private bintang: THREE.Points;
  private bulan: THREE.Sprite;
  private kabut = new THREE.Fog("#b8d0ec", 30, 300);
  private praktis: THREE.PointLight[] = [];
  private arah = new THREE.Vector3(0, 1, 0);

  constructor(bayangan: boolean, ukuranBayangan = 2048) {
    this.bahanLangit = new THREE.ShaderMaterial({
      uniforms: {
        c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() },
        kilat: { value: 0 },
      },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; uniform float kilat; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(-0.15, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          c += vec3(0.75, 0.82, 1.0) * kilat;
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.langit = new THREE.Mesh(new THREE.SphereGeometry(1100, 32, 16), this.bahanLangit);
    this.langit.renderOrder = -2;
    this.langit.frustumCulled = false;
    this.langit.layers.set(NOINK);
    this.root.add(this.langit);

    // bintang: satu objek Points (murah)
    const r = rng(88), pos: number[] = [];
    for (let i = 0; i < 420; i++) {
      const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1) * 0.62 + 0.1, d = 680;
      pos.push(d * Math.sin(ph) * Math.cos(th), d * Math.cos(ph), d * Math.sin(ph) * Math.sin(th));
    }
    const gb = new THREE.BufferGeometry();
    gb.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    this.bintang = new THREE.Points(gb, new THREE.PointsMaterial({ color: new THREE.Color(2.2, 2.1, 2.4), size: 2.2, sizeAttenuation: false, fog: false, depthWrite: false }));
    this.bintang.frustumCulled = false;
    this.bintang.layers.set(NOINK);
    this.root.add(this.bintang);

    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const g = cv.getContext("2d")!;
    const gr = g.createRadialGradient(64, 64, 50, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    this.bulan = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), color: new THREE.Color(2.1, 2.05, 1.9), fog: false, depthWrite: false }));
    this.bulan.layers.set(NOINK);
    this.bulan.frustumCulled = false;
    this.root.add(this.bulan);

    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.5);
    this.sun = new THREE.DirectionalLight("#fff3e0", 3);
    this.sun.castShadow = bayangan;
    if (bayangan) this.sun.shadow.mapSize.set(ukuranBayangan, ukuranBayangan);
    this.root.add(this.hemi, this.sun, this.sun.target);
    for (let i = 0; i < 4; i++) {
      const p = new THREE.PointLight("#ffffff", 0, 6, 2);
      p.castShadow = false;
      this.praktis.push(p);
      this.root.add(p);
    }
  }

  terapkan(p: PresetCahaya, depan: number, scene: THREE.Scene, fokus: THREE.Vector3, kamera: THREE.Vector3, kilat = 0, lampu: LampuPraktis[] = []) {
    const { L, K } = p;
    this.arah.set(...arahMatahari(p, depan)).normalize();
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI * (1 + kilat * 1.5);
    const jarak = kamera.distanceTo(fokus), Rr = THREE.MathUtils.clamp(jarak * 1.15 + 6, 10, 60);
    this.sun.position.copy(fokus).addScaledVector(this.arah, 200);
    this.sun.target.position.copy(fokus);
    if (this.sun.castShadow) {
      const sc = this.sun.shadow.camera;
      sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 420;
      sc.updateProjectionMatrix();
      this.sun.shadow.bias = L.bias;
      this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    }
    TONE.uLitCol.value.set(...L.lit).multiplyScalar(1 + kilat * 0.8);
    TONE.uShadeCol.value.set(...L.shade).multiplyScalar(1 + kilat * 1.2);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = K.sat;
    TONE.uPtK.value = L.ptK;
    const su = this.bahanLangit.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d));
    (su.e.value as THREE.Vector4).set(e[1], e[2], e[3], e[4]);
    su.kilat.value = kilat * 0.6;
    this.langit.position.copy(kamera);
    this.bintang.position.copy(kamera);
    this.bintang.visible = p.bintang;
    this.bulan.visible = p.bintang;
    if (p.bintang) {
      this.bulan.position.copy(kamera).add(new THREE.Vector3(-0.35, 0.5, -1).normalize().multiplyScalar(600));
      this.bulan.scale.setScalar(34);
    }
    untone(L.fog, this.kabut.color);
    this.kabut.near = L.fogNear;
    this.kabut.far = L.fogFar;
    scene.fog = this.kabut;
    scene.background = null;
    // 4 lampu praktis terdekat dari fokus
    const urut = [...lampu].sort((a, b) => fokus.distanceToSquared(new THREE.Vector3(...a.pos)) - fokus.distanceToSquared(new THREE.Vector3(...b.pos)));
    this.praktis.forEach((pl, i) => {
      const s = urut[i];
      if (!s) { pl.intensity = 0; return; }
      pl.position.set(...s.pos);
      pl.distance = s.jarak;
      pl.decay = s.redup ?? 2;
      pl.color.set(s.warna);
      pl.intensity = s.kuat;
    });
  }
}
