// Registri latar (data murni, tanpa three.js): titik bernama, batas, halangan, dan aturan kamera tiap lokasi.
// Bangunan 3D-nya ada di latar/3d/<id>.ts. Satuan meter; kamera "depan" ada di +z memandang ke -z.
// Tambah latar baru lewat /latar-baru.
import type { Waktu } from "../mesin/tipe";

export type InfoTitik = {
  /** [x, z] meter */
  pos: [number, number];
  /** ketinggian lantai di titik ini (m), mis. di atas atap */
  y?: number;
  /** arah hadap bawaan (derajat; 0 = ke kamera depan) */
  hadap?: number;
  /** "luar" = di luar layar (untuk masuk/keluar); "atas" = hanya robot terbang */
  jenis?: "berdiri" | "luar" | "atas";
  ket: string;
};

export type Kotak = { min: [number, number, number]; max: [number, number, number]; nama?: string };

export type InfoLatar = {
  id: string;
  nama: string;
  ket: string;
  waktu: Waktu;
  /** id SFX suasana bawaan */
  suasana?: string;
  /** daerah yang boleh dilalui robot: [xmin, zmin, xmax, zmax] */
  batas: [number, number, number, number];
  /** halangan padat (untuk jalur robot dan agar kamera tidak masuk ke benda) */
  penghalang: Kotak[];
  titik: Record<string, InfoTitik>;
  /** arah kamera depan (derajat) */
  depan: number;
  /** rentang sudut kamera yang aman dari arah depan (derajat); di luar itu set tidak dibangun */
  sudut: [number, number];
  /** posisi kamera harus di dalam kotak ini */
  kameraAman: Kotak;
  /** tinggi langit-langit (interior) */
  atap?: number;
  dalam?: boolean;
};

