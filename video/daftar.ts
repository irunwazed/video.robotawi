// DIBUAT OTOMATIS oleh `npm run daftar` (dipanggil juga oleh video-baru & thumbnail). Jangan diedit manual.
import type { EntriVideo } from "../pustaka/mesin/entri";
import type { DataThumbnail, DataVideo } from "../pustaka/mesin/tipe";
import data000 from "./000-hello-i-m-tawi/2-adegan.json";
import data900 from "./900-uji-mesin/2-adegan.json";
import thumb900 from "./900-uji-mesin/4-thumbnail.json";

export const DAFTAR_VIDEO: EntriVideo[] = [
  { id: "000-hello-i-m-tawi", data: data000 as unknown as DataVideo },
  { id: "900-uji-mesin", data: data900 as unknown as DataVideo, thumbnail: thumb900 as unknown as DataThumbnail },
];
