// Bentuk data sebuah video Robotawi: isi video/NNN-.../2-adegan.json (ditulis /adegan) dan file audio di out/.
// Satuan dunia: meter; y ke atas; kamera "depan" bawaan ada di +z memandang ke -z (lihat KATALOG, "Panggung").
import type { Ekspresi, Simbol } from "./led";

export type Format = "lebar" | "short";
export const UKURAN: Record<Format, { w: number; h: number }> = {
  lebar: { w: 1920, h: 1080 },
  short: { w: 1080, h: 1920 },
};
/** komposisi pratinjau kecil (R3F tidak bisa di bawah dpr 1, jadi pratinjau = komposisi yang memang kecil) */
export const UKURAN_DRAF: Record<Format, { w: number; h: number }> = {
  lebar: { w: 640, h: 360 },
  short: { w: 360, h: 640 },
};
export const FPS = 30;
/** draf = tanpa efek pasca, tanpa bayangan asli (cepat); final = bloom + grade + bayangan */
export type Kualitas = "draf" | "final";

export type Waktu = "fajar" | "siang" | "senja" | "malam";
export const DAFTAR_WAKTU: Waktu[] = ["fajar", "siang", "senja", "malam"];
export type Cuaca = "cerah" | "mendung" | "hujan" | "badai" | "kabut";
export const DAFTAR_CUACA: Cuaca[] = ["cerah", "mendung", "hujan", "badai", "kabut"];

/** posisi: nama titik di latar (lihat KATALOG) atau [x, z] dalam meter */
export type Titik = string | [number, number];
/** sasaran: id robot, id properti di adegan, nama titik, atau [x, z] */
export type Sasaran = string | [number, number];

export type ModulTawi = "roda" | "kaki" | "tangan" | "antena";
export const DAFTAR_MODUL: ModulTawi[] = ["roda", "kaki", "tangan", "antena"];
/** mode Tawi: "kubus" (semua modul masuk) atau gabungan, mis. "roda+tangan", "kaki+tangan+antena" */
export type ModeTawi = string;

export type PosisiRobot = {
  /** id robot dari KATALOG */
  id: string;
  /** tempat berdiri di awal adegan */
  di: Titik;
  /** arah hadap: derajat (0 = menghadap kamera depan, 90 = ke kanan layar, -90 = ke kiri) atau sasaran; kosong = otomatis */
  hadap?: number | Sasaran;
  /** khusus Tawi: modul yang sedang keluar; bawaan "kubus" */
  mode?: ModeTawi;
  /** ekspresi awal, bawaan "netral" */
  ekspresi?: Ekspresi;
  /** robot terbang (Pip, Warden, Kraa saat terbang): ketinggian (m); bawaan dari KATALOG */
  tinggi?: number;
  /** id properti adegan yang sedang dipegang */
  pegang?: string;
  /** belum terlihat di awal adegan (muncul lewat aksi "masuk") */
  tersembunyi?: boolean;
  /** daya awal 0..1; 0 = mati (layar gelap, terkulai); bawaan 1 */
  daya?: number;
};

export type PropertiAdegan = {
  /** id unik di adegan ini */
  id: string;
  /** jenis benda dari KATALOG; kosong = sama dengan id */
  jenis?: string;
  di: Titik;
  /** ketinggian alas (m), mis. di atas meja */
  y?: number;
  /** derajat */
  hadap?: number;
  /** lampu/layar: menyala di awal adegan? (bawaan: menyala bila malam) */
  nyala?: boolean;
  skala?: number;
  /** disembunyikan di awal (muncul saat dijatuhkan/ditaruh) */
  tersembunyi?: boolean;
};

export type JenisAksi =
  | "ke-titik" | "masuk" | "keluar" | "toleh" | "lompat" | "terbang" | "mendarat"
  | "ambil" | "taruh" | "beri" | "tunjuk" | "pencet" | "angguk" | "geleng" | "getar"
  | "jatuh" | "ubah-mode" | "padam" | "nyala" | "lambai";
