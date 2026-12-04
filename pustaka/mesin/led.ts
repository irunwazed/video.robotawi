// Wajah LED semua robot (murni, tanpa three.js): ekspresi, kedip, arah lirik, dan "mulut" bicara digambar
// sebagai bentuk SDF lalu dirasterisasi ke kisi LED (kolom x baris, nilai 0..255). Renderer 3D hanya menyalin
// kisi ini ke tekstur. Karena mulut robot adalah bar LED (bukan bibir), dubbing bahasa apa pun tampak pas.
import { hh, jepit } from "./acak";

export type Ekspresi =
  | "netral" | "senang" | "gembira" | "sedih" | "marah" | "kaget" | "bingung"
  | "takut" | "cinta" | "ngantuk" | "error" | "curiga" | "lemah" | "fokus";

export const DAFTAR_EKSPRESI: Ekspresi[] = [
  "netral", "senang", "gembira", "sedih", "marah", "kaget", "bingung",
  "takut", "cinta", "ngantuk", "error", "curiga", "lemah", "fokus",
];

export const INFO_EKSPRESI: Record<Ekspresi, string> = {
  netral: "mata pil, mulut datar: bawaan, mendengarkan",
  senang: "mata ^ ^, senyum kecil: ramah, lega",
  gembira: "mata ^ ^, mulut terbuka lebar: girang, menang, tertawa",
  sedih: "mata turun di sisi luar, mulut cemberut: kecewa, rindu",
  marah: "mata miring ke dalam, mulut kaku: kesal, tegas",
  kaget: "mata cincin O O, mulut o: terkejut (SFX otomatis)",
  bingung: "satu mata besar, satu garis: tidak paham (cocok dengan simbol ?)",
  takut: "mata kecil bergetar, mulut bergelombang: cemas, gentar",
  cinta: "mata hati: terharu, sayang",
  ngantuk: "mata setengah tertutup: lelah, bosan, baterai hampir habis",
  error: "mata X berkedip, mulut zigzag: rusak, korsleting, tak masuk logika",
  curiga: "mata pipih menyipit: tidak percaya, menyelidik",
  lemah: "LED redup berdenyut: tenaga lemah (cocok dengan simbol baterai)",
  fokus: "mata menyipit kecil: memindai, berpikir keras",
};

export type Simbol = "!" | "?" | "!?" | "hati" | "centang" | "silang" | "zzz" | "nada" | "baterai" | "baut" | "bintang" | "tetes";
export const DAFTAR_SIMBOL: Simbol[] = ["!", "?", "!?", "hati", "centang", "silang", "zzz", "nada", "baterai", "baut", "bintang", "tetes"];
export const INFO_SIMBOL: Record<Simbol, string> = {
  "!": "sadar tiba-tiba, ide, peringatan",
  "?": "bertanya, bingung",
  "!?": "kaget sekaligus bingung",
  hati: "sayang, terharu",
  centang: "setuju, beres, benar",
  silang: "tidak, salah, ditolak",
  zzz: "tidur, mode hemat daya",
  nada: "bersenandung, gembira",
  baterai: "baterai lemah",
  baut: "butuh suku cadang, sedang memperbaiki",
  bintang: "kagum, terpesona",
  tetes: "gugup, keringat dingin",
};

/** bentuk layar LED tiap robot: ukuran kisi dan letak mata/mulut (koordinat 0..1 dari kiri-atas) */
export type BentukWajah = {
  kolom: number;
  baris: number;
  /** letak mata kiri (mata kanan dicerminkan); ukuran = tinggi mata dibanding tinggi layar */
  mata: { x: number; y: number; ukuran: number };
  /** null = tanpa mulut (bicara ditunjukkan dengan mata berdenyut) */
  mulut: { y: number; lebar: number } | null;
  /** layar bundar/oval (sel di luar elips mati) */
  bulat?: boolean;
};

