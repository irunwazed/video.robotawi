// Lembar pustaka untuk dicek mata: semua sudut/mode/ekspresi robot, wajah LED semua robot, (nanti) latar.
//   npm run pustaka -- robot tawi              → out/_pustaka/robot-tawi-flat.png dan -garis.png
//   npm run pustaka -- robot tawi --gaya flat  (hanya satu gaya)   --ukuran 360 (sel lebih kecil, lebih cepat)
//   npm run pustaka -- robot semua             (semua robot yang sudah punya model 3D)
//   npm run pustaka -- latar depot             → out/_pustaka/latar-depot.png (5 pandangan x siang/senja/malam + pin titik)
//   npm run pustaka -- latar semua [--garis] [--draf]
//   npm run pustaka -- properti                → out/_pustaka/properti.png (semua benda KATALOG, padam/menyala)
//   npm run pustaka -- led                     → out/_pustaka/led-wajah.png (tanpa WebGL, instan)
//   npm run pustaka -- sama tawi               → uji determinisme: frame yang sama dirender 2× dalam urutan berbeda harus identik
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { AKAR, DIR_OUT, gagal, jalankan, keluaran, maju } from "./_bersama";
import { denganPerender } from "./_remotion";
import { ROBOT, cariRobot, adaRobot } from "../pustaka/robot";
import { LATAR, adaLatar } from "../pustaka/latar";
import { DAFTAR_EKSPRESI, DAFTAR_SIMBOL, gambarSimbol, gambarWajah, type BentukWajah, type OpsiWajah } from "../pustaka/mesin/led";

const DIR = path.join(DIR_OUT, "_pustaka");
const args = process.argv.slice(2);
const opsi = (k: string, d?: string) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : d;
};
const [perintah, sasaran] = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));

const punyaModel = (id: string) => fs.existsSync(path.join(AKAR, "pustaka", "robot", "3d", `${id}.ts`));

/** rangkai gambar sel (urut) jadi satu lembar dengan ffmpeg tile */
const rangkai = (sel: string[], keluar: string, kolom?: number) => {
  if (!sel.length) gagal("Tidak ada sel untuk dirangkai.");
  const dir = path.dirname(sel[0]);
  sel.forEach((f, i) => fs.renameSync(f, path.join(dir, `kotak-${String(i).padStart(3, "0")}.jpeg`)));
  const kol = kolom ?? Math.ceil(Math.sqrt(sel.length));
  const bar = Math.ceil(sel.length / kol);
  jalankan(
    `ffmpeg -y -loglevel error -start_number 0 -i "${maju(dir)}/kotak-%03d.jpeg" -vf "tile=${kol}x${bar}:padding=6:margin=6:color=white" -frames:v 1 "${maju(keluar)}"`,
    keluar,
  );
};

const lembarRobot = async (ids: string[], gaya: ("flat" | "garis")[], ukuran: number, draf: boolean) => {
  await denganPerender({}, async (p) => {
    for (const id of ids)
      for (const g of gaya) {
        const tmp = path.join(DIR, "_sel", `${id}-${g}`);
        const sel = await p.bingkai({
          id: "KartuRobot",
          props: { robot: id, gaya: g, kualitas: draf ? "draf" : "final", ukuran },
          dir: tmp,
          label: `${id} ${g}`,
        });
        const keluar = path.join(DIR, `robot-${id}-${g}.png`);
        rangkai(sel, keluar);
        fs.rmSync(tmp, { recursive: true, force: true });
        console.log(`  ✓ ${path.relative(AKAR, keluar)} (${sel.length} sel)`);
      }
  });
};

const punyaSet = (id: string) => fs.existsSync(path.join(AKAR, "pustaka", "latar", "3d", `${id}.ts`));

const lembarLatar = async (ids: string[], garis: boolean, draf: boolean) => {
  await denganPerender({}, async (p) => {
    for (const id of ids) {
      const tmp = path.join(DIR, "_sel", `latar-${id}`);
      const sel = await p.bingkai({ id: "KartuLatar", props: { latar: id, kualitas: draf ? "draf" : "final", garis }, dir: tmp, label: `latar ${id}` });
      const keluar = path.join(DIR, `latar-${id}${garis ? "-garis" : ""}.png`);
      rangkai(sel, keluar, 5);
      fs.rmSync(tmp, { recursive: true, force: true });
      console.log(`  ✓ ${path.relative(AKAR, keluar)} (${sel.length} sel)`);
    }
  });
};

const lembarProperti = async (ukuran: number) => {
  await denganPerender({}, async (p) => {
    const tmp = path.join(DIR, "_sel", "properti");
    const sel = await p.bingkai({ id: "KartuProperti", props: { kualitas: "final", ukuran }, dir: tmp, label: "properti" });
    const keluar = path.join(DIR, "properti.png");
    rangkai(sel, keluar, 6);
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(`  ✓ ${path.relative(AKAR, keluar)} (${sel.length} sel)`);
  });
};

