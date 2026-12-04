// KATALOG properti (data murni, tanpa three.js): benda yang bisa ditaruh di adegan, dipegang (ambil/beri/taruh),
// dipencet, atau dinyalakan/dipadamkan. `2-adegan.json` memakai id di sini sebagai `jenis` (atau sebagai id
// properti bila jenis kosong). Bentuk 3D-nya ada di properti/3d/benda.ts. Satuan meter; asal benda = alasnya.
// Tambah benda baru lewat /properti-baru. Tanpa tulisan: label/merek diganti simbol atau warna.

export type InfoProperti = {
  id: string;
  /** nama English (untuk naskah) */
  nama: string;
  /** keterangan singkat (bahasa kerja) */
  ket: string;
  /** ukuran kotak pembungkus [lebar, tinggi, dalam] (m): untuk kamera insert dan cek muat di tangan */
  ukuran: [number, number, number];
  /** titik genggam relatif terhadap alas (m): ditempelkan ke ujung tangan robot */
  genggam: [number, number, number];
  /** punya keadaan nyala (lampu/layar/indikator) */
  nyala?: boolean;
  /** cahaya praktis saat menyala */
  lampu?: { warna: string; kuat: number; jarak: number; redup?: number };
  /** benda kecil berkilau yang disukai Kraa */
  berkilau?: boolean;
};

export const KATALOG: InfoProperti[] = [
  { id: "baut", nama: "bolt", ket: "baut heksagon besar berkilau (rebutan Grit dan Kraa)", ukuran: [0.12, 0.06, 0.06], genggam: [0, 0.03, 0], berkilau: true },
  { id: "sel-baterai", nama: "battery cell", ket: "sel baterai silinder bertutup hijau dengan indikator daya (menyala = terisi)", ukuran: [0.09, 0.2, 0.09], genggam: [0, 0.1, 0], nyala: true, lampu: { warna: "#7dff9a", kuat: 0.06, jarak: 1.2, redup: 1 } },
  { id: "senter", nama: "flashlight", ket: "senter tua kuning; menyala = berkas cahaya ke depan", ukuran: [0.06, 0.06, 0.24], genggam: [0, 0.03, -0.04], nyala: true, lampu: { warna: "#fff1c8", kuat: 0.35, jarak: 4, redup: 1 } },
  { id: "lentera", nama: "solar lantern", ket: "lentera tenaga surya bertangkai (lampu malam para robot)", ukuran: [0.16, 0.3, 0.16], genggam: [0, 0.3, 0], nyala: true, lampu: { warna: "#ffd39a", kuat: 0.45, jarak: 4.5, redup: 1 } },
  { id: "buku", nama: "book", ket: "buku bersampul kain merah tua (koleksi Arsip)", ukuran: [0.16, 0.04, 0.22], genggam: [0, 0.02, 0] },
  { id: "foto", nama: "photograph", ket: "foto pudar berbingkai putih: siluet keluarga manusia (petunjuk Hari Hening)", ukuran: [0.14, 0.11, 0.05], genggam: [0, 0.05, 0] },
  { id: "kunci-inggris", nama: "wrench", ket: "kunci inggris baja (alat Grit)", ukuran: [0.08, 0.02, 0.3], genggam: [0, 0.01, -0.08] },
  { id: "penyiram", nama: "watering can", ket: "gembor siram hijau tosca (milik Sprout)", ukuran: [0.3, 0.24, 0.16], genggam: [0, 0.27, 0] },
  { id: "radio", nama: "radio", ket: "radio transistor tua; menyala = skala jarum berpendar + lampu sinyal", ukuran: [0.28, 0.18, 0.1], genggam: [0, 0.22, 0], nyala: true, lampu: { warna: "#ffb45a", kuat: 0.08, jarak: 1.5, redup: 1 } },
  { id: "paket", nama: "parcel", ket: "kotak paket kardus bertali (yang masih diantar Pip)", ukuran: [0.22, 0.16, 0.18], genggam: [0, 0.17, 0] },
  { id: "cangkir", nama: "teacup", ket: "cangkir teh porselen + tatakan (Bow menyajikan untuk tamu yang tak datang)", ukuran: [0.12, 0.07, 0.12], genggam: [0, 0.01, 0] },
  { id: "bola-lampu", nama: "light bulb", ket: "bola lampu kaca; menyala = filamen berpendar (motif lampu padam)", ukuran: [0.07, 0.12, 0.07], genggam: [0, 0.02, 0], nyala: true, lampu: { warna: "#ffd890", kuat: 0.22, jarak: 2.5, redup: 1 } },
  { id: "pot-bunga", nama: "flower pot", ket: "pot tanah liat dengan bunga kuning", ukuran: [0.16, 0.3, 0.16], genggam: [0, 0.12, 0] },
  { id: "peta", nama: "map", ket: "peta kota tergulung (dibuka = lembar bergambar jalan dan tanda X)", ukuran: [0.32, 0.05, 0.05], genggam: [0, 0.025, 0] },
];

const PETA = new Map(KATALOG.map((p) => [p.id, p]));
export const adaProperti = (id: string) => PETA.has(id);
export const cariProperti = (id: string) => PETA.get(id);
