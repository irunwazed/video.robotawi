// Jadwal audio non-dialog (murni): SFX otomatis dari aksi & ekspresi robot, SFX manual (kolom `sfx` baris),
// dengung baling-baling robot terbang, suasana latar per adegan, dan musik (berpindah dengan crossfade).
// Semua SAMA untuk tiap bahasa (track M&E); hanya dialog yang berbeda per bahasa.
import { FPS, type DataVideo, type MediaTersedia } from "./tipe";
import type { Jadwal } from "./jadwal";
import { teksUcapan } from "./jadwal";
import { modulDariMode } from "../robot";
import { adaLatar, cariLatar } from "../latar";
import otomatisJson from "../sfx/otomatis.json";

type Otomatis = {
  ekspresi: Record<string, string>;
  aksi: Record<string, string>;
  dengung: Record<string, string>;
  volume: { suara: number; sfx: number; sfxSaatBicara: number; dengung: number; suasana: number; suasanaSaatBicara: number; musik: number; musikSaatBicara: number };
};
export const OTOMATIS = otomatisJson as unknown as Otomatis;

export type EventSfx = { frame: number; id: string; volume: number; /** frame berhenti (bunyi panjang dipotong dengan fade) */ sampai?: number };
export type Rentang = { dari: number; sampai: number; id: string; volume: number };

export const kumpulkanSfx = (data: DataVideo, j: Jadwal, ada?: MediaTersedia): EventSfx[] => {
  if (!ada) return [];
  const hasil: EventSfx[] = [];
  const tambah = (frame: number, id: string | undefined, kuat = 1, sampai?: number) => {
    if (!id || ada.efek[id] === undefined) return;
    if (hasil.some((e) => e.id === id && Math.abs(e.frame - frame) < 6)) return;
    hasil.push({ frame: Math.max(0, frame), id, volume: OTOMATIS.volume.sfx * ada.efek[id] * kuat, sampai });
  };
  const otomatis = data.sfxOtomatis !== false;
  const A = OTOMATIS.aksi;
  data.adegan.forEach((adg, a) => {
    const ja = j.adegan[a];
    const r = ja.rencana;
    if (otomatis && a > 0 && (adg.transisi ?? (data.adegan[a - 1].latar !== adg.latar ? "pudar" : "potong")) !== "potong") tambah(ja.mulai - 6, A.pindahAdegan, 0.7);
    // SFX manual di baris
    for (const s of ja.segmen) for (const id of adg.baris[s.baris].sfx ?? []) tambah(s.mulai, id);
    if (!otomatis) return;
    // emote saat ekspresi berubah
    const kini: Record<string, string> = {};
    adg.robot.forEach((p) => (kini[p.id] = p.ekspresi ?? "netral"));
    for (const s of ja.segmen) {
      const b = adg.baris[s.baris];
      if (b.ekspresi && kini[b.tokoh] !== b.ekspresi) { kini[b.tokoh] = b.ekspresi; tambah(s.mulai, OTOMATIS.ekspresi[b.ekspresi], 0.8); }
      for (const [id, e] of Object.entries(b.reaksi ?? {})) if (kini[id] !== e) { kini[id] = e; tambah(s.mulai + 6, OTOMATIS.ekspresi[e], 0.6); }
      if (b.simbol) tambah(s.mulai + 1, A.simbol, 0.6);
    }
    // modul Tawi keluar/masuk
    let mode = r.awal.tawi?.mode ?? "kubus";
    for (const m of r.mode) {
      const lama = modulDariMode(mode), baru = modulDariMode(m.mode);
      const keluar = (["roda", "kaki", "tangan", "antena"] as const).some((x) => baru[x] && !lama[x]);
      const masuk = (["roda", "kaki", "tangan", "antena"] as const).some((x) => !baru[x] && lama[x]);
      if (keluar) tambah(m.f, A.modulKeluar);
      if (masuk) tambah(m.f + (keluar ? 4 : 0), A.modulMasuk);
      mode = m.mode;
    }
    // gerak: roda menggelinding / langkah logam selama bergerak
    for (const g of r.gerak) {
      if (g.jenis === "lompat") { tambah(g.f0, A.lompat); tambah(g.f1 - 2, A.mendarat, 0.8); continue; }
      if (g.jenis === "terbang" || g.total < 0.4) continue;
      const kaki = g.robot === "tawi" ? r.mode.filter((m) => m.robot === "tawi" && m.f <= g.f0).reduce((_, m) => modulDariMode(m.mode).kaki, modulDariMode(r.awal.tawi?.mode).kaki) : g.robot === "sprout" || g.robot === "grit";
      tambah(g.f0, kaki ? A.kaki : A.roda, 0.7, g.f1);
    }
    for (const g of r.gestur) {
      if (g.jenis === "jatuh") tambah(g.f0 + Math.round(0.35 * FPS), A.jatuh);
      else if (g.jenis === "angguk" || g.jenis === "geleng") tambah(g.f0, A[g.jenis], 0.5);
      else if (g.jenis === "getar") tambah(g.f0, A.getar, 0.7);
    }
    for (const d of r.daya) tambah(d.f, d.nilai > 0 ? A.nyala : A.padam);
    for (const p of r.properti) {
      if (p.jenis === "pegang") tambah(p.f, A.ambil, 0.7);
      else if (p.jenis === "lepas") tambah(p.f, A.taruh, 0.7);
      else if (p.jenis === "nyala" || p.jenis === "padam") tambah(p.f, A.pencet, 0.7);
    }
  });
  return hasil.sort((x, y) => x.frame - y.frame);
};

