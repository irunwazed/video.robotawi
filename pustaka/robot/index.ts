// Registri pemeran Robotawi (data murni, tanpa three.js): dipakai jadwal, kamera, cek, katalog, dan renderer.
// Bentuk 3D tiap robot ada di robot/3d/<id>.ts. Tambah robot baru lewat /robot-baru.
import type { BentukWajah } from "../mesin/led";

export type CaraGerak = "roda" | "kaki" | "terbang" | "meluncur" | "loncat";

export type InfoRobot = {
  id: string;
  nama: string;
  /** warna khas (katalog, label SRT, lembar pemeran) */
  warna: string;
  /** tinggi total berdiri (m) */
  tinggi: number;
  /** tinggi "mata" dari alas (m) untuk pembingkaian kamera */
  tinggiMata: number;
  /** jari-jari jejak di lantai (m): jarak minimal antar-robot */
  radius: number;
  /** cara bergerak bawaan */
  gerak: CaraGerak;
  /** kecepatan jalan bawaan (m/detik) */
  kecepatan: number;
  /** robot terbang: ketinggian melayang bawaan (m) */
  melayang?: number;
  /** layar LED wajah; null = tanpa layar */
  wajah: BentukWajah | null;
  warnaLED: string;
  /** ukuran layar wajah [lebar, tinggi] dalam meter (bingkai close-up & bentuk 3D) */
  ukuranWajah: [number, number];
  /** bisa memegang benda (ambil/beri/taruh) */
  tangan: boolean;
  /** laju bicara dibanding rata-rata (untuk perkiraan durasi sebelum ada suara) */
  laju: number;
  /** dari mana kerasnya suara terlihat */
  tandaBicara: "mulut" | "mata" | "paruh";
  /** ringkasan sifat (Indonesia) */
  sifat: string;
  /** gaya bicara (dipakai /naskah dan /bahasa) */
  gaya: string;
  /** contoh kalimat English */
  contoh: string[];
};

