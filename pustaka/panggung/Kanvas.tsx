// Satu kanvas WebGL (ThreeCanvas Remotion) untuk satu dunia 3D. Dunia dibangun sekali (per `kunci`), lalu tiap
// frame `perbarui(f)` mengatur semua objek dari keadaan murni dan kanvas menggambar:
//   draf  : tanpa efek pasca, tone map Neutral langsung di renderer (cepat, untuk pratinjau)
//   final : MSAA 4 -> (garis tepi opsional) -> bloom + tone map Neutral + grade warna
// Animasi TIDAK memakai useFrame; useFrame (prioritas 1) hanya menggambar komposer.
import React, { useEffect, useMemo } from "react";
import { cancelRender } from "remotion";
import * as THREE from "three";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import type { Kualitas } from "../mesin/tipe";
import { REF } from "./kit/core/ref";
import { InkPass, NOINK, noInkFallback } from "./kit/core/ink";
import { GradeEffect, GRADES, gradeFor, type GradeKey } from "./kit/core/grade";

export type Dunia3D = {
  root: THREE.Object3D;
  /** atur seluruh dunia + kamera untuk frame f */
  perbarui: (f: number, kamera: THREE.PerspectiveCamera, scene: THREE.Scene) => { grade: GradeKey };
  buang?: () => void;
};

const buatBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.55, luminanceThreshold: 1.0, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 5, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((REF.h * w) / Math.max(h, 1)), REF.h);
  return b;
};

const Dalam: React.FC<{ buat: () => Dunia3D; kunci: string; f: number; kualitas: Kualitas; garis: boolean }> = ({ buat, kunci, f, kualitas, garis }) => {
  const { gl, camera, scene } = useThree();
  // GPU terintegrasi kadang gagal mengompilasi shader / kehilangan konteks: hasilnya frame PUTIH tanpa error.
  // Gagalkan render dengan jelas (alat mengulang sekali) daripada diam-diam menghasilkan gambar kosong.
  // (kanvas yang dilepas saat ganti adegan juga memicu "webglcontextlost" lewat forceContextLoss: abaikan itu)
  useEffect(() => {
    const kanvas = gl.domElement;
    let aktif = true;
    gl.debug.onShaderError = () => {
      if (aktif && kanvas.isConnected) cancelRender(new Error("WebGL: shader gagal dikompilasi (GPU sibuk / konteks hilang)"));
    };
    const hilang = (e: Event) => {
      if (!aktif || !kanvas.isConnected) return;
      e.preventDefault();
      cancelRender(new Error("WebGL: konteks GPU hilang"));
    };
    kanvas.addEventListener("webglcontextlost", hilang);
    return () => {
      aktif = false;
      kanvas.removeEventListener("webglcontextlost", hilang);
    };
  }, [gl]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const dunia = useMemo(() => buat(), [kunci]);
  useEffect(() => () => dunia.buang?.(), [dunia]);
  const final = kualitas === "final";
  const fx = useMemo(() => {
    if (!final) return null;
    return {
      ink: garis ? new InkPass(scene, camera as THREE.PerspectiveCamera) : null,
      bloom: buatBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES.day, 1),
    };
  }, [final, garis, scene, camera]);
  const komposer = useMemo(() => {
    if (!fx) {
      gl.toneMapping = THREE.NeutralToneMapping;
      gl.toneMappingExposure = 1;
      return null;
    }
    gl.toneMapping = THREE.NoToneMapping;
    const c = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    c.addPass(new RenderPass(scene, camera));
    if (fx.ink) c.addPass(fx.ink);
    c.addPass(new EffectPass(camera, fx.bloom, fx.tone, fx.grade));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => () => { komposer?.dispose(); fx?.ink?.dispose(); }, [komposer, fx]);
  const sinkron = (frame: number) => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.layers.enable(NOINK);
    const hasil = dunia.perbarui(frame, cam, scene);
    if (fx) {
      noInkFallback(dunia.root);
      gradeFor(fx.grade, hasil.grade);
    }
  };
  sinkron(f);
  useFrame(() => { // cek-kode: boleh (hanya menggambar keadaan frame Remotion `f`, tanpa waktu nyata)
    sinkron(f);
    if (komposer) {
      const ukuran = new THREE.Vector2();
      gl.getSize(ukuran);
      komposer.setSize(ukuran.width, ukuran.height);
      gl.autoClear = true;
      komposer.render(1 / 30);
    } else {
      gl.render(scene, camera);
    }
  }, 1);
  return <primitive object={dunia.root} dispose={null} />;
};

export const Kanvas: React.FC<{
  lebar: number;
  tinggi: number;
  kualitas: Kualitas;
  /** garis tepi tinta (gaya "garis"); hanya di kualitas final */
  garis?: boolean;
  buat: () => Dunia3D;
  /** ganti kunci = bangun ulang dunia */
  kunci: string;
  f: number;
  style?: React.CSSProperties;
}> = ({ lebar, tinggi, kualitas, garis = false, buat, kunci, f, style }) => {
  REF.h = Math.min(lebar, tinggi) >= 1080 ? tinggi : 1080;
  return (
    <div style={{ position: "absolute", inset: 0, ...style }}>
      <ThreeCanvas
        width={lebar}
        height={tinggi}
        shadows={kualitas === "final"}
        gl={{ antialias: kualitas !== "final", stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: true }}
        camera={{ fov: 36, near: 0.05, far: 1500 }}
      >
        <Dalam buat={buat} kunci={kunci} f={f} kualitas={kualitas} garis={garis} />
      </ThreeCanvas>
    </div>
  );
};
