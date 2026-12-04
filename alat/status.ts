// Lihat/ubah status langkah sebuah video.
// Pakai: npm run status            (semua video)
//        npm run status -- 001     (satu video, rinci per bahasa)
//        npm run status -- 001 naskah selesai
import { LANGKAH, Proyek, bacaProyek, cariVideo, daftarFolderVideo, gagal, ubahStatus } from "./_bersama";
import path from "path";
import { DIR_VIDEO } from "./_bersama";

const [arg, langkah, nilai] = process.argv.slice(2);
const SAH = ["belum", "kasar", "selesai", "basi", "lewati", "sebagian"];

const tampil = (id: string, rinci = false) => {
  const p = bacaProyek(path.join(DIR_VIDEO, id));
  const s = LANGKAH.map((k) => `${k}:${p.status[k] ?? "-"}`).join("  ");
  console.log(`${id.padEnd(40)} ${p.format.padEnd(6)} ${s}`);
  if (rinci) {
    for (const b of p.bahasa ?? []) {
      const x = p.perBahasa?.[b] ?? {};
      console.log(`  ${b.padEnd(7)} terjemah:${x.terjemah ?? "belum"}  suara:${x.suara ?? "belum"}  srt:${x.srt ?? "belum"}  audio:${x.audio ?? "belum"}  metadata:${x.metadata ?? "belum"}`);
    }
    if (p.dari) console.log(`  turunan dari ${p.dari.video} adegan ${p.dari.adegan.join(",") || "semua"}`);
    if (p.kunci) console.log(`  timeline dikunci ${p.kunci.tanggal} (${p.kunci.jadwal})`);
  }
};

if (!arg) {
  const semua = daftarFolderVideo();
  if (!semua.length) console.log('Belum ada video. Buat dengan: npm run video-baru -- "Judul kerja"');
  semua.forEach((id) => tampil(id));
} else {
  const { id, dir } = cariVideo(arg);
  if (langkah) {
    if (!LANGKAH.includes(langkah as keyof Proyek["status"])) gagal(`Langkah harus salah satu dari: ${LANGKAH.join(", ")}`);
    if (nilai && !SAH.includes(nilai)) gagal(`Nilai harus salah satu dari: ${SAH.join(", ")}`);
    ubahStatus(dir, langkah as keyof Proyek["status"], (nilai ?? "selesai") as Proyek["status"]["naskah"]);
  }
  tampil(id, true);
}