export const LATAR: InfoLatar[] = [
  {
    id: "depot",
    nama: "The Depot",
    ket: "Terminal bus beratap panel surya, rumah bersama para robot. Bus tua berlumut, bengkel Grit, kebun Sprout, bantalan isi daya.",
    waktu: "siang",
    suasana: "suasana-depot",
    batas: [-8, -3, 8, 3.6],
    penghalang: [
      { min: [-8.6, 0, -5.6], max: [0.2, 3.2, -3.4], nama: "bus tua" },
      { min: [5.9, 0, -2.4], max: [7.0, 1.0, 0.2], nama: "meja bengkel" },
      { min: [-7.6, 0, -0.4], max: [-6.4, 0.7, 3.0], nama: "bedeng kebun" },
      { min: [-2.6, 0, -3.3], max: [-0.6, 0.9, -2.7], nama: "bangku" },
    ],
    titik: {
      panggung: { pos: [0, 0.6], ket: "tengah depot, tempat berkumpul" },
      bangku: { pos: [-1.6, -2.15], hadap: 0, ket: "di depan bangku halte" },
      colokan: { pos: [2.6, 0.2], ket: "bantalan isi daya bercahaya" },
      bengkel: { pos: [5.0, -1.1], hadap: 90, ket: "di depan meja kerja Grit (sisi kanan)" },
      kebun: { pos: [-5.5, 1.3], hadap: -90, ket: "di depan bedeng kebun Sprout (sisi kiri)" },
      "bus-tua": { pos: [-3.4, -2.6], hadap: 20, ket: "di depan pintu bus tua" },
      "papan-jadwal": { pos: [1.0, -2.2], hadap: 0, ket: "di bawah papan jadwal bergambar" },
      gerbang: { pos: [7.2, 1.2], hadap: -90, ket: "pintu masuk depot (kanan)" },
      "atap-surya": { pos: [0.5, -0.6], y: 4.45, jenis: "atas", ket: "di atas atap panel surya (robot terbang)" },
      "luar-kanan": { pos: [11.5, 1.2], jenis: "luar", ket: "di luar layar, kanan" },
      "luar-kiri": { pos: [-11.5, 1.0], jenis: "luar", ket: "di luar layar, kiri" },
    },
    depan: 0,
    sudut: [-75, 75],
    kameraAman: { min: [-13, 0.25, -3.3], max: [13, 16, 16] },
  },
  {
    id: "jalan-kota",
    nama: "City Street",
    ket: "Persimpangan kota yang ditumbuhi rumput: mobil berkarat dengan pohon tumbuh di dalamnya, halte, deretan toko kosong, gang.",
    waktu: "siang",
    suasana: "suasana-kota",
    batas: [-10, -6, 10, 4],
    penghalang: [
      { min: [-5.2, 0, -2.4], max: [-1.8, 1.6, -0.7], nama: "mobil berkarat" },
      { min: [4.0, 0, -6.6], max: [7.0, 2.6, -5.4], nama: "halte" },
      { min: [-14, 0, -12], max: [-7.8, 12, -8.6], nama: "deret toko kiri" },
      { min: [-5.4, 0, -12], max: [14, 12, -8.6], nama: "deret toko kanan" },
    ],
    titik: {
      persimpangan: { pos: [0, 0], ket: "tengah persimpangan (tempat Sema bertugas)" },
      zebra: { pos: [4.2, 0.6], ket: "zebra cross" },
      "mobil-pohon": { pos: [-3.5, 0.4], hadap: 0, ket: "di depan mobil berkarat yang ditumbuhi pohon" },
      halte: { pos: [5.4, -4.4], hadap: 0, ket: "di depan halte bus" },
      gang: { pos: [-6.6, -5.4], hadap: 30, ket: "mulut gang di antara toko" },
      toko: { pos: [1.8, -6.8], hadap: 0, ket: "di depan etalase toko kosong" },
      "luar-kanan": { pos: [13.5, 0.4], jenis: "luar", ket: "di luar layar, kanan" },
      "luar-kiri": { pos: [-13.5, 0.4], jenis: "luar", ket: "di luar layar, kiri" },
      "luar-jauh": { pos: [-6.6, -16], jenis: "luar", ket: "jauh di ujung gang (belakang)" },
    },
    depan: 0,
    sudut: [-70, 70],
    kameraAman: { min: [-14, 0.25, -8.2], max: [14, 18, 18] },
  },
  {
    id: "arsip",
    nama: "The Archive",
    ket: "Perpustakaan tua tempat Tawi menyimpan petunjuk: rak tinggi, meja baca, jendela atap pecah dengan berkas cahaya, papan petunjuk.",
    waktu: "siang",
    suasana: "suasana-arsip",
    batas: [-6.2, -5.0, 6.2, 2.4],
    penghalang: [
      { min: [-1.4, 0, -1.9], max: [1.4, 0.8, -0.6], nama: "meja baca" },
      { min: [-4.6, 0, -4.4], max: [-3.4, 3.2, -1.2], nama: "rak c" },
      { min: [3.4, 0, -4.4], max: [4.6, 3.2, -1.2], nama: "rak d" },
      { min: [4.6, 0, -6.0], max: [7.0, 3.2, -4.4], nama: "tangga" },
    ],
    titik: {
      tengah: { pos: [0, 0.9], ket: "tengah ruang baca" },
      "meja-baca": { pos: [0.2, 0.0], hadap: 180, ket: "di depan meja baca (membelakangi kamera depan)" },
      "papan-petunjuk": { pos: [-5.1, -2.2], hadap: -90, ket: "di depan papan petunjuk misteri (dinding kiri)" },
      "rak-a": { pos: [-2.2, -4.2], hadap: 180, ket: "di depan rak belakang kiri" },
      "rak-b": { pos: [2.2, -4.2], hadap: 180, ket: "di depan rak belakang kanan" },
      "jendela-atap": { pos: [0.6, -2.9], ket: "di bawah berkas cahaya jendela atap" },
      tangga: { pos: [5.4, -3.8], hadap: 180, ket: "kaki tangga ke balkon" },
      pintu: { pos: [5.8, 0.6], hadap: -90, ket: "pintu masuk (dinding kanan)" },
      "luar-pintu": { pos: [9.0, 0.6], jenis: "luar", ket: "di luar pintu (luar layar)" },
    },
    depan: 0,
    sudut: [-65, 65],
    kameraAman: { min: [-6.6, 0.25, -5.3], max: [6.6, 6.0, 14] },
    atap: 6.6,
    dalam: true,
  },
];

const PETA = new Map(LATAR.map((l) => [l.id, l]));
export const cariLatar = (id: string) => {
  const l = PETA.get(id);
  if (!l) throw new Error(`Latar "${id}" tidak ada. Yang ada: ${LATAR.map((x) => x.id).join(", ")}`);
  return l;
};
export const adaLatar = (id: string) => PETA.has(id);