export type OpsiWajah = {
  ekspresi: Ekspresi;
  /** kelopak: 1 = terbuka, 0 = tertutup */
  buka?: number;
  /** kerasnya suara 0..1 (dari amplop audio); > 0 = mulut bar bergerak */
  bicara?: number;
  /** arah lirik -1..1 (x kanan, y bawah) */
  lihat?: [number, number];
  /** detik sejak awal video, untuk ekspresi beranimasi (error berkedip, takut bergetar, lemah berdenyut) */
  t?: number;
  /** daya 0..1 (0 = layar mati) */
  daya?: number;
};

type P = [number, number];
const len = (x: number, y: number) => Math.hypot(x, y);
const sdKapsul = (p: P, a: P, b: P, r: number) => {
  const pax = p[0] - a[0], pay = p[1] - a[1], bax = b[0] - a[0], bay = b[1] - a[1];
  const h = jepit((pax * bax + pay * bay) / (bax * bax + bay * bay || 1e-6));
  return len(pax - bax * h, pay - bay * h) - r;
};
const sdLingkar = (p: P, c: P, r: number) => len(p[0] - c[0], p[1] - c[1]) - r;
const sdCincin = (p: P, c: P, r: number, w: number) => Math.abs(len(p[0] - c[0], p[1] - c[1]) - r) - w;
const sdElips = (p: P, c: P, rx: number, ry: number) => {
  const k = len((p[0] - c[0]) / rx, (p[1] - c[1]) / ry);
  return (k - 1) * Math.min(rx, ry);
};
/** hati (rumus iq), ujung lancip di bawah; s = tinggi kira-kira */
const sdHati = (p: P, c: P, s: number) => {
  let x = Math.abs((p[0] - c[0]) / s);
  const y = (c[1] - p[1]) / s + 0.55;
  const d2 = (a: number, b: number) => a * a + b * b;
  if (y + x > 1) return (Math.sqrt(d2(x - 0.25, y - 0.75)) - Math.SQRT2 / 4) * s;
  const m = 0.5 * Math.max(x + y, 0);
  x = Math.abs(x);
  return Math.sqrt(Math.min(d2(x, y - 1), d2(x - m, y - m))) * Math.sign(x - y) * s;
};
const sdBintang = (p: P, c: P, r: number) => {
  // bintang 5 sudut (iq), r = jari-jari luar
  const k1x = 0.809016994, k1y = -0.587785252, k2x = -k1x, k2y = k1y;
  let x = Math.abs(p[0] - c[0]), y = -(p[1] - c[1]);
  let d = 2 * Math.max(k1x * x + k1y * y, 0);
  x -= d * k1x; y -= d * k1y;
  d = 2 * Math.max(k2x * x + k2y * y, 0);
  x -= d * k2x; y -= d * k2y;
  x = Math.abs(x); y -= r;
  const rf = 0.45, bax = -r * 0.726543 * rf, bay = r * (1 - 0.5 * rf);
  const h = jepit((x * bax + y * bay) / (bax * bax + bay * bay), 0, r);
  return -len(x - bax * h, y - bay * h) * Math.sign(y * bax - x * bay);
};
/** busur dari kapsul berurutan; lengkung > 0 = tengah lebih rendah (senyum), < 0 = cemberut */
const sdBusur = (p: P, c: P, lebar: number, lengkung: number, r: number, n = 6) => {
  let d = Infinity;
  const titik = (i: number): P => {
    const dx = (i / n - 0.5) * lebar;
    const u = (2 * dx) / lebar;
    return [c[0] + dx, c[1] + lengkung * (1 - u * u) - lengkung / 2];
  };
  for (let i = 0; i < n; i++) d = Math.min(d, sdKapsul(p, titik(i), titik(i + 1), r));
  return d;
};
const sdZigzag = (p: P, c: P, lebar: number, tinggi: number, r: number, n = 4) => {
  let d = Infinity;
  const titik = (i: number): P => [c[0] - lebar / 2 + (lebar * i) / n, c[1] + (i % 2 ? -tinggi / 2 : tinggi / 2)];
  for (let i = 0; i < n; i++) d = Math.min(d, sdKapsul(p, titik(i), titik(i + 1), r));
  return d;
};
const sdGelombang = (p: P, c: P, lebar: number, tinggi: number, r: number, fase: number, n = 8) => {
  let d = Infinity;
  const titik = (i: number): P => [c[0] - lebar / 2 + (lebar * i) / n, c[1] + Math.sin((i / n) * Math.PI * 3 + fase) * tinggi / 2];
  for (let i = 0; i < n; i++) d = Math.min(d, sdKapsul(p, titik(i), titik(i + 1), r));
  return d;
};