export const ROBOT: InfoRobot[] = [
  {
    id: "tawi",
    nama: "Tawi (T-4W1)",
    warna: "#2bb3a8",
    tinggi: 0.6,
    tinggiMata: 0.36,
    radius: 0.42,
    gerak: "roda",
    kecepatan: 1.2,
    wajah: { kolom: 24, baris: 14, mata: { x: 0.3, y: 0.42, ukuran: 0.55 }, mulut: { y: 0.8, lebar: 0.42 } },
    warnaLED: "#56f2df",
    ukuranWajah: [0.47, 0.274],
    tangan: true,
    laju: 1,
    tandaBicara: "mulut",
    sifat: "Narator dan pengarsip. Kubus krem 60 cm, penasaran, hangat, humor kering. Mengumpulkan petunjuk tentang manusia di Arsip.",
    gaya: "Calm, curious, precise. Short observations, then a small dry joke. Calls viewers 'humans'. Opens every log with 'Archive Log #N.'",
    contoh: [
      "Archive Log #1. If any human is still out there... hello.",
      "Observation: the lights went out. Hypothesis: someone forgot to pay the bill.",
      "I have filed this under 'Things Humans Left Behind'. It is a very big file.",
    ],
  },
  {
    id: "sema",
    nama: "Sema",
    warna: "#e8c032",
    tinggi: 2.25,
    tinggiMata: 1.72,
    radius: 0.38,
    gerak: "meluncur",
    kecepatan: 0.9,
    wajah: { kolom: 13, baris: 13, mata: { x: 0.29, y: 0.4, ukuran: 0.5 }, mulut: { y: 0.8, lebar: 0.5 } },
    warnaLED: "#ffb13a",
    ukuranWajah: [0.34, 0.34],
    tangan: false,
    laju: 0.97,
    tandaBicara: "mulut",
    sifat: "Robot lampu lalu lintas. Taat aturan, tepat waktu, mengatur rusa dan daun. Lampu di kepalanya ikut suasana hati (merah = marah, kuning = ragu, hijau = senang).",
    gaya: "Formal and rule-bound. Quotes numbered rules ('Rule 14:'). Never uses contractions. Says 'Proceed.' and 'Halt.'",
    contoh: [
      "Rule 14: all pedestrians must wait for the green light.",
      "The deer did not wait. I have issued a polite warning.",
      "Proceed. Carefully. And in an orderly line.",
    ],
  },
  {
    id: "pip",
    nama: "Pip",
    warna: "#ffd23f",
    tinggi: 0.4,
    tinggiMata: 0.0,
    radius: 0.45,
    gerak: "terbang",
    kecepatan: 2.2,
    melayang: 1.45,
    wajah: { kolom: 15, baris: 15, mata: { x: 0.32, y: 0.45, ukuran: 0.5 }, mulut: { y: 0.77, lebar: 0.42 }, bulat: true },
    warnaLED: "#c4f7ff",
    ukuranWajah: [0.2, 0.2],
    tangan: true,
    laju: 1.1,
    tandaBicara: "mulut",
    sifat: "Drone antar paket kecil berwarna kuning. Hiperaktif, nekat, suka gosip, pengintai kelompok. Punya kait pengantar di bawah badan.",
    gaya: "Fast, excited, tiny sentences. Exclamations. Repeats words. Gossips. 'Big news! Huge!'",
    contoh: ["Big news! Huge! The bridge fell down!", "Not me. Wasn't me. Probably wasn't me.", "Delivery for... nobody. Again."],
  },
  {
    id: "sprout",
    nama: "Sprout",
    warna: "#8fbf7a",
    tinggi: 1.45,
    tinggiMata: 0.86,
    radius: 0.62,
    gerak: "kaki",
    kecepatan: 0.55,
    wajah: { kolom: 22, baris: 9, mata: { x: 0.28, y: 0.4, ukuran: 0.72 }, mulut: { y: 0.84, lebar: 0.34 } },
    warnaLED: "#9dff6e",
    ukuranWajah: [0.5, 0.2],
    tangan: true,
    laju: 0.9,
    tandaBicara: "mulut",
    sifat: "Robot kebun berkaki empat dengan kubah rumah kaca di punggung. Lembut, sabar, sedikit pelupa. Merawat kebun atap dan hewan.",
    gaya: "Slow and gentle. Plant metaphors. Long pauses... Forgets the end of sentences.",
    contoh: ["Every crack in the road... is just a door for a seed.", "Patience. Tomatoes do not hurry.", "I was going to say something wise. It has... wilted."],
  },
  {
    id: "grit",
    nama: "Grit",
    warna: "#c8642c",
    tinggi: 0.95,
    tinggiMata: 0.74,
    radius: 0.62,
    gerak: "kaki",
    kecepatan: 0.9,
    wajah: { kolom: 20, baris: 9, mata: { x: 0.3, y: 0.42, ukuran: 0.7 }, mulut: { y: 0.84, lebar: 0.32 } },
    warnaLED: "#ff8a2a",
    ukuranWajah: [0.44, 0.2],
    tangan: true,
    laju: 1.02,
    tandaBicara: "mulut",
    sifat: "Montir berkaki enam dengan visor las dan banyak lengan alat. Galak dan sinis, diam-diam peduli. Menjaga panel surya Depot tetap hidup.",
    gaya: "Blunt, short, grumpy. No small talk. 'Fixed it.' Hides kindness behind complaints.",
    contoh: ["Broken. Again. Who touched it?", "Fine. I fixed it. Do not thank me.", "Rust never sleeps. Neither do I."],
  },
  {
    id: "bow",
    nama: "Bow",
    warna: "#24345c",
    tinggi: 1.62,
    tinggiMata: 1.44,
    radius: 0.34,
    gerak: "roda",
    kecepatan: 1.1,
    wajah: { kolom: 15, baris: 12, mata: { x: 0.32, y: 0.42, ukuran: 0.45 }, mulut: { y: 0.78, lebar: 0.36 }, bulat: true },
    warnaLED: "#fff0c4",
    ukuranWajah: [0.24, 0.19],
    tangan: true,
    laju: 0.96,
    tandaBicara: "mulut",
    sifat: "Pelayan hotel beroda satu dengan dasi kupu-kupu logam. Tiap malam masih menyiapkan meja untuk 'tamu manusia'. Nostalgik, lucu sekaligus haru.",
    gaya: "Overly polite, old-fashioned. 'Madam', 'Sir', 'If I may'. Apologises constantly. Long courteous sentences.",
    contoh: ["Good evening. Your table is ready, as it has been for some time.", "If I may, sir, the soup has been waiting since... a while.", "My deepest apologies. I polished the wrong moon."],
  },
  {
    id: "warden",
    nama: "Warden",
    warna: "#d9dee3",
    tinggi: 0.7,
    tinggiMata: 0.0,
    radius: 0.5,
    gerak: "terbang",
    kecepatan: 1.6,
    melayang: 1.95,
    wajah: { kolom: 20, baris: 6, mata: { x: 0.3, y: 0.5, ukuran: 0.75 }, mulut: null },
    warnaLED: "#ff3434",
    ukuranWajah: [0.4, 0.12],
    tangan: false,
    laju: 1.0,
    tandaBicara: "mata",
    sifat: "Drone keamanan dengan lampu sirine dan megafon. Masih menegakkan aturan manusia: menilang mobil berkarat. Antagonis jenaka.",
    gaya: "Bureaucratic, loud, by-the-book. Violation codes ('VIOLATION 7-B'). Speaks to everyone as 'Citizen'.",
    contoh: ["Citizen. You are parked in a no-parking zone. For eleven years.", "VIOLATION 7-B: unauthorised happiness.", "This area is closed. It has always been closed."],
  },
  {
    id: "kraa",
    nama: "Kraa",
    warna: "#2a2a36",
    tinggi: 0.32,
    tinggiMata: 0.26,
    radius: 0.25,
    gerak: "loncat",
    kecepatan: 0.8,
    wajah: null,
    warnaLED: "#000000",
    ukuranWajah: [0.12, 0.1],
    tangan: true,
    laju: 1.0,
    tandaBicara: "paruh",
    sifat: "Burung gagak cerdik, rival Pip. Mencuri baut berkilau. Hanya bersuara gagak (dan kadang meniru 1–3 kata).",
    gaya: "Crow sounds only: 'Kraa!' Sometimes mimics one to three words it heard, badly.",
    contoh: ["Kraa!", "Kraa. Shiny. Kraa!", "Mine! Kraa!"],
  },
];

