// Pemeriksa tabrakan per frame (murni): robot menembus robot lain, menembus halangan latar, atau keluar batas.
// Dipakai `npm run cek`. Hasil dikelompokkan per baris, supaya mudah diperbaiki di 2-adegan.json.
import type { Dunia } from "./dunia";
import { ukuranRobot } from "./dunia";
import { cariRobot } from "../robot";

/** frame antar sampel */
const LANGKAH = 5;
/** toleransi tembusan (m) */
const TOLERANSI = 0.05;
/** minimal sampel berturut-turut sebelum dilaporkan (singgungan sekilas diabaikan) */
const MIN_BERUNTUN = 3;

/** daftar temuan tabrakan satu adegan, mis. "b037: grit menembus tawi (0.40 m)" */
export const periksaTabrakan = (dunia: Dunia, a: number): string[] => {
  const c = dunia.konteks(a);
  const { ja, r, adg } = c;
  const latar = r.latar;
  const halangan = (latar?.penghalang ?? []).filter((h) => h.max[1] > 0.12);
  const akhir = ja.mulai + ja.panjang;
  // kunci temuan → { beruntun, terdalam, baris pertama }
  const jejak = new Map<string, { beruntun: number; dalam: number; baris: string; sampelTerakhir: number }>();
  const temuan = new Map<string, number>();
  const barisPada = (f: number) => {
    let s = ja.segmen[0];
    for (const x of ja.segmen) if (x.mulai <= f) s = x;
    return s ? adg.baris[s.baris]?.id ?? s.kunci : "buka";
  };
  let n = 0;
  for (let f = ja.mulai; f < akhir; f += LANGKAH, n++) {
    const semua = dunia.semuaRobot(c, f).filter((k) => k.tampak);
    const kena: { kunci: string; dalam: number }[] = [];
    for (let i = 0; i < semua.length; i++) {
      const A = semua[i];
      const ra = cariRobot(A.id).radius;
      const ua = ukuranRobot(A);
      // robot–robot
      for (let j = i + 1; j < semua.length; j++) {
        const B = semua[j];
        const ub = ukuranRobot(B);
        if (ua.atas <= ub.bawah || ub.atas <= ua.bawah) continue;
        const d = Math.hypot(A.pos[0] - B.pos[0], A.pos[2] - B.pos[2]);
        const dalam = ra + cariRobot(B.id).radius - d;
        if (dalam > TOLERANSI) kena.push({ kunci: `${A.id} menembus ${B.id}`, dalam });
      }
      // robot–halangan (kotak, robot sebagai lingkaran)
      for (const h of halangan) {
        if (h.max[1] <= ua.bawah + 0.02 || h.min[1] >= ua.atas) continue;
        const cx = Math.max(h.min[0], Math.min(h.max[0], A.pos[0]));
        const cz = Math.max(h.min[2], Math.min(h.max[2], A.pos[2]));
        const dalam = ra - Math.hypot(A.pos[0] - cx, A.pos[2] - cz);
        if (dalam > TOLERANSI) kena.push({ kunci: `${A.id} menembus ${h.nama ?? "halangan"}`, dalam });
      }
      // batas (kecuali saat masuk/keluar layar)
      const b = latar?.batas;
      if (b) {
        const g = dunia.gerak(c, A.id, f);
        const lintas = g.aktif?.muncul || g.aktif?.hilang;
        const luar = Math.max(b[0] - A.pos[0], A.pos[0] - b[2], b[1] - A.pos[2], A.pos[2] - b[3]);
        if (!lintas && luar > 0.3) kena.push({ kunci: `${A.id} keluar batas latar`, dalam: luar });
      }
    }
    for (const { kunci, dalam } of kena) {
      const j = jejak.get(kunci);
      const lanjut = j && j.sampelTerakhir === n - 1;
      const baru = lanjut ? j! : { beruntun: 0, dalam: 0, baris: barisPada(f), sampelTerakhir: n };
      baru.beruntun = lanjut ? j!.beruntun + 1 : 1;
      baru.dalam = Math.max(baru.dalam, dalam);
      baru.sampelTerakhir = n;
      jejak.set(kunci, baru);
      if (baru.beruntun >= MIN_BERUNTUN) {
        const t = `${baru.baris}: ${kunci}`;
        temuan.set(t, Math.max(temuan.get(t) ?? 0, baru.dalam));
      }
    }
  }
  return [...temuan.entries()].map(([t, d]) => `${t} (${d.toFixed(2)} m)`);
};
