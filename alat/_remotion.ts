// Render lewat Node API Remotion: satu bundle + satu browser untuk banyak render.
// TEMP diarahkan ke drive yang lega, dan bundle dihapus sesudahnya: tiap bundle menyalin public/ ke TEMP
// dan Remotion tidak pernah menghapusnya (pernah memenuhi disk di part1).
import fs from "fs";
import path from "path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderFrames, renderMedia, renderStill, selectComposition, type ChromiumOptions } from "@remotion/renderer";
import { AKAR, KONFIG, gagal } from "./_bersama";

type Gl = NonNullable<ChromiumOptions["gl"]>;
type Browser = Awaited<ReturnType<typeof openBrowser>>;
type Props = Record<string, unknown>;

export const siapkanTemp = () => {
  if (!KONFIG.tmp) return;
  const p = path.resolve(KONFIG.tmp);
  fs.mkdirSync(p, { recursive: true });
  process.env.TEMP = p;
  process.env.TMP = p;
};

const lama = (t: number) => `${((Date.now() - t) / 1000).toFixed(0)} dtk`;

export class Perender {
  private constructor(
    readonly serveUrl: string,
    private browser: Browser,
    private gl: Gl,
  ) {}

  /** bundle src/index.ts sekali; publicDir = folder media video (atau kosong untuk kartu pustaka) */
  static async buka(o: { publicDir?: string; gl?: string } = {}) {
    siapkanTemp();
    const t = Date.now();
    process.stdout.write("  menyiapkan bundle ...");
    const kosong = path.join(KONFIG.tmp || AKAR, "_public-kosong");
    fs.mkdirSync(kosong, { recursive: true });
    const serveUrl = await bundle({ entryPoint: path.join(AKAR, "src", "index.ts"), publicDir: o.publicDir ?? kosong });
    console.log(` ${lama(t)}`);
    const gl = (o.gl || KONFIG.gl || "angle") as Gl;
    const browser = await openBrowser("chrome", { chromiumOptions: { gl }, logLevel: "error" });
    return new Perender(serveUrl, browser, gl);
  }

  /** GPU terintegrasi kadang gagal sesaat (shader/konteks WebGL, lihat Kanvas.tsx): ulangi sekali */
  private async ulangi<T>(label: string, kerja: () => Promise<T>): Promise<T> {
    try {
      return await kerja();
    } catch (e) {
      const pesan = e instanceof Error ? e.message : String(e);
      if (!/WebGL/.test(pesan)) throw e;
      console.warn(`\n  ! ${label}: ${pesan.split("\n")[0]} -> diulang sekali`);
      return await kerja();
    }
  }

  private umum = () => ({ serveUrl: this.serveUrl, puppeteerInstance: this.browser, chromiumOptions: { gl: this.gl }, logLevel: "error" as const });

  komposisi(id: string, inputProps: Props = {}) {
    return selectComposition({ ...this.umum(), id, inputProps, timeoutInMilliseconds: 120000 });
  }

  /** render frame tertentu (atau semua) ke folder sebagai JPEG; kembalikan daftar file urut frame */
  async bingkai(o: { id: string; props?: Props; dir: string; frames?: number[]; jpeg?: number; concurrency?: number; label?: string }) {
    const inputProps = o.props ?? {};
    const composition = await this.komposisi(o.id, inputProps);
    fs.mkdirSync(o.dir, { recursive: true });
    for (const f of fs.readdirSync(o.dir)) if (/^sel-\d+\.jpeg$/.test(f)) fs.rmSync(path.join(o.dir, f));
    const t = Date.now();
    const total = o.frames?.length ?? composition.durationInFrames;
    await this.ulangi(o.label ?? o.id, () => renderFrames({
      ...this.umum(),
      composition,
      inputProps,
      outputDir: o.dir,
      imageFormat: "jpeg",
      jpegQuality: o.jpeg ?? 92,
      frames: o.frames,
      concurrency: o.concurrency ?? KONFIG.concurrency ?? 2,
      imageSequencePattern: "sel-[frame].[ext]",
      timeoutInMilliseconds: 240000,
      onStart: () => undefined,
      onFrameUpdate: (n) => process.stdout.write(`\r  ${o.label ?? o.id}: ${n}/${total} frame`),
    }));
    console.log(`  (${lama(t)})`);
    return fs
      .readdirSync(o.dir)
      .filter((f) => /^sel-\d+\.jpeg$/.test(f))
      .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]))
      .map((f) => path.join(o.dir, f));
  }

  async still(o: { id: string; props?: Props; frame: number; keluar: string; skala?: number; jpeg?: number }) {
    const inputProps = o.props ?? {};
    const composition = await this.komposisi(o.id, inputProps);
    fs.mkdirSync(path.dirname(o.keluar), { recursive: true });
    const png = o.keluar.toLowerCase().endsWith(".png");
    await this.ulangi(path.basename(o.keluar), () => renderStill({
      ...this.umum(),
      composition,
      inputProps,
      frame: o.frame,
      output: o.keluar,
      imageFormat: png ? "png" : "jpeg",
      jpegQuality: png ? undefined : (o.jpeg ?? 92),
      scale: o.skala ?? 1,
      timeoutInMilliseconds: 240000,
    }));
  }

  async video(o: { id: string; props?: Props; keluar: string; rentang?: [number, number]; crf?: number; skala?: number; bisu?: boolean; audioSaja?: boolean; concurrency?: number }) {
    const inputProps = o.props ?? {};
    const composition = await this.komposisi(o.id, inputProps);
    fs.mkdirSync(path.dirname(o.keluar), { recursive: true });
    const t = Date.now();
    let terakhir = -1;
    await this.ulangi(path.basename(o.keluar), () => renderMedia({
      ...this.umum(),
      composition,
      inputProps,
      codec: o.audioSaja ? "wav" : "h264",
      outputLocation: o.keluar,
      frameRange: o.rentang ?? null,
      crf: o.audioSaja ? undefined : (o.crf ?? 18),
      scale: o.skala ?? 1,
      muted: o.bisu ?? false,
      concurrency: o.concurrency ?? KONFIG.concurrency ?? 2,
      timeoutInMilliseconds: 300000,
      onProgress: ({ progress }) => {
        const p = Math.floor(progress * 100);
        if (p !== terakhir && p % 5 === 0) process.stdout.write(`\r  ${path.basename(o.keluar)}: ${p}%`);
        terakhir = p;
      },
    }));
    console.log(`  (${lama(t)})`);
  }

  async tutup() {
    try {
      await this.browser.close({ silent: true });
    } catch {
      /* abaikan */
    }
    try {
      fs.rmSync(this.serveUrl, { recursive: true, force: true });
    } catch {
      /* abaikan */
    }
  }
}

/** buka perender, jalankan kerja, lalu selalu tutup (bundle dihapus walau gagal) */
export const denganPerender = async <T>(o: { publicDir?: string; gl?: string }, kerja: (p: Perender) => Promise<T>) => {
  const p = await Perender.buka(o);
  try {
    return await kerja(p);
  } catch (e) {
    await p.tutup();
    return gagal(`Render gagal: ${(e as Error).message}`);
  } finally {
    await p.tutup();
  }
};