const PETA = new Map(ROBOT.map((r) => [r.id, r]));
export const cariRobot = (id: string) => {
  const r = PETA.get(id);
  if (!r) throw new Error(`Robot "${id}" tidak ada. Yang ada: ${ROBOT.map((x) => x.id).join(", ")}`);
  return r;
};
export const adaRobot = (id: string) => PETA.has(id);

/** modul Tawi yang keluar menurut mode ("kubus", "roda+tangan", ...) */
export const modulDariMode = (mode?: string) => {
  const s = new Set((mode ?? "kubus").split("+").map((x) => x.trim()).filter((x) => x && x !== "kubus"));
  return { roda: s.has("roda"), kaki: s.has("kaki"), tangan: s.has("tangan"), antena: s.has("antena") };
};
/** mode valid? (roda dan kaki tidak boleh bersamaan) */
export const modeSah = (mode: string) => {
  const bagian = mode.split("+").map((x) => x.trim());
  const dikenal = ["kubus", "roda", "kaki", "tangan", "antena"];
  if (bagian.some((b) => !dikenal.includes(b))) return false;
  if (bagian.includes("kubus") && bagian.length > 1) return false;
  return !(bagian.includes("roda") && bagian.includes("kaki"));
};

/** tinggi alas badan Tawi di atas lantai menurut modul (m) */
export const ANGKAT_TAWI = { roda: 0.12, kaki: 0.34 };
/** ketinggian mata sebenarnya pada frame tertentu: dipakai kamera */
export const tinggiMataPada = (id: string, ext: { roda: number; kaki: number }, melayang: number) => {
  const r = cariRobot(id);
  if (id === "tawi") return r.tinggiMata + ext.roda * ANGKAT_TAWI.roda + ext.kaki * ANGKAT_TAWI.kaki;
  if (r.gerak === "terbang") return melayang;
  return r.tinggiMata;
};