type JenisMata = "pil" | "lengkung" | "sedih" | "marah" | "cincin" | "x" | "hati" | "garis" | "ngantuk" | "curiga" | "fokus" | "kecil";
type JenisMulut = "datar" | "senyum" | "lebar" | "cemberut" | "o" | "zigzag" | "gelombang" | "kecil" | "tidak";

const RESEP: Record<Ekspresi, { mata: [JenisMata, JenisMata]; mulut: JenisMulut; terang?: number }> = {
  netral: { mata: ["pil", "pil"], mulut: "kecil" },
  senang: { mata: ["lengkung", "lengkung"], mulut: "senyum" },
  gembira: { mata: ["lengkung", "lengkung"], mulut: "lebar" },
  sedih: { mata: ["sedih", "sedih"], mulut: "cemberut" },
  marah: { mata: ["marah", "marah"], mulut: "datar" },
  kaget: { mata: ["cincin", "cincin"], mulut: "o" },
  bingung: { mata: ["cincin", "garis"], mulut: "kecil" },
  takut: { mata: ["kecil", "kecil"], mulut: "gelombang" },
  cinta: { mata: ["hati", "hati"], mulut: "senyum" },
  ngantuk: { mata: ["ngantuk", "ngantuk"], mulut: "kecil" },
  error: { mata: ["x", "x"], mulut: "zigzag" },
  curiga: { mata: ["curiga", "curiga"], mulut: "datar" },
  lemah: { mata: ["ngantuk", "ngantuk"], mulut: "datar", terang: 0.45 },
  fokus: { mata: ["fokus", "fokus"], mulut: "tidak" },
};

/** SDF satu mata; sisi = -1 untuk mata kiri, +1 untuk mata kanan (bentuk miring dicerminkan) */
const sdMata = (jenis: JenisMata, p: P, c: P, s: number, sisi: number) => {
  const [cx, cy] = c;
  switch (jenis) {
    case "pil":
      return sdKapsul(p, [cx, cy - 0.22 * s], [cx, cy + 0.22 * s], 0.2 * s);
    case "kecil":
      return sdKapsul(p, [cx, cy - 0.12 * s], [cx, cy + 0.12 * s], 0.15 * s);
    case "lengkung": {
      const r = 0.1 * s;
      return Math.min(
        sdKapsul(p, [cx - 0.3 * s, cy + 0.12 * s], [cx, cy - 0.16 * s], r),
        sdKapsul(p, [cx, cy - 0.16 * s], [cx + 0.3 * s, cy + 0.12 * s], r),
      );
    }
    case "sedih":
    case "marah": {
      const pil = sdKapsul(p, [cx, cy - 0.22 * s], [cx, cy + 0.28 * s], 0.22 * s);
      // garis potong miring: "sedih" = sisi luar lebih rendah, "marah" = sisi dalam lebih rendah
      const arah = jenis === "sedih" ? sisi : -sisi;
      const garisY = cy - 0.12 * s + arah * 0.55 * (p[0] - cx);
      return Math.max(pil, garisY - p[1]);
    }
    case "cincin":
      return Math.min(sdCincin(p, c, 0.3 * s, 0.075 * s), sdLingkar(p, c, 0.07 * s));
    case "x": {
      const h = 0.24 * s, r = 0.085 * s;
      return Math.min(sdKapsul(p, [cx - h, cy - h], [cx + h, cy + h], r), sdKapsul(p, [cx - h, cy + h], [cx + h, cy - h], r));
    }
    case "hati":
      return sdHati(p, [cx, cy + 0.05 * s], 0.62 * s);
    case "garis":
      return sdKapsul(p, [cx - 0.26 * s, cy + 0.08 * s], [cx + 0.26 * s, cy - 0.02 * s], 0.085 * s);
    case "ngantuk": {
      const pil = sdKapsul(p, [cx, cy - 0.2 * s], [cx, cy + 0.26 * s], 0.24 * s);
      return Math.max(pil, cy + 0.06 * s - p[1]);
    }
    case "curiga": {
      const pil = sdKapsul(p, [cx - 0.1 * s, cy], [cx + 0.1 * s, cy], 0.22 * s);
      return Math.max(pil, Math.abs(p[1] - cy) - 0.1 * s);
    }
    case "fokus": {
      const pil = sdKapsul(p, [cx, cy - 0.15 * s], [cx, cy + 0.15 * s], 0.18 * s);
      return Math.max(pil, Math.abs(p[1] - cy) - 0.13 * s);
    }
  }
};

