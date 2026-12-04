// Fungsi bersama untuk skrip di folder alat/ (port dari simple-low-poly + tambahan Robotawi).
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";

export const AKAR = path.resolve(__dirname, "..");
export const DIR_VIDEO = path.join(AKAR, "video");
export const DIR_OUT = path.join(AKAR, "out");
/** suara ElevenLabs mentah yang sudah dibayar (tidak ikut git, JANGAN dihapus otomatis) */
export const DIR_CACHE = path.join(AKAR, "cache");

type Konfig = { tmp: string; concurrency: number; gl: string };
export const KONFIG: Konfig = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(AKAR, "alat", "konfig.json"), "utf8"));
  } catch {
    return { tmp: "", concurrency: 2, gl: "angle" };
  }
})();

/** lingkungan proses anak: TEMP diarahkan ke folder yang lega (bundle Remotion bisa besar) */
export const envRender = () => {
  const env = { ...process.env };
  if (KONFIG.tmp) {
    fs.mkdirSync(KONFIG.tmp, { recursive: true });
    const p = path.resolve(KONFIG.tmp);
    env.TEMP = p;
    env.TMP = p;
  }
  return env;
};

/** folder hasil generate sebuah video: out/NNN-judul/{media,hasil} (tidak ikut git) */
export const dirOut = (id: string) => {
  const akar = path.join(DIR_OUT, id);
  const media = path.join(akar, "media");
  const hasil = path.join(akar, "hasil");
  fs.mkdirSync(media, { recursive: true });
  fs.mkdirSync(hasil, { recursive: true });
  return { akar, media, hasil, suara: (bahasa: string) => path.join(media, "suara", `${bahasa}.json`) };
};

/** argumen --public-dir supaya Remotion memutar audio dari out/NNN/media */
export const argMedia = (id: string) => `--public-dir="${dirOut(id).media}"`;
export const POLA_FOLDER = /^\d{3}-[a-z0-9-]+$/;

export const gagal = (pesan: string): never => {
  console.error(`\n✗ ${pesan}\n`);
  process.exit(1);
};

export const daftarFolderVideo = () =>
  fs.existsSync(DIR_VIDEO)
    ? fs
        .readdirSync(DIR_VIDEO, { withFileTypes: true })
        .filter((d) => d.isDirectory() && POLA_FOLDER.test(d.name))
        .map((d) => d.name)
        .sort()
    : [];

/** cari folder video dari nomor ("1", "001") atau nama folder lengkap */
export const cariVideo = (arg?: string) => {
  if (!arg) gagal("Sebutkan nomor video, mis. `npm run cek -- 001`.");
  const semua = daftarFolderVideo();
  const nomor = /^\d+$/.test(arg!) ? arg!.padStart(3, "0") : arg!;
  const id = semua.find((f) => f === nomor || f.startsWith(`${nomor}-`));
  if (!id) gagal(`Video "${arg}" tidak ada. Yang ada: ${semua.join(", ") || "(belum ada)"}`);
  return { id: id!, dir: path.join(DIR_VIDEO, id!) };
};

export const bacaJson = <T>(file: string, cadangan?: T): T => {
  if (!fs.existsSync(file)) {
    if (cadangan !== undefined) return cadangan;
    gagal(`File tidak ada: ${path.relative(AKAR, file)}`);
  }
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    return gagal(`JSON tidak valid di ${path.relative(AKAR, file)}: ${(e as Error).message}`);
  }
};

export const tulisJson = (file: string, isi: unknown) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(isi, null, 2) + "\n", "utf8");
};

/** jalankan perintah, tampilkan keluarannya; berhenti bila gagal atau file `hasil` tidak ditulis */
export const jalankan = (perintah: string, hasil?: string, o: { diam?: boolean } = {}) => {
  const mulai = Date.now();
  const r = spawnSync(perintah, { cwd: AKAR, shell: true, stdio: o.diam ? "pipe" : "inherit", env: envRender() });
  if (r.status !== 0) {
    if (o.diam) process.stderr.write(r.stderr?.toString() ?? "");
    gagal(`Perintah gagal: ${perintah}`);
  }
  if (!hasil) return;
  // Remotion bisa berhenti dengan status 0 tanpa menulis file (mis. versi Node belum didukung)
  const f = path.resolve(AKAR, hasil);
  if (!fs.existsSync(f) || fs.statSync(f).mtimeMs < mulai - 2000)
    gagal(`Perintah selesai tanpa menghasilkan ${path.relative(AKAR, f)}. Coba ulangi; bila tetap gagal, coba --gl=swangle (lambat).`);
};

/** jalankan perintah dan ambil keluarannya (stdout+stderr) sebagai teks */
export const keluaran = (perintah: string) => {
  const r = spawnSync(perintah, { cwd: AKAR, shell: true, encoding: "utf8", env: envRender(), maxBuffer: 64 * 1024 * 1024 });
  return { kode: r.status ?? 1, teks: `${r.stdout ?? ""}${r.stderr ?? ""}` };
};

/** perintah CLI Remotion dengan entry dan GL yang benar */
export const remotion = (sub: string) => `npx remotion ${sub} --gl=${KONFIG.gl} --log=error`;

export type StatusLangkah = "belum" | "kasar" | "selesai" | "basi" | "lewati" | "sebagian";
export type Proyek = {
  id: string;
  judul: string;
  format: "short" | "lebar";
  /** bahasa dubbing aktif (selain en) */
  bahasa: string[];
  /** kunci timeline (diisi sesudah review B); perubahan sesudahnya membuat bahasa/render basi */
  kunci?: { jadwal: string; tanggal: string };
  status: {
    naskah: StatusLangkah;
    adegan: StatusLangkah;
    pratinjau: StatusLangkah;
    suara: StatusLangkah;
    thumbnail: StatusLangkah;
    bahasa: StatusLangkah;
    render: StatusLangkah;
  };
  perBahasa?: Record<string, { terjemah?: string; suara?: string; srt?: string; audio?: string; metadata?: string }>;
  /** Short turunan: dari episode NNN adegan [..] */
  dari?: { video: string; adegan: number[] };
};
export const LANGKAH: (keyof Proyek["status"])[] = ["naskah", "adegan", "pratinjau", "suara", "thumbnail", "bahasa", "render"];

export const bacaProyek = (dir: string) => bacaJson<Proyek>(path.join(dir, "proyek.json"));
export const tulisProyek = (dir: string, p: Proyek) => tulisJson(path.join(dir, "proyek.json"), p);
export const ubahStatus = (dir: string, langkah: keyof Proyek["status"], nilai: StatusLangkah) => {
  const p = bacaProyek(dir);
  p.status[langkah] = nilai;
  tulisProyek(dir, p);
};

export const ukuranMB = (file: string) => (fs.statSync(file).size / 1024 / 1024).toFixed(2);
export const detik = (ms: number) => `${(ms / 1000).toFixed(0)} dtk`;
/** path dengan garis miring maju (aman untuk Remotion/ffmpeg di Windows) */
export const maju = (p: string) => p.replace(/\\/g, "/");
