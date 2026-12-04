// Pustaka efek suara (ElevenLabs Sound Effects). File: pustaka/sfx/audio/<id>.mp3 (ikut git supaya kredit tidak terpakai ulang).
// Pakai: npm run sfx                       daftar + status (GRATIS)
//        npm run sfx -- buat               hitung yang belum ada (GRATIS); tambah --bayar untuk membuatnya (sesudah disetujui)
//        npm run sfx -- ulang <id> --bayar buat ulang satu SFX
// Entri "sumber": "manual" = file milik sendiri/bebas royalti, ditaruh tangan (skrip tidak membuatnya).
import fs from "fs";
import path from "path";
import { AKAR, bacaJson, gagal } from "./_bersama";

type EntriSfx = { prompt?: string; durasi?: number; volume?: number; lisensi?: string; sumber?: "manual" };
type DaftarSfx = { efek: Record<string, EntriSfx>; suasana: Record<string, EntriSfx> };
const DIR = path.join(AKAR, "pustaka", "sfx");
const DIR_AUDIO = path.join(DIR, "audio");
const d = bacaJson<DaftarSfx>(path.join(DIR, "daftar.json"));
const file = (id: string) => path.join(DIR_AUDIO, `${id}.mp3`);
const semua = [
  ...Object.entries(d.efek).map(([id, e]) => ({ id, bagian: "efek", ...e })),
  ...Object.entries(d.suasana).map(([id, e]) => ({ id, bagian: "suasana", ...e })),
];
const args = process.argv.slice(2);
const bayar = args.includes("--bayar");

const buat = async (key: string, s: (typeof semua)[number]) => {
  const api = await import("./_elevenlabs");
  if (!s.prompt || !s.durasi) gagal(`SFX "${s.id}" butuh prompt dan durasi`);
  process.stdout.write(`  ${s.id.padEnd(22)} ${s.durasi}s ... `);
  const r = await fetch(`${api.API}/sound-generation?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text: s.prompt, duration_seconds: s.durasi, prompt_influence: 0.5, ...(s.bagian === "suasana" ? { loop: true } : {}) }),
  });
  if (!r.ok) gagal(`ElevenLabs menolak SFX "${s.id}" (${r.status}): ${(await r.text()).slice(0, 300)}`);
  fs.writeFileSync(file(s.id), Buffer.from(await r.arrayBuffer()));
  if (s.bagian === "efek") api.pangkasHening(file(s.id));
  console.log(`${(fs.statSync(file(s.id)).size / 1024).toFixed(0)} KB`);
};

const utama = async () => {
  fs.mkdirSync(DIR_AUDIO, { recursive: true });
  const [perintah, idUlang] = args.filter((a) => !a.startsWith("--"));
  const tanpaLisensi = semua.filter((s) => !s.lisensi);
  if (tanpaLisensi.length) console.log(`! tanpa lisensi: ${tanpaLisensi.map((s) => s.id).join(", ")}`);

  if (!perintah) {
    for (const s of semua) console.log(`${fs.existsSync(file(s.id)) ? "✓" : s.sumber === "manual" ? "!" : "·"} ${s.id.padEnd(22)} ${s.bagian.padEnd(8)} ${s.sumber === "manual" ? "(file manual)" : `${s.durasi}s  ${s.prompt}`}`);
    console.log("\n  ✓ ada   · belum dibuat (npm run sfx -- buat)   ! file manual belum ditaruh");
    return;
  }
  if (perintah === "ulang") {
    const s = semua.find((x) => x.id === idUlang) ?? gagal(`SFX "${idUlang}" tidak ada di daftar.json`);
    if (!bayar) gagal(`Membuat ulang "${idUlang}" (${s.durasi} dtk) memakai kredit. Setelah disetujui: npm run sfx -- ulang ${idUlang} --bayar`);
    const { bacaKey } = await import("./_elevenlabs");
    return buat(bacaKey(), s);
  }
  if (perintah === "buat") {
    const kurang = semua.filter((s) => s.sumber !== "manual" && !fs.existsSync(file(s.id)));
    const detik = kurang.reduce((n, s) => n + (s.durasi ?? 0), 0);
    console.log(`\nSFX belum ada: ${kurang.length} (${detik.toFixed(1)} dtk audio total)`);
    kurang.forEach((s) => console.log(`  - ${s.id} ${s.durasi}s`));
    if (!kurang.length) return;
    if (!bayar) return console.log(`\n  Memakai kredit ElevenLabs (Sound Effects, dihitung per detik). Setelah disetujui: npm run sfx -- buat --bayar\n`);
    const { bacaKey } = await import("./_elevenlabs");
    const key = bacaKey();
    for (const s of kurang) await buat(key, s);
    console.log(`\n✓ ${kurang.length} SFX dibuat. Jalankan npm run katalog.\n`);
    return;
  }
  gagal("Subperintah: (kosong) | buat [--bayar] | ulang <id> --bayar");
};
utama().catch((e) => gagal(String(e)));