const sdMulut = (jenis: JenisMulut, p: P, c: P, w: number, u: number, t: number) => {
  const r = Math.max(0.45, 0.042 * u);
  switch (jenis) {
    case "datar":
      return sdKapsul(p, [c[0] - 0.22 * w, c[1]], [c[0] + 0.22 * w, c[1]], r);
    case "kecil":
      return sdKapsul(p, [c[0] - 0.08 * w, c[1]], [c[0] + 0.08 * w, c[1]], r);
    case "senyum":
      return sdBusur(p, c, 0.6 * w, 0.13 * u, r);
    case "cemberut":
      return sdBusur(p, [c[0], c[1] + 0.03 * u], 0.5 * w, -0.11 * u, r);
    case "lebar": {
      // tawa lebar: setengah lonjong besar (jelas beda dari "senyum" yang hanya garis lengkung)
      const atas = c[1] - 0.1 * u;
      return Math.max(sdElips(p, [c[0], atas], 0.46 * w, 0.24 * u), atas - p[1]);
    }
    case "o":
      return sdCincin(p, c, 0.08 * u + 0.35, 0.45);
    case "zigzag":
      return sdZigzag(p, c, 0.6 * w, 0.12 * u, r);
    case "gelombang":
      return sdGelombang(p, c, 0.6 * w, 0.1 * u, r, t * 9);
    case "tidak":
      return Infinity;
  }
};

/** ubah jarak SDF (satuan sel) jadi terang LED 0..1, dengan tepi halus satu sel */
const terang = (d: number) => jepit(0.62 - d);

