// Angka acak yang SELALU sama untuk seed yang sama (dari kit part1). Jangan pakai Math.random di pustaka/:
// frame yang sama harus menghasilkan gambar yang sama di render mana pun (dicek oleh `npm run cek-kode`).

/** generator acak ber-seed (Park–Miller); tiap panggilan memberi 0..1 */
export const rng = (seed: number) => {
  let s = (Math.abs(Math.floor(seed)) * 9301 + 49297) % 233280 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

/** hash FNV-1a sebuah teks -> seed positif */
export const hashKey = (key: string) => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 233279) + 1;
};

/** angka acak 0..1 dari bilangan bulat i dan seed s (tanpa keadaan; aman dipanggil per frame) */
export const hh = (i: number, s = 0) => {
  const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** derau halus 1D (nilai -1..1) untuk gerak santai, berubah pelan menurut t */
export const derau = (t: number, s = 0) => {
  const i = Math.floor(t), u = t - i, k = u * u * (3 - 2 * u);
  return (hh(i, s) * (1 - k) + hh(i + 1, s) * k) * 2 - 1;
};

export const jepit = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, v: number) => {
  const x = jepit((v - a) / (b - a || 1e-6));
  return x * x * (3 - 2 * x);
};
/** smootherstep 0..1 (awal dan akhir sangat halus) */
export const halus = (u: number) => {
  const x = jepit(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};
/** sudut a -> b lewat jalur terpendek, t 0..1 */
export const lerpSudut = (a: number, b: number, t: number) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
export const derajat = (d: number) => (d * Math.PI) / 180;
