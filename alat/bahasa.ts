// Multi-bahasa: terjemahan (3-bahasa.json), dubbing per bahasa (dikunci ke timeline EN), dan SRT.
// Pakai: npm run bahasa -- 001 templat                    isi kerangka 3-bahasa.json (id baris + hash EN), tandai yang basi
//        npm run bahasa -- 001 cek [--bahasa es-419]      GRATIS: cakupan terjemahan, baris basi, perkiraan muat slot, biaya dubbing
//        npm run bahasa -- 001 contoh --bahasa hi [--bayar|--tiruan]   1 baris per robot untuk didengar dulu
//        npm run bahasa -- 001 dub --bahasa hi [--bayar|--tiruan]      dubbing penuh satu bahasa (atau --bahasa semua)
//        npm run bahasa -- 001 srt                        tulis out/NNN/hasil/sub/NNN.<bahasa>.srt (EN + semua bahasa)
import fs from "fs";
import path from "path";
import { hitungJadwal, kunciBaris, perkiraanBicara, teksUcapan } from "../pustaka/mesin/jadwal";
import { buatSrt } from "../pustaka/mesin/srt";
import { BAHASA_INDUK, type DataSuara, type DataVideo } from "../pustaka/mesin/tipe";
import { AKAR, bacaJson, bacaProyek, cariVideo, dirOut, gagal, tulisJson, tulisProyek } from "./_bersama";
import { bacaBahasa, buatSuara, cekSuara, cetakCek, sidikTeks, slotBaris, type DataBahasa, type EntriBaris } from "./_suara";

type PustakaBahasa = { aktif: string[]; info: Record<string, { nama: string; panjang: number }>; glosarium: Record<string, Record<string, string>> };
const PB = bacaJson<PustakaBahasa>(path.join(AKAR, "pustaka", "bahasa.json"));

