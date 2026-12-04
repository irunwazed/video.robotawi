// Layar LED (wajah robot & gelembung simbol): kisi 0..255 dari mesin/led.ts disalin ke DataTexture kecil,
// lalu shader menggambar titik-titik LED bulat. Tajam di resolusi berapa pun, satu draw call per layar.
// Nilai LED menyala > 1 (HDR) supaya bloom di render final membuatnya berpendar.
import * as THREE from "three";
import { gambarSimbol, gambarWajah, type BentukWajah, type OpsiWajah, type Simbol } from "../mesin/led";
import { NOINK } from "./kit/core/ink";

const VERT = /* glsl */ `
#include <common>
#include <fog_pars_vertex>
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform sampler2D uKisi;
uniform vec2 uDim;
uniform vec3 uWarna;
uniform vec3 uLatar;
uniform float uGain;
uniform float uBulat;
varying vec2 vUv;
void main() {
  if (uBulat > 0.5) { vec2 e = vUv * 2.0 - 1.0; if (dot(e, e) > 1.0) discard; }
  vec2 g = vec2(vUv.x, 1.0 - vUv.y) * uDim;
  vec2 sel = floor(g);
  vec2 f = fract(g) - 0.5;
  float v = texture2D(uKisi, (sel + 0.5) / uDim).r;
  float d = length(f);
  float titik = smoothstep(0.47, 0.33, d);
  vec3 mati = uLatar + uWarna * 0.045;
  // kurva terang (bukan linear) supaya wajah redup ("lemah", daya rendah) benar-benar tampak redup sesudah bloom
  float e = pow(v, 1.8);
  vec3 nyala = uWarna * (0.12 + uGain * e);
  vec3 c = mix(uLatar, mix(mati, nyala, smoothstep(0.0, 0.08, v)), titik);
  c += uWarna * e * 0.18 * smoothstep(0.75, 0.25, d);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const buatBahan = (tex: THREE.DataTexture, kolom: number, baris: number, warna: string, latar: string, gain: number, bulat: boolean) =>
  new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uKisi: { value: tex },
      uDim: { value: new THREE.Vector2(kolom, baris) },
      uWarna: { value: new THREE.Color(warna) },
      uLatar: { value: new THREE.Color(latar) },
      uGain: { value: gain },
      uBulat: { value: bulat ? 1 : 0 },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    fog: true,
  });

const buatTekstur = (data: Uint8Array, kolom: number, baris: number) => {
  const t = new THREE.DataTexture(data, kolom, baris, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
};

const r2 = (v: number) => Math.round(v * 50) / 50;

export class LayarLED {
  mesh: THREE.Mesh;
  private data: Uint8Array;
  private tex: THREE.DataTexture;
  private kunci = "";
  private bahan: THREE.ShaderMaterial;
  constructor(
    public bentuk: BentukWajah,
    warna: string,
    lebar: number,
    tinggi: number,
    o: { latar?: string; gain?: number } = {},
  ) {
    this.data = new Uint8Array(bentuk.kolom * bentuk.baris);
    this.tex = buatTekstur(this.data, bentuk.kolom, bentuk.baris);
    this.bahan = buatBahan(this.tex, bentuk.kolom, bentuk.baris, warna, o.latar ?? "#071012", o.gain ?? 2.6, !!bentuk.bulat);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(lebar, tinggi), this.bahan);
    this.mesh.layers.set(NOINK);
  }
  perbarui(o: OpsiWajah) {
    // ekspresi beranimasi butuh waktu; yang lain cukup digambar ulang bila ada yang berubah
    const anim = o.ekspresi === "error" || o.ekspresi === "takut" || o.ekspresi === "lemah";
    const k = `${o.ekspresi}|${r2(o.buka ?? 1)}|${r2(o.bicara ?? 0)}|${r2(o.lihat?.[0] ?? 0)},${r2(o.lihat?.[1] ?? 0)}|${r2(o.daya ?? 1)}|${anim ? Math.round((o.t ?? 0) * 30) : 0}`;
    if (k === this.kunci) return;
    this.kunci = k;
    gambarWajah(this.bentuk, o, this.data);
    this.tex.needsUpdate = true;
  }
  set warna(hex: string) {
    (this.bahan.uniforms.uWarna.value as THREE.Color).set(hex);
  }
}

/** gelembung simbol LED yang melayang di atas robot dan selalu menghadap kamera */
export class GelembungSimbol {
  root = new THREE.Group();
  private data = new Uint8Array(14 * 14);
  private tex = buatTekstur(this.data, 14, 14);
  private kunci = "";
  constructor(warna: string, ukuran = 0.34) {
    const layar = new THREE.Mesh(new THREE.PlaneGeometry(ukuran, ukuran), buatBahan(this.tex, 14, 14, warna, "#0a1214", 2.8, true));
    const bingkai = new THREE.Mesh(new THREE.CircleGeometry(ukuran * 0.56, 20), new THREE.MeshBasicMaterial({ color: "#d9d4c6" }));
    bingkai.position.z = -0.004;
    layar.layers.set(NOINK);
    bingkai.layers.set(NOINK);
    this.root.add(bingkai, layar);
    this.root.visible = false;
  }
  perbarui(simbol: Simbol | null, k: number, kamera: THREE.Camera) {
    this.root.visible = !!simbol && k > 0.01;
    if (!simbol || !this.root.visible) return;
    if (simbol !== this.kunci) {
      this.kunci = simbol;
      gambarSimbol(simbol, 14, this.data);
      this.tex.needsUpdate = true;
    }
    this.root.quaternion.copy(kamera.quaternion);
    this.root.scale.setScalar(Math.max(0.001, k));
  }
}
