// Suara English (master) tiap baris dengan ElevenLabs. Dubbing bahasa lain: npm run bahasa.
// Pakai: npm run suara -- 001 cek                  hitung dulu (GRATIS): baris & karakter yang akan dibayar
//        npm run suara -- 001 --bayar              buat suara (memakai kredit; hanya sesudah disetujui)
//        npm run suara -- 001 --bayar --adegan 1   hanya adegan 1 (uji suara dulu, ±500 karakter)
//        npm run suara -- 001 --hanya b004,b007    hanya baris tertentu (retake)
//        npm run suara -- 001 --tiruan             suara tiruan (nada sintetis, gratis) untuk uji pipeline
//        npm run suara -- daftar                   daftar suara di akun ElevenLabs (gratis)
// Tanpa --bayar, baris yang belum ada di cache TIDAK dibuat (skrip berhenti dengan laporan cek).
import path from "path";
import type { DataVideo } from "../pustaka/mesin/tipe";
import { bacaJson, bacaProyek, cariVideo, gagal, tulisProyek } from "./_bersama";
import { API, bacaKey } from "./_elevenlabs";
import { buatSuara, cekSuara, cetakCek, type EntriBaris } from "./_suara";

const args = process.argv.slice(2);
const nilai = (k: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 ? args[i + 1] : undefined;
};

const daftarSuaraAkun = async () => {
  const r = await fetch(`${API}/voices`, { headers: { "xi-api-key": bacaKey() } });
  if (!r.ok) gagal(`ElevenLabs menolak (${r.status}): ${(await r.text()).slice(0, 300)}`);
  const j = (await r.json()) as { voices: { voice_id: string; name: string; labels?: Record<string, string> }[] };
  for (const v of j.voices) console.log(`${v.voice_id}  ${v.name.padEnd(28)} ${Object.values(v.labels ?? {}).join(", ")}`);
};

const utama = async () => {
  if (args[0] === "daftar") return daftarSuaraAkun();
  const { id, dir } = cariVideo(args[0]);
  const data = bacaJson<DataVideo>(path.join(dir, "2-adegan.json"));
  const adegan = nilai("adegan")?.split(",").map((x) => Number(x) - 1);
  const hanya = nilai("hanya")?.split(",");
  const pilih = adegan || hanya ? (e: EntriBaris) => (!adegan || adegan.includes(e.a)) && (!hanya || hanya.includes(e.k)) : undefined;
  const tanpaId = data.adegan.some((a) => a.baris.some((b) => b.teks.trim() && !b.id));
  if (tanpaId) gagal(`Ada baris tanpa id. Jalankan dulu: npm run rapikan -- ${id.slice(0, 3)}`);

  if (args[1] === "cek") {
    const c = cekSuara(id, data, "en", undefined, pilih);
    cetakCek(id, "en", c);
    console.log(c.baru.length ? `\n  Setelah disetujui: npm run suara -- ${id.slice(0, 3)} --bayar${adegan ? ` --adegan ${nilai("adegan")}` : ""}\n` : `\n  Tidak ada biaya. Jalankan: npm run suara -- ${id.slice(0, 3)} --bayar (gratis, hanya mengolah)\n`);
    return;
  }
  const tiruan = args.includes("--tiruan");
  const t = Date.now();
  const h = await buatSuara({ id, dirVideo: dir, data, bahasa: "en", bayar: args.includes("--bayar"), tiruan, pilih });
  const p = bacaProyek(dir);
  p.status.suara = tiruan ? "kasar" : pilih ? "sebagian" : "selesai";
  // suara EN baru mengubah timeline: dubbing & render lama menjadi basi
  if (h.dibayar || h.diolah) {
    if (p.status.bahasa === "selesai") p.status.bahasa = "basi";
    if (p.status.render === "selesai") p.status.render = "basi";
  }
  tulisProyek(dir, p);
  console.log(`\n✓ ${id} [en]: ${h.total} baris · ${h.dibayar} dibayar · ${h.diolah} diolah · ${h.tetap} tetap (${((Date.now() - t) / 1000).toFixed(0)} dtk)${tiruan ? "\n  ! SUARA TIRUAN: hanya untuk uji, ganti dengan --bayar sebelum render final" : ""}\n  ${path.relative(process.cwd(), h.file)}\n`);
};

utama().catch((e) => gagal(String((e as Error).stack ?? e)));