export const DAFTAR_AKSI: JenisAksi[] = [
  "ke-titik", "masuk", "keluar", "toleh", "lompat", "terbang", "mendarat",
  "ambil", "taruh", "beri", "tunjuk", "pencet", "angguk", "geleng", "getar",
  "jatuh", "ubah-mode", "padam", "nyala", "lambai",
];

export type Aksi = {
  jenis: JenisAksi;
  /** pelaku; bawaan = tokoh baris */
  oleh?: string;
  /** tujuan/sasaran: titik, [x,z], id robot (beri/tunjuk/toleh), atau id properti (pencet) */
  ke?: Sasaran;
  /** "masuk": dari titik mana (bawaan: titik luar terdekat) */
  dari?: Titik;
  /** titik antara untuk menghindari halangan */
  lewat?: Titik[];
  /** "ubah-mode": mode Tawi yang baru */
  mode?: ModeTawi;
  /** id properti: ambil, taruh, pencet, padam/nyala (lampu, layar) */
  properti?: string;
  /** "terbang"/"lompat": ketinggian (m) */
  tinggi?: number;
  /** detik sesudah baris mulai; bawaan 0 */
  mulai?: number;
  /** lama aksi (detik); bawaan dihitung dari jarak/jenis */
  durasi?: number;
  /** m/detik, menimpa kecepatan bawaan robot */
  kecepatan?: number;
};

export type PresetKamera =
  | "estab" | "wide" | "full" | "medium" | "close" | "insert" | "twoShot" | "ots"
  | "lowHero" | "highDown" | "pov" | "follow" | "orbit" | "drone";
export const DAFTAR_PRESET: PresetKamera[] = [
  "estab", "wide", "full", "medium", "close", "insert", "twoShot", "ots",
  "lowHero", "highDown", "pov", "follow", "orbit", "drone",
];
export type KameraRinci = {
  preset: PresetKamera;
  /** subjek: id robot/properti, nama titik, atau daftar id (kelompok) */
  on?: string | string[];
  /** subjek kedua (twoShot, ots, pov) */
  ke?: string;
  /** derajat dari arah depan latar (+ = kamera bergeser ke kanan) */
  sudut?: number;
  jarak?: number;
  /** tinggi kamera di atas lantai subjek (m) */
  tinggi?: number;
  /** laju dorong pelan per frame, atau "punch" untuk dorong kuat di kata penting */
  dorong?: number | "punch";
  /** detik meluncur dari shot sebelumnya; kosong = potong keras */
  luncur?: number;
};
export type Kamera = PresetKamera | KameraRinci;

export type BarisDialog = {
  /** id tetap ("r001"), kunci suara & terjemahan; diisi `npm run rapikan`, jangan diubah sesudah ada suara */
  id?: string;
  /** robot yang bicara (atau yang beraksi bila teks kosong) */
  tokoh: string;
  /** ucapan dalam bahasa Inggris (master); "" = aksi tanpa suara */
  teks: string;
  /** suara narator (Tawi) dari luar adegan: Tawi tidak harus ada di panggung, kamera memakai `lihat` */
  narasi?: boolean;
  /** yang diperlihatkan kamera saat narasi: id robot/properti/titik */
  lihat?: string | string[];
  /** ekspresi pembicara mulai baris ini */
  ekspresi?: Ekspresi;
  /** ekspresi robot lain yang bereaksi */
  reaksi?: Record<string, Ekspresi>;
  /** gelembung simbol di atas pembicara, atau per robot { "pip": "!" } */
  simbol?: Simbol | Record<string, Simbol>;
  /** audio tag ElevenLabs, mis. "[whispers]", "[excited]"; dipakai semua bahasa; tidak tampil di subtitle */
  nada?: string;
  /** lawan bicara (ikut dibingkai, pembicara menoleh ke sana) */
  ke?: string;
  /** shot untuk baris ini; kosong = otomatis (sutradara) */
  kamera?: Kamera;
  /** guncangan kamera (benturan), 0.5..2 */
  getar?: number;
  aksi?: Aksi | Aksi[];
  /** id SFX yang diputar saat baris mulai */
  sfx?: string[];
  /** ganti musik mulai baris ini (null = musik berhenti) */
  musik?: string | null;
  /** detik; hanya baris tanpa suara (bawaan menurut aksi, min 1.2) */
  durasi?: number;
  /** false = baris berikutnya tidak menunggu aksi baris ini selesai (aksi berjalan di latar belakang) */
  tunggu?: boolean;
  /** jeda sesudah baris (detik); bawaan max(0.35, ruangDub x lama bicara) */
  jeda?: number;
  /** jeda tambahan untuk SEMUA bahasa, diisi /bahasa bila dubbing tidak muat (maks 0.8) */
  jedaTambahan?: number;
};