/** uji determinisme: frame A,B,C dirender urut lalu terbalik (tab dan riwayat berbeda) → hash harus sama */
const ujiSama = async (id: string) => {
  const frames = [3, 9, 17];
  const hash = (f: string) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 16);
  await denganPerender({}, async (p) => {
    const props = { robot: id, gaya: "flat", kualitas: "final", ukuran: 320 };
    const a = await p.bingkai({ id: "KartuRobot", props, dir: path.join(DIR, "_sel", "sama-a"), frames, concurrency: 1, label: "urut" });
    const b = await p.bingkai({ id: "KartuRobot", props, dir: path.join(DIR, "_sel", "sama-b"), frames: [...frames].reverse(), concurrency: 3, label: "acak" });
    let beda = 0;
    a.forEach((f, i) => {
      const ha = hash(f), hb = hash(b[i]);
      console.log(`  frame ${frames[i]}: ${ha} ${ha === hb ? "=" : "≠"} ${hb}`);
      if (ha !== hb) beda++;
    });
    fs.rmSync(path.join(DIR, "_sel"), { recursive: true, force: true });
    if (beda) gagal(`${beda} frame berbeda: ada keadaan yang bocor antar-frame (cari animasi yang tidak murni dari frame).`);
    console.log("  ✓ deterministik");
  });
};

// ---------- lembar wajah LED (murni, tanpa WebGL): PPM → ffmpeg (label dengan drawtext) ----------
const hex = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