const args = process.argv.slice(2);
const nilai = (k: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const { id, dir } = cariVideo(args[0]);
const sub = args[1];
const data = bacaJson<DataVideo>(path.join(dir, "2-adegan.json"));
const fileBahasa = path.join(dir, "3-bahasa.json");
const terj: DataBahasa = bacaBahasa(dir);
if (!terj.bahasa?.length) terj.bahasa = [...PB.aktif];
const out = dirOut(id);
const suaraEn = bacaJson<DataSuara | null>(out.suara(BAHASA_INDUK), null) ?? undefined;

const pilihBahasa = () => {
  const b = nilai("bahasa");
  if (!b || b === "semua") return terj.bahasa;
  if (!terj.bahasa.includes(b)) gagal(`Bahasa "${b}" tidak aktif di 3-bahasa.json. Aktif: ${terj.bahasa.join(", ")}`);
  return [b];
};

/** semua baris bersuara EN dengan kuncinya */
const barisEn = () =>
  data.adegan.flatMap((a, ai) => a.baris.map((b, bi) => ({ k: kunciBaris(b, ai, bi), b })).filter((x) => teksUcapan(x.b.teks)));

const templat = () => {
  if (barisEn().some((x) => !x.b.id)) gagal(`Ada baris tanpa id. Jalankan dulu: npm run rapikan -- ${id.slice(0, 3)}`);
  let baru = 0, basi = 0;
  for (const { k, b } of barisEn()) {
    const e = (terj.baris[k] ??= {});
    const s = sidikTeks(b.teks);
    e.en = teksUcapan(b.teks);
    e.tokoh = b.tokoh;
    if (!e.sumber) { e.sumber = s; baru++; }
    else if (e.sumber !== s) basi++;
    for (const l of terj.bahasa) if (e[l] === undefined) e[l] = "";
  }
  for (const l of terj.bahasa) terj.unggah[l] ??= { judul: "", deskripsi: "", tag: [], bab: [] };
  tulisJson(fileBahasa, terj);
  console.log(`\n✓ 3-bahasa.json: ${barisEn().length} baris (${baru} baru${basi ? `, ${basi} BASI: EN berubah sesudah diterjemahkan; perbarui terjemahan lalu set "sumber" ke hash baru` : ""})`);
  console.log(`  Kolom "en" dan "tokoh" hanya rujukan. Hash EN baru tiap baris ada di "sumber" sesudah terjemahan diperbarui.\n`);
};

const cek = () => {
  const slot = slotBaris(data, suaraEn);
  console.log(`\n${id}: ${barisEn().length} baris bersuara · slot ${suaraEn ? "dari audio EN" : "PERKIRAAN (suara EN belum ada)"}${suaraEn?.tiruan ? " (tiruan)" : ""}`);
  for (const l of pilihBahasa()) {
    const info = PB.info[l];
    let ok = 0;
    const belum: string[] = [], basi: string[] = [], sesak: string[] = [];
    const suaraL = bacaJson<DataSuara | null>(out.suara(l), null);
    for (const { k, b } of barisEn()) {
      const e = terj.baris[k];
      const t = typeof e?.[l] === "string" ? teksUcapan(e[l] as string) : "";
      if (!t) { belum.push(k); continue; }
      if (e!.sumber !== sidikTeks(b.teks)) basi.push(k);
      ok++;
      const s = slot.get(k)?.slot ?? 0;
      // perkiraan sebelum ada audio dubbing: lama EN × rasio panjang teks
      const enDur = suaraEn?.baris[k]?.durasi ?? perkiraanBicara(b);
      const dur = suaraL?.baris[k]?.durasi ?? enDur * (t.length / Math.max(1, teksUcapan(b.teks).length));
      if (dur && s && dur > s * 1.08) sesak.push(`${k} ${dur.toFixed(1)}/${s.toFixed(1)} dtk${suaraL?.baris[k] ? "" : " (perkiraan)"}`);
    }
    console.log(`\n[${l}] ${info?.nama ?? ""}: ${ok}/${barisEn().length} diterjemahkan`);
    if (belum.length) console.log(`  belum: ${belum.slice(0, 20).join(", ")}${belum.length > 20 ? " …" : ""}`);
    if (basi.length) console.log(`  BASI (EN berubah): ${basi.join(", ")}`);
    if (sesak.length) console.log(`  tidak muat (> slot +8% tempo): ${sesak.join(" · ")}\n    → padatkan terjemahan, atau naikkan kecepatan (baris.<id>.kecepatan.${l} ≤ 1.15), atau jedaTambahan di 2-adegan.json`);
    const m = terj.unggah[l];
    if (!m?.judul || !m?.deskripsi) console.log("  metadata unggah (judul/deskripsi) belum diisi");
    if (ok) cetakCek(id, l, cekSuara(id, data, l, terj));
  }
  console.log("");
};

const dub = async (contoh: boolean) => {
  const bayar = args.includes("--bayar"), tiruan = args.includes("--tiruan");
  for (const l of pilihBahasa()) {
    let pilih: ((e: EntriBaris) => boolean) | undefined;
    if (contoh) {
      const sudah = new Set<string>();
      pilih = (e) => (sudah.has(e.b.tokoh) ? false : (sudah.add(e.b.tokoh), true));
    }
    const h = await buatSuara({ id, dirVideo: dir, data, bahasa: l, terj, bayar, tiruan, pilih });
    console.log(`\n✓ ${id} [${l}]: ${h.total} baris · ${h.dibayar} dibayar · ${h.diolah} diolah · ${h.tetap} tetap${tiruan ? " (TIRUAN)" : ""}`);
    if (h.tidakMuat.length) console.log(`  ! tidak muat walau tempo ${1.08}: ${h.tidakMuat.map((x) => `${x.k} ${x.durasi.toFixed(1)}/${x.slot.toFixed(1)}`).join(" · ")}`);
    if (!contoh) {
      const p = bacaProyek(dir);
      p.perBahasa ??= {};
      p.perBahasa[l] = { ...p.perBahasa[l], suara: tiruan ? "kasar" : h.tidakMuat.length ? "sebagian" : "selesai" };
      tulisProyek(dir, p);
    }
  }
  console.log("");
};

const srt = () => {
  const j = hitungJadwal(data, suaraEn);
  const dirSub = path.join(out.hasil, "sub");
  fs.mkdirSync(dirSub, { recursive: true });
  const nomor = id.slice(0, 3);
  const tulis = (l: string, teks: (k: string) => string | undefined, suara?: DataSuara) => {
    const h = buatSrt(data, j, teks, suara);
    const f = path.join(dirSub, `${nomor}.${l}.srt`);
    fs.writeFileSync(f, h.srt, "utf8");
    console.log(`  ${path.relative(AKAR, f)}: ${h.cue} cue${h.peringatan.length ? `, ${h.peringatan.length} peringatan` : ""}`);
    h.peringatan.slice(0, 5).forEach((p) => console.log(`    ~ ${p}`));
  };
  const teksEn = new Map(barisEn().map((x) => [x.k, x.b.teks]));
  console.log("");
  tulis("en", (k) => teksEn.get(k), suaraEn);
  for (const l of terj.bahasa) {
    const ada = barisEn().filter((x) => typeof terj.baris[x.k]?.[l] === "string" && (terj.baris[x.k][l] as string).trim()).length;
    if (!ada) { console.log(`  [${l}] dilewati: belum ada terjemahan`); continue; }
    tulis(l, (k) => terj.baris[k]?.[l] as string | undefined, bacaJson<DataSuara | null>(out.suara(l), null) ?? undefined);
  }
  console.log("");
};

const utama = async () => {
  if (sub === "templat") return templat();
  if (sub === "cek") return cek();
  if (sub === "contoh") return dub(true);
  if (sub === "dub") return dub(false);
  if (sub === "srt") return srt();
  gagal("Subperintah: templat | cek | contoh | dub | srt");
};
utama().catch((e) => gagal(String((e as Error).stack ?? e)));