/** gambar satu wajah LED ke kisi (baris atas dulu); nilai 0..255 */
export const gambarWajah = (b: BentukWajah, o: OpsiWajah, keluar?: Uint8Array) => {
  const { kolom: W, baris: H } = b;
  const hasil = keluar ?? new Uint8Array(W * H);
  const resep = RESEP[o.ekspresi] ?? RESEP.netral;
  const t = o.t ?? 0;
  const daya = jepit(o.daya ?? 1);
  const buka = jepit(o.buka ?? 1, 0.08, 1);
  const bicara = jepit(o.bicara ?? 0);
  const [lx, ly] = o.lihat ?? [0, 0];
  const u = H; // satuan bentuk = tinggi layar dalam sel
  const s = b.mata.ukuran * u;
  // getar kecil untuk "takut", kedip putus-putus untuk "error", denyut untuk "lemah"
  const getar = o.ekspresi === "takut" ? Math.sin(t * 47) * 0.35 : 0;
  const kedipError = o.ekspresi === "error" ? (hh(Math.floor(t * 12), 5) > 0.72 ? 0.25 : 1) : 1;
  const denyut = o.ekspresi === "lemah" ? 0.75 + 0.25 * Math.sin(t * 3) : 1;
  // tanpa mulut: bicara ditunjukkan dengan mata yang berdenyut
  const denyutBicara = b.mulut ? 1 : 1 + 0.6 * bicara;
  const kecerahan = daya * (resep.terang ?? 1) * kedipError * denyut * Math.min(1.6, denyutBicara);
  const mataC: P[] = [
    [b.mata.x * W + lx * 0.07 * W + getar, b.mata.y * H + ly * 0.08 * H],
    [(1 - b.mata.x) * W + lx * 0.07 * W + getar, b.mata.y * H + ly * 0.08 * H],
  ];
  const mulutC: P | null = b.mulut ? [W / 2 + lx * 0.03 * W, b.mulut.y * H] : null;
  const lebarMulut = b.mulut ? b.mulut.lebar * W : 0;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const px = i + 0.5, py = j + 0.5;
      if (b.bulat) {
        const ex = (px - W / 2) / (W / 2), ey = (py - H / 2) / (H / 2);
        if (ex * ex + ey * ey > 1.02) { hasil[j * W + i] = 0; continue; }
      }
      let d = Infinity;
      for (let k = 0; k < 2; k++) {
        const c = mataC[k];
        // kedip: pipihkan mata secara vertikal di sekitar pusatnya
        const q: P = [px, c[1] + (py - c[1]) / buka];
        d = Math.min(d, sdMata(resep.mata[k], q, c, s, k === 0 ? -1 : 1) * (buka < 0.99 ? Math.max(buka, 0.35) : 1));
      }
      if (mulutC) {
        if (bicara > 0.02) {
          // mulut bicara: bukaan lonjong yang membesar mengikuti keras suara (bahasa apa pun, tanpa lip-sync).
          // Bentuknya ikut ekspresi: senang = "D" (atas rata), sedih = terbalik (bawah rata), lainnya = lonjong.
          // Tepi atas tetap (tidak naik menempel ke mata), membuka ke bawah sampai batas layar.
          const [mx, my] = mulutC;
          const atas = my - 0.7;
          const bawah = Math.max(atas + 1, Math.min(H - 0.6, my + 0.3 + u * 0.16 * bicara));
          const rx = 0.6 + lebarMulut * (0.08 + 0.14 * bicara);
          const ry = (bawah - atas) / 2;
          const senang = resep.mulut === "senyum" || resep.mulut === "lebar";
          const sedih = resep.mulut === "cemberut";
          let dm: number;
          if (senang) dm = Math.max(sdElips([px, py], [mx, atas], rx * 1.1, ry * 2), atas - py);
          else if (sedih) dm = Math.max(sdElips([px, py], [mx, bawah], rx * 1.05, ry * 2), py - bawah);
          else dm = sdElips([px, py], [mx, atas + ry], rx, ry);
          d = Math.min(d, dm);
        } else {
          d = Math.min(d, sdMulut(resep.mulut, [px, py], mulutC, lebarMulut, u, t));
        }
      }
      hasil[j * W + i] = Math.round(255 * jepit(terang(d) * kecerahan));
    }
  }
  return hasil;
};

