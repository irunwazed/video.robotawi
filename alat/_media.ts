// Menyiapkan out/NNN/media sebelum pratinjau/render: menyalin SFX & musik pustaka yang file-nya ada
// dan menulis tersedia.json (dibaca muatMedia di RenderVideo). Suara (media/suara) tidak disentuh.
import fs from "fs";
import path from "path";
import type { MediaTersedia } from "../pustaka/mesin/tipe";
import { AKAR, bacaJson, dirOut, tulisJson } from "./_bersama";

type Entri = { volume?: number };

const salin = (asal: string, tujuan: string) => {
  if (!fs.existsSync(tujuan) || fs.statSync(tujuan).size !== fs.statSync(asal).size) fs.copyFileSync(asal, tujuan);
};

export const siapkanMedia = (id: string) => {
  const out = dirOut(id);
  const tersedia: MediaTersedia = { efek: {}, suasana: {}, musik: {} };

  const sfx = bacaJson<{ efek?: Record<string, Entri>; suasana?: Record<string, Entri> }>(path.join(AKAR, "pustaka", "sfx", "daftar.json"), {});
  const dirSfx = path.join(out.media, "sfx");
  fs.mkdirSync(dirSfx, { recursive: true });
  for (const jenis of ["efek", "suasana"] as const)
    for (const [sid, e] of Object.entries(sfx[jenis] ?? {})) {
      const f = path.join(AKAR, "pustaka", "sfx", "audio", `${sid}.mp3`);
      if (!fs.existsSync(f)) continue;
      salin(f, path.join(dirSfx, `${sid}.mp3`));
      tersedia[jenis][sid] = e.volume ?? 1;
    }

  const musik = bacaJson<{ musik?: Record<string, Entri> }>(path.join(AKAR, "pustaka", "musik", "daftar.json"), {});
  const dirMusik = path.join(out.media, "musik");
  fs.mkdirSync(dirMusik, { recursive: true });
  for (const [mid, e] of Object.entries(musik.musik ?? {})) {
    const f = path.join(AKAR, "pustaka", "musik", "audio", `${mid}.mp3`);
    if (!fs.existsSync(f)) continue;
    salin(f, path.join(dirMusik, `${mid}.mp3`));
    tersedia.musik[mid] = e.volume ?? 1;
  }

  tulisJson(path.join(out.media, "tersedia.json"), tersedia);
  return out;
};
