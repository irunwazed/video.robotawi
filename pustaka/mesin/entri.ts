// Entri video untuk Root (dari video/daftar.ts yang dibuat otomatis oleh `npm run daftar`).
import type { DataThumbnail, DataVideo } from "./tipe";

export type EntriVideo = {
  /** nama folder, mis. "001-the-falling-star" */
  id: string;
  data: DataVideo;
  thumbnail?: DataThumbnail;
};

/** id komposisi final: "001-judul" -> "v001" */
export const idKomposisi = (idFolder: string) => `v${idFolder.slice(0, 3)}`;
/** id komposisi pratinjau kecil (draf 640x360 / 360x640): "p001" */
export const idPratinjau = (idFolder: string) => `p${idFolder.slice(0, 3)}`;
/** id still thumbnail: t001-16x9, t001-9x16, t001-pilihan */
export const idThumbnail = (idFolder: string, jenis: "16x9" | "9x16" | "pilihan") => `t${idFolder.slice(0, 3)}-${jenis}`;