/** gambar satu simbol ke kisi persegi n x n (gelembung LED yang melayang di atas robot) */
export const gambarSimbol = (simbol: Simbol, n = 12, keluar?: Uint8Array) => {
  const hasil = keluar ?? new Uint8Array(n * n);
  const c: P = [n / 2, n / 2];
  const u = n;
  const r = 0.07 * u;
  const sd = (p: P): number => {
    switch (simbol) {
      case "!":
        return Math.min(sdKapsul(p, [c[0], 0.18 * u], [c[0], 0.6 * u], r * 1.1), sdLingkar(p, [c[0], 0.8 * u], r * 1.2));
      case "?":
        return Math.min(
          sdBusur(p, [c[0], 0.3 * u], 0.42 * u, -0.22 * u, r, 6),
          sdKapsul(p, [c[0] + 0.2 * u, 0.32 * u], [c[0], 0.5 * u], r),
          sdKapsul(p, [c[0], 0.5 * u], [c[0], 0.6 * u], r),
          sdLingkar(p, [c[0], 0.8 * u], r * 1.15),
        );
      case "!?":
        return Math.min(
          sdKapsul(p, [0.3 * u, 0.2 * u], [0.3 * u, 0.58 * u], r), sdLingkar(p, [0.3 * u, 0.8 * u], r * 1.1),
          sdBusur(p, [0.66 * u, 0.3 * u], 0.3 * u, -0.17 * u, r, 5), sdKapsul(p, [0.8 * u, 0.32 * u], [0.66 * u, 0.5 * u], r),
          sdKapsul(p, [0.66 * u, 0.5 * u], [0.66 * u, 0.6 * u], r), sdLingkar(p, [0.66 * u, 0.8 * u], r * 1.1),
        );
      case "hati":
        return sdHati(p, [c[0], 0.5 * u], 0.66 * u);
      case "centang":
        return Math.min(sdKapsul(p, [0.2 * u, 0.52 * u], [0.42 * u, 0.74 * u], r), sdKapsul(p, [0.42 * u, 0.74 * u], [0.82 * u, 0.26 * u], r));
      case "silang":
        return Math.min(sdKapsul(p, [0.24 * u, 0.24 * u], [0.76 * u, 0.76 * u], r), sdKapsul(p, [0.24 * u, 0.76 * u], [0.76 * u, 0.24 * u], r));
      case "zzz":
        return Math.min(
          sdKapsul(p, [0.25 * u, 0.25 * u], [0.75 * u, 0.25 * u], r), sdKapsul(p, [0.75 * u, 0.25 * u], [0.25 * u, 0.75 * u], r),
          sdKapsul(p, [0.25 * u, 0.75 * u], [0.75 * u, 0.75 * u], r),
        );
      case "nada":
        return Math.min(
          sdElips(p, [0.38 * u, 0.74 * u], 0.15 * u, 0.11 * u), sdKapsul(p, [0.51 * u, 0.72 * u], [0.51 * u, 0.18 * u], r * 0.9),
          sdKapsul(p, [0.51 * u, 0.18 * u], [0.75 * u, 0.32 * u], r * 0.9),
        );
      case "baterai": {
        const luar = Math.max(Math.abs(p[0] - c[0]) - 0.36 * u, Math.abs(p[1] - c[1]) - 0.2 * u);
        const kepala = Math.max(Math.abs(p[0] - 0.9 * u) - 0.04 * u, Math.abs(p[1] - c[1]) - 0.08 * u);
        const isi = Math.max(Math.abs(p[0] - 0.24 * u) - 0.06 * u, Math.abs(p[1] - c[1]) - 0.1 * u);
        return Math.min(Math.abs(luar) - r * 0.7, kepala, isi);
      }
      case "baut": {
        // segi enam (kepala baut) + lubang
        const qx = Math.abs(p[0] - c[0]), qy = Math.abs(p[1] - c[1]);
        const hex = Math.max(qx * 0.866 + qy * 0.5, qy) - 0.32 * u;
        return Math.max(hex, -(len(p[0] - c[0], p[1] - c[1]) - 0.11 * u));
      }
      case "bintang":
        return sdBintang(p, [c[0], 0.53 * u], 0.42 * u);
      case "tetes": {
        const bulat = sdLingkar(p, [c[0], 0.62 * u], 0.22 * u);
        const ujung = sdKapsul(p, [c[0], 0.16 * u], [c[0], 0.5 * u], 0.02 * u + Math.max(0, (p[1] - 0.16 * u)) * 0.45);
        return Math.min(bulat, ujung);
      }
    }
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) hasil[j * n + i] = Math.round(255 * terang(sd([i + 0.5, j + 0.5])));
  return hasil;
};

/** gambar ASCII sebuah kisi (untuk KATALOG.md) */
export const asciiKisi = (kisi: Uint8Array, kolom: number) => {
  const baris: string[] = [];
  for (let j = 0; j * kolom < kisi.length; j++) {
    let s = "";
    for (let i = 0; i < kolom; i++) {
      const v = kisi[j * kolom + i];
      s += v > 170 ? "#" : v > 70 ? "+" : "·";
    }
    baris.push(s);
  }
  return baris.join("\n");
};