/** dengung baling-baling robot terbang selama tampak di adegan */
export const kumpulkanDengung = (data: DataVideo, j: Jadwal, ada?: MediaTersedia): Rentang[] => {
  if (!ada || data.sfxOtomatis === false) return [];
  const hasil: Rentang[] = [];
  data.adegan.forEach((adg, a) => {
    const ja = j.adegan[a];
    for (const p of adg.robot) {
      const id = OTOMATIS.dengung[p.id];
      if (!id || ada.efek[id] === undefined) continue;
      const masuk = ja.rencana.gerak.find((g) => g.robot === p.id && g.muncul);
      const keluar = ja.rencana.gerak.find((g) => g.robot === p.id && g.hilang);
      const dari = p.tersembunyi ? masuk?.f0 : ja.mulai;
      if (dari === undefined) continue;
      hasil.push({ dari, sampai: keluar ? keluar.f1 : ja.mulai + ja.panjang, id, volume: OTOMATIS.volume.dengung * ada.efek[id] });
    }
  });
  return hasil;
};

/** suasana latar per adegan (berulang); adegan berurutan dengan suasana sama digabung supaya tidak terputus */
export const kumpulkanSuasana = (data: DataVideo, j: Jadwal, ada?: MediaTersedia): Rentang[] => {
  if (!ada) return [];
  const hasil: Rentang[] = [];
  data.adegan.forEach((adg, a) => {
    const bawaan = adaLatar(adg.latar) ? cariLatar(adg.latar).suasana : undefined;
    const hujan = adg.cuaca === "hujan" || adg.cuaca === "badai" ? (adg.cuaca === "badai" ? "badai" : "hujan") : undefined;
    const id = adg.suasana === null ? undefined : adg.suasana ?? hujan ?? bawaan;
    if (!id || ada.suasana[id] === undefined) return;
    const dari = j.adegan[a].mulai, sampai = dari + j.adegan[a].panjang;
    const akhir = hasil[hasil.length - 1];
    if (akhir && akhir.id === id && akhir.sampai === dari) akhir.sampai = sampai;
    else hasil.push({ dari, sampai, id, volume: ada.suasana[id] });
  });
  return hasil;
};

/** musik: kolom `musik` adegan (kosong = lanjut) dan baris (ganti mulai baris itu); null = berhenti */
export const kumpulkanMusik = (data: DataVideo, j: Jadwal, ada?: MediaTersedia): Rentang[] => {
  if (!ada) return [];
  const ganti: { f: number; id: string | null }[] = [];
  data.adegan.forEach((adg, a) => {
    if (adg.musik !== undefined) ganti.push({ f: j.adegan[a].mulai, id: adg.musik });
    for (const s of j.adegan[a].segmen) {
      const m = adg.baris[s.baris].musik;
      if (m !== undefined) ganti.push({ f: s.mulai, id: m });
    }
  });
  const hasil: Rentang[] = [];
  let kini: { f: number; id: string } | null = null;
  for (const g of ganti) {
    if (kini && g.id === kini.id) continue;
    if (kini) hasil.push({ dari: kini.f, sampai: g.f, id: kini.id, volume: OTOMATIS.volume.musik * (ada.musik[kini.id] ?? 1) });
    kini = g.id && ada.musik[g.id] !== undefined ? { f: g.f, id: g.id } : null;
  }
  if (kini) hasil.push({ dari: kini.f, sampai: j.total, id: kini.id, volume: OTOMATIS.volume.musik * (ada.musik[kini.id] ?? 1) });
  return hasil;
};

/** 0..1 per frame: seberapa "sedang ada dialog" (landai 4 frame supaya ducking tidak memompa) */
export const petaBicara = (data: DataVideo, j: Jadwal) => {
  const t = new Float32Array(j.total + 1);
  for (const s of j.segmen) {
    if (!teksUcapan(data.adegan[s.adegan].baris[s.baris].teks)) continue;
    const a = s.mulai, b = s.mulai + s.lamaBicara;
    for (let f = Math.max(0, a - 4); f <= Math.min(j.total, b + 4); f++) t[f] = Math.max(t[f], Math.min(1, (f - (a - 4)) / 4, (b + 4 - f) / 4));
  }
  return t;
};
