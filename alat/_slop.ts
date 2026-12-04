// Pemeriksa "AI slop" untuk dialog English (RESEP-CERITA). Hanya saran, bukan larangan keras.
// Diadaptasi dari no-ai-slop (Peter Yang) dan stop-slop (hardikpandya), versi simple-low-poly → English.
import type { DataVideo } from "../pustaka/mesin/tipe";

/** frasa khas tulisan AI yang janggal di dialog animasi */
export const FRASA_SLOP: { pola: RegExp; ganti: string }[] = [
  { pola: /\b(delve|delving)\b/i, ganti: "dig / look" },
  { pola: /\btapestry\b/i, ganti: "buang" },
  { pola: /\btestament to\b/i, ganti: "buang; tunjukkan saja" },
  { pola: /\b(navigate|navigating) the\b/i, ganti: "get through / deal with" },
  { pola: /\bin (a|this) world where\b/i, ganti: "buang; langsung ke kejadian" },
  { pola: /\bit'?s (important|worth) (to note|noting|remembering)\b/i, ganti: "buang" },
  { pola: /\b(ultimately|at the end of the day)\b/i, ganti: "buang" },
  { pola: /\b(furthermore|moreover|additionally)\b/i, ganti: "and / also, atau buang" },
  { pola: /\bembark(ed|ing)? on\b/i, ganti: "start / go" },
  { pola: /\b(journey|adventure) of a lifetime\b/i, ganti: "buang" },
  { pola: /\b(unlock|unleash)(ed|ing)?\b/i, ganti: "open / let out" },
  { pola: /\bthe power of\b/i, ganti: "buang" },
  { pola: /\b(lesson|moral) (here|of the story)\b/i, ganti: "jangan menyimpulkan pesan; biarkan penonton menangkap" },
  { pola: /\bwe all know\b/i, ganti: "buang" },
  { pola: /\bthat'?s why\b/i, ganti: "jangan menjelaskan lelucon/perasaan" },
  { pola: /\bI (feel|am feeling) (so |very |really )?(sad|angry|happy|confused|scared|frustrated|excited)\b/i, ganti: "tunjukkan lewat ekspresi LED/aksi, jangan sebut emosinya" },
  { pola: /\bnot (just|only|merely)\b.*\bbut (also)?\b/i, ganti: "pola 'not just X but Y': sebut Y saja" },
  { pola: /\bit'?s not\b[^.!?]{1,40}[,.;]\s*it'?s\b/i, ganti: "pola 'it's not X, it's Y': langsung sebut Y" },
  { pola: /\b(—|--)/, ganti: "em dash di dialog terdengar ditulis; pakai titik atau koma" },
];

/** daftar tiga serangkai "A, B, and C" */
const TIGA_SERANGKAI = /\b[\w'-]+( [\w'-]+)?, [\w'-]+( [\w'-]+)?,? (and|or) [\w'-]+/i;

const kata = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const potong = (t: string) => (t.length > 44 ? `${t.slice(0, 44)}…` : t);

export function periksaSlop(data: DataVideo): string[] {
  const saran: string[] = [];
  const baris = data.adegan.flatMap((a, ai) => a.baris.map((b, bi) => ({ ...b, letak: `adegan[${ai}].baris[${bi}]` })));
  const bicara = baris.filter((b) => b.teks.trim());

  // 1. frasa khas AI dan pola kontras
  for (const b of bicara) {
    const kena = FRASA_SLOP.find((f) => f.pola.test(b.teks));
    if (kena) saran.push(`slop: ${b.letak} "${potong(b.teks)}" → ${kena.ganti}`);
    else if (TIGA_SERANGKAI.test(b.teks)) saran.push(`slop: ${b.letak} "${potong(b.teks)}" tiga serangkai; dua hal biasanya lebih lucu dan alami`);
  }

  // 2. ritme seragam: ≥4 baris bicara berurutan (≥4 kata) yang panjangnya hampir sama
  data.adegan.forEach((a, ai) => {
    let blok: { letak: string; n: number }[] = [];
    const tutup = () => {
      if (blok.length >= 4) saran.push(`ritme: ${blok[0].letak} s/d ${blok[blok.length - 1].letak}: ${blok.length} baris berurutan sama panjang (~${blok[0].n} kata). Selingi seruan pendek, kalimat terpotong, atau aksi tanpa bicara`);
      blok = [];
    };
    a.baris.forEach((b, bi) => {
      const n = kata(b.teks);
      if (n < 4) return tutup();
      const semua = [...blok.map((x) => x.n), n];
      if (Math.max(...semua) - Math.min(...semua) > 1) tutup();
      blok.push({ letak: `adegan[${ai}].baris[${bi}]`, n });
    });
    tutup();
  });

  // 3. baris terlalu panjang untuk animasi pendek (sulit di-dub & dibaca subtitle)
  for (const b of bicara) if (kata(b.teks) > 28) saran.push(`panjang: ${b.letak} ${kata(b.teks)} kata; pecah jadi 2 baris atau beri aksi di tengah`);

  // 4. pembuka berulang (semua robot memulai dengan seruan yang sama)
  const pembuka = new Map<string, number>();
  for (const b of bicara) {
    const w = b.teks.trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z']/g, "");
    if (w) pembuka.set(w, (pembuka.get(w) ?? 0) + 1);
  }
  for (const [w, n] of pembuka) if (n >= 5 && n / Math.max(1, bicara.length) > 0.15) saran.push(`pembuka: ${n} baris dibuka dengan "${w}"; variasikan`);
  return saran;
}
