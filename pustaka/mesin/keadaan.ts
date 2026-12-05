// Keadaan dunia pada satu frame (murni). Dihitung oleh mesin/dunia.ts dari data adegan + jadwal + suara,
// lalu renderer 3D hanya menyalinnya ke objek three.js. Frame yang sama selalu menghasilkan keadaan yang sama.
import type { Ekspresi, Simbol } from "./led";
import type { Cuaca, Waktu } from "./tipe";

export type V3 = [number, number, number];

export type KeadaanRobot = {
  id: string;
  tampak: boolean;
  /** posisi alas di dunia (y = lantai + ketinggian terbang + lompat) */
  pos: V3;
  /** radian; 0 = menghadap +z (kamera depan) */
  yaw: number;
  /** jarak tempuh total (m): roda berputar sesuai jarak */
  jarak: number;
  /** fase langkah kaki (radian) */
  fase: number;
  /** 0..1: sedang bergerak (besar langkah, condong) */
  laju: number;
  ekspresi: Ekspresi;
  /** frame ekspresi ini mulai (untuk animasi transisi) */
  sejak: number;
  /** kelopak LED 0..1 (kedip) */
  buka: number;
  /** kerasnya suara 0..1 (LED bicara) */
  bicara: number;
  /** arah lirik mata -1..1 */
  lihat: [number, number];
  /** daya 0..1 (0 = mati) */
  daya: number;
  simbol: { jenis: Simbol; k: number } | null;
  /** khusus Tawi: seberapa keluar tiap modul 0..1 */
  modul: { roda: number; kaki: number; tangan: number; antena: number };
  /** pose lengan: angkat 0..1 menuju sasaran `raih` (titik dunia); lambai 0..1 */
  lengan: { angkat: number; raih: V3 | null; lambai: number; sisi: "kiri" | "kanan" };
  /** angguk (pitch) dan geleng (yaw) kepala/badan, radian */
  angguk: number;
  geleng: number;
  /** getar (takut, rusak) 0..1 */
  getar: number;
  /** jatuh terguling 0..1 */
  jatuh: number;
  /** condong ke depan/belakang saat mulai/berhenti (radian) */
  condong: number;
  /** id properti yang sedang dipegang */
  pegang: string | null;
  /** detik (untuk gerak santai berulang) */
  t: number;
  seed: number;
};

/** keadaan robot diam berdiri di [x, z], menghadap kamera depan */
export const keadaanDasar = (id: string, seed = 1, pos: V3 = [0, 0, 0]): KeadaanRobot => ({
  id,
  tampak: true,
  pos,
  yaw: 0,
  jarak: 0,
  fase: 0,
  laju: 0,
  ekspresi: "netral",
  sejak: -999,
  buka: 1,
  bicara: 0,
  lihat: [0, 0],
  daya: 1,
  simbol: null,
  modul: { roda: 0, kaki: 0, tangan: 0, antena: 0 },
  lengan: { angkat: 0, raih: null, lambai: 0, sisi: "kanan" },
  angguk: 0,
  geleng: 0,
  getar: 0,
  jatuh: 0,
  condong: 0,
  pegang: null,
  t: 0,
  seed,
});

export type KeadaanProperti = {
  id: string;
  jenis: string;
  tampak: boolean;
  pos: V3;
  yaw: number;
  /** lampu/layar 0..1 */
  nyala: number;
  /** dipegang robot (renderer menempelkan ke tangan) */
  dipegang: string | null;
  skala: number;
};

export type PoseKamera = { pos: V3; look: V3; fov: number; roll: number; dof: number; focus: V3;
  /** seberapa jauh (m) posisi kamera digeser masuk ke kameraAman (besar = sudut ini sebenarnya di luar set/di balik dinding) */
  dijepit?: number };

export type KeadaanDunia = {
  adegan: number;
  f: number;
  latar: string;
  waktu: Waktu;
  cuaca: Cuaca;
  robot: KeadaanRobot[];
  properti: KeadaanProperti[];
  kamera: PoseKamera;
  /** kilat badai 0..1 */
  kilat: number;
};