export type Transisi = "potong" | "pudar" | "kedip" | "gelap";

export type Adegan = {
  latar: string;
  waktu?: Waktu;
  cuaca?: Cuaca;
  /** id musik dari pustaka/musik/daftar.json; null = tanpa musik; kosong = lanjut musik sebelumnya */
  musik?: string | null;
  /** id SFX suasana (berulang); null = tanpa; kosong = bawaan latar */
  suasana?: string | null;
  /** judul bab (English) untuk chapter YouTube; diisi di adegan yang membuka bab */
  bab?: string;
  part?: number;
  /** detik shot pembuka (establishing) sebelum baris pertama; bawaan otomatis */
  buka?: number;
  /** cara masuk dari adegan sebelumnya; bawaan "potong" bila latar sama, "pudar" bila berbeda */
  transisi?: Transisi;
  /** preset kamera bawaan adegan */
  kamera?: PresetKamera;
  robot: PosisiRobot[];
  properti?: PropertiAdegan[];
  baris: BarisDialog[];
};

export type DataVideo = {
  /** judul kerja (English) */
  judul: string;
  format: Format;
  /** nomor Archive Log */
  episode?: number;
  /** id petunjuk misteri Hari Hening yang muncul (lihat EPISODE.md) */
  petunjuk?: string[];
  /** ruang untuk dubbing: jeda bawaan = max(0.35, ruangDub x lama bicara); bawaan 0.12 */
  ruangDub?: number;
  /** false = matikan SFX otomatis */
  sfxOtomatis?: boolean;
  adegan: Adegan[];
};

/** satu rancangan thumbnail (video/NNN/4-thumbnail.json) */
export type VarianThumbnail = {
  id: string;
  latar: string;
  waktu?: Waktu;
  cuaca?: Cuaca;
  robot: PosisiRobot[];
  properti?: PropertiAdegan[];
  kamera: KameraRinci;
  /** gelembung simbol per robot */
  simbol?: Record<string, Simbol>;
  /** teks besar opsional per bahasa (kosong = thumbnail tanpa teks, bawaan) */
  teks?: Record<string, string>;
  /** letak teks */
  sisiTeks?: "kiri" | "kanan";
};
export type DataThumbnail = { pilihan?: string; varian: VarianThumbnail[] };

/** audio satu baris di out/NNN/media/suara/<bahasa>.json */
export type SuaraBaris = {
  /** path relatif dari folder media, mis. "suara/en/r001.mp3" */
  file: string;
  /** detik, sesudah dipangkas + efek robot */
  durasi: number;
  /** kerasnya suara per frame 0..1 (untuk LED bicara & ducking) */
  amplop: number[];
  /** sidik TTS mentah (teks+suara+model+pengaturan+bahasa) */
  sidik: string;
  /** sidik olahan (efek + perataan + tempo) */
  olah?: string;
  /** speed ElevenLabs yang dipakai */
  kecepatan?: number;
  /** atempo ffmpeg gratis yang dipakai (≤ 1.05) */
  tempo?: number;
  /** sidik teks English sumber (khusus dubbing) */
  sidikEn?: string;
};
/** tiruan = suara uji sintetis (alat/suara --tiruan), bukan ElevenLabs */
export type DataSuara = { bahasa: string; baris: Record<string, SuaraBaris>; tiruan?: boolean };

/** media pustaka yang tersedia di out/NNN/media (ditulis alat/_media.ts) */
export type MediaTersedia = {
  efek: Record<string, number>;
  suasana: Record<string, number>;
  musik: Record<string, number>;
};

export const BAHASA_INDUK = "en";