const lembarLED = () => {
  const robot = ROBOT.filter((r) => r.wajah);
  const kolomSel: { label: string; o: OpsiWajah }[] = [
    ...DAFTAR_EKSPRESI.map((e) => ({ label: e, o: { ekspresi: e, t: 0.8 } as OpsiWajah })),
    { label: "bicara 0.3", o: { ekspresi: "netral", bicara: 0.3, t: 0.8 } },
    { label: "bicara 0.7", o: { ekspresi: "netral", bicara: 0.7, t: 0.8 } },
    { label: "bicara 1", o: { ekspresi: "netral", bicara: 1, t: 0.8 } },
    { label: "senang+bicara", o: { ekspresi: "senang", bicara: 0.7, t: 0.8 } },
    { label: "sedih+bicara", o: { ekspresi: "sedih", bicara: 0.7, t: 0.8 } },
    { label: "kedip", o: { ekspresi: "netral", buka: 0.12, t: 0.8 } },
    { label: "lihat kiri", o: { ekspresi: "netral", lihat: [-1, 0], t: 0.8 } },
  ];
  const SW = 128, SH = 84, GAP = 6, KIRI = 92, ATAS = 26;
  const kol = kolomSel.length;
  const W = KIRI + kol * (SW + GAP) + GAP;
  const H = ATAS + (robot.length + 1) * (SH + GAP) + GAP + 20;
  const buf = Buffer.alloc(W * H * 3);
  const isi = (x0: number, y0: number, w: number, h: number, c: [number, number, number]) => {
    for (let y = Math.max(0, y0); y < Math.min(H, y0 + h); y++)
      for (let x = Math.max(0, x0); x < Math.min(W, x0 + w); x++) {
        const i = (y * W + x) * 3;
        buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
      }
  };
  const titik = (cx: number, cy: number, r: number, c: [number, number, number]) => {
    for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++)
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        const a = Math.max(0, Math.min(1, r + 0.5 - d));
        if (a <= 0) continue;
        const i = (y * W + x) * 3;
        for (let k = 0; k < 3; k++) buf[i + k] = Math.round(buf[i + k] * (1 - a) + c[k] * a);
      }
  };
  /** gambar kisi LED (nilai 0..255) di dalam kotak sel */
  const gambarKisi = (kisi: Uint8Array, k: number, b: number, x0: number, y0: number, warna: [number, number, number], bulat?: boolean) => {
    const pitch = Math.min((SW - 12) / k, (SH - 12) / b);
    const ox = x0 + (SW - pitch * k) / 2, oy = y0 + (SH - pitch * b) / 2;
    for (let j = 0; j < b; j++)
      for (let i = 0; i < k; i++) {
        if (bulat) {
          const ex = (i + 0.5 - k / 2) / (k / 2), ey = (j + 0.5 - b / 2) / (b / 2);
          if (ex * ex + ey * ey > 1.02) continue;
        }
        const v = kisi[j * k + i] / 255;
        const c: [number, number, number] = [0, 1, 2].map((q) => Math.round(24 + (warna[q] - 24) * v)) as [number, number, number];
        titik(ox + (i + 0.5) * pitch, oy + (j + 0.5) * pitch, pitch * 0.36, v > 0.02 ? c : [30, 36, 40]);
      }
  };
  isi(0, 0, W, H, [236, 232, 222]);
  const teks: { t: string; x: number; y: number; besar?: boolean }[] = [];
  kolomSel.forEach((s, c) => teks.push({ t: s.label, x: KIRI + GAP + c * (SW + GAP) + 4, y: 6 }));
  robot.forEach((r, baris) => {
    const y0 = ATAS + GAP + baris * (SH + GAP);
    teks.push({ t: r.nama, x: 8, y: y0 + SH / 2 - 8, besar: true });
    const b = r.wajah as BentukWajah;
    kolomSel.forEach((s, c) => {
      const x0 = KIRI + GAP + c * (SW + GAP);
      isi(x0, y0, SW, SH, [14, 18, 22]);
      gambarKisi(gambarWajah(b, s.o), b.kolom, b.baris, x0, y0, hex(r.warnaLED), b.bulat);
    });
  });
  const yS = ATAS + GAP + robot.length * (SH + GAP);
  teks.push({ t: "simbol", x: 8, y: yS + SH / 2 - 8, besar: true });
  DAFTAR_SIMBOL.forEach((s, c) => {
    const x0 = KIRI + GAP + c * (SW + GAP);
    isi(x0, yS, SW, SH, [14, 18, 22]);
    gambarKisi(gambarSimbol(s, 12), 12, 12, x0, yS, [255, 244, 214]);
    teks.push({ t: s, x: x0 + 4, y: yS + SH + 2 });
  });
  fs.mkdirSync(DIR, { recursive: true });
  const ppm = path.join(DIR, "_led.ppm");
  fs.writeFileSync(ppm, Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`, "ascii"), buf]));
  const keluar = path.join(DIR, "led-wajah.png");
  const font = ["segoeuib.ttf", "arialbd.ttf", "arial.ttf"].map((f) => `C:/Windows/Fonts/${f}`).find((f) => fs.existsSync(f));
  const aman = (s: string) => s.replace(/\\/g, "\\\\\\\\").replace(/'/g, "\u2019").replace(/:/g, "\\:").replace(/%/g, "\\%");
  let ok = false;
  if (font) {
    const skrip = path.join(DIR, "_led-label.txt");
    const ff = font.replace(":", "\\:");
    fs.writeFileSync(
      skrip,
      teks
        .map((t) => `drawtext=fontfile='${ff}':expansion=none:text='${aman(t.t)}':x=${t.x}:y=${t.y}:fontsize=${t.besar ? 15 : 12}:fontcolor=0x2a2a2a`)
        .join(",\n"),
    );
    const r = keluaran(`ffmpeg -y -loglevel error -i "${maju(ppm)}" -/vf "${maju(skrip)}" -frames:v 1 "${maju(keluar)}"`);
    ok = r.kode === 0 && fs.existsSync(keluar);
    if (!ok) console.warn(`  (label gagal, lembar dibuat tanpa label)\n${r.teks.trim()}`);
    fs.rmSync(skrip, { force: true });
  }
  if (!ok) jalankan(`ffmpeg -y -loglevel error -i "${maju(ppm)}" -frames:v 1 "${maju(keluar)}"`, keluar);
  fs.rmSync(ppm, { force: true });
  console.log(`  ✓ ${path.relative(AKAR, keluar)} (${robot.length} robot × ${kolomSel.length} wajah + ${DAFTAR_SIMBOL.length} simbol)`);
};

const main = async () => {
  if (perintah === "robot") {
    const ids = !sasaran || sasaran === "semua" ? ROBOT.map((r) => r.id).filter(punyaModel) : [sasaran];
    for (const id of ids) {
      if (!adaRobot(id)) gagal(`Robot "${id}" tidak ada. Yang ada: ${ROBOT.map((r) => r.id).join(", ")}`);
      if (!punyaModel(id)) gagal(`Robot "${id}" (${cariRobot(id).nama}) belum punya model 3D (pustaka/robot/3d/${id}.ts).`);
    }
    const g = opsi("gaya");
    const gaya: ("flat" | "garis")[] = g === "flat" || g === "garis" ? [g] : ["flat", "garis"];
    await lembarRobot(ids, gaya, Number(opsi("ukuran", "480")), args.includes("--draf"));
  } else if (perintah === "latar") {
    const ids = !sasaran || sasaran === "semua" ? LATAR.map((l) => l.id).filter(punyaSet) : [sasaran];
    for (const id of ids) {
      if (!adaLatar(id)) gagal(`Latar "${id}" tidak ada. Yang ada: ${LATAR.map((l) => l.id).join(", ")}`);
      if (!punyaSet(id)) gagal(`Latar "${id}" belum punya bangunan 3D (pustaka/latar/3d/${id}.ts).`);
    }
    await lembarLatar(ids, args.includes("--garis"), args.includes("--draf"));
  } else if (perintah === "properti") {
    await lembarProperti(Number(opsi("ukuran", "360")));
  } else if (perintah === "led") {
    lembarLED();
  } else if (perintah === "sama") {
    await ujiSama(sasaran ?? "tawi");
  } else {
    gagal("Pakai: npm run pustaka -- robot <id|semua> [--gaya flat|garis] [--ukuran 480] [--draf]  |  latar <id|semua> [--garis] [--draf]  |  properti  |  led  |  sama <id>");
  }
};

main();
