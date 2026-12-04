// Komposisi satu video Robotawi: tiap adegan = satu kanvas 3D (dibangun saat adegan mulai), transisi antar-adegan,
// dan audio. Gambar SAMA untuk semua bahasa (jadwal dikunci ke suara English); prop `bahasa` hanya mengganti
// dialog yang diputar. `audioSaja` = layar hitam + audio lengkap (untuk render track bahasa yang cepat).
// Media dibaca dari public dir (= out/NNN/media, diatur skrip npm): suara/<bahasa>.json + mp3, sfx/, musik/, tersedia.json.
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import { BAHASA_INDUK, FPS, type DataSuara, type DataVideo, type Kualitas, type MediaTersedia, type Transisi } from "../mesin/tipe";
import { hitungJadwal, type Jadwal } from "../mesin/jadwal";
import { Dunia } from "../mesin/dunia";
import { Kamera } from "../mesin/kamera";
import { OTOMATIS, kumpulkanDengung, kumpulkanMusik, kumpulkanSfx, kumpulkanSuasana, petaBicara } from "../mesin/sfx";
import { Kanvas } from "./Kanvas";
import { buatPanggung } from "./Panggung";

export type PropsVideo = {
  idVideo: string;
  data: DataVideo;
  /** bahasa dialog yang diputar (bawaan "en") */
  bahasa?: string;
  kualitas: Kualitas;
  garis?: boolean;
  audioSaja?: boolean;
  bisu?: boolean;
  /** diisi calculateMetadata dari public dir */
  suara?: DataSuara;
  suaraDialog?: DataSuara;
  media?: MediaTersedia;
  /** alamat dasar media untuk pemutar web; kosong = staticFile */
  alamatMedia?: string;
};

const berkas = (p: string, alamat?: string) => (alamat ? `${alamat.replace(/\/$/, "")}/${p}` : staticFile(p));

const ambilJson = async <T,>(nama: string): Promise<T | undefined> => {
  try {
    const r = await fetch(staticFile(nama));
    return r.ok ? ((await r.json()) as T) : undefined;
  } catch {
    return undefined;
  }
};

/** muat suara EN (jadwal), suara bahasa dialog, dan daftar media yang tersedia; hitung panjang video */
export const muatMedia: CalculateMetadataFunction<PropsVideo> = async ({ props }) => {
  const suara = await ambilJson<DataSuara>(`suara/${BAHASA_INDUK}.json`);
  const bahasa = props.bahasa ?? BAHASA_INDUK;
  const suaraDialog = bahasa === BAHASA_INDUK ? suara : await ambilJson<DataSuara>(`suara/${bahasa}.json`);
  const media = await ambilJson<MediaTersedia>("tersedia.json");
  return { durationInFrames: hitungJadwal(props.data, suara).total, props: { ...props, suara, suaraDialog, media } };
};

export const transisiAdegan = (data: DataVideo, a: number): Transisi =>
  data.adegan[a].transisi ?? (a === 0 ? "pudar" : data.adegan[a - 1].latar !== data.adegan[a].latar ? "pudar" : "potong");

/** tutup layar (0..1) dan warnanya pada frame f: pudar/gelap lewat hitam, kedip lewat putih */
const tutupPada = (data: DataVideo, j: Jadwal, f: number) => {
  let hitam = 0, putih = 0;
  j.adegan.forEach((ja, a) => {
    const t = transisiAdegan(data, a);
    const B = ja.mulai;
    const [keluar, masuk] = t === "gelap" ? [16, 18] : t === "pudar" ? (a === 0 ? [0, 14] : [8, 10]) : [0, 0];
    if (keluar && f >= B - keluar && f < B) hitam = Math.max(hitam, 1 - (B - f) / keluar);
    if (masuk && f >= B && f < B + masuk) hitam = Math.max(hitam, 1 - (f - B) / masuk);
    if (t === "kedip" && Math.abs(f - B) < 5) putih = Math.max(putih, 1 - Math.abs(f - B) / 5);
  });
  // akhir video memudar
  if (f > j.total - 16) hitam = Math.max(hitam, (f - (j.total - 16)) / 16);
  return { hitam, putih };
};

const AdeganVideo: React.FC<{ a: number; dunia: Dunia; kamera: Kamera; kualitas: Kualitas; garis: boolean; mulai: number }> = ({ a, dunia, kamera, kualitas, garis, mulai }) => {
  const f = useCurrentFrame() + mulai;
  const { width, height } = useVideoConfig();
  const buat = useMemo(() => buatPanggung({ dunia, kamera, a, kualitas }), [dunia, kamera, a, kualitas]);
  return <Kanvas lebar={width} tinggi={height} kualitas={kualitas} garis={garis} buat={buat} kunci={`${a}|${kualitas}|${garis}`} f={f} />;
};

const Tutup: React.FC<{ data: DataVideo; jadwal: Jadwal }> = ({ data, jadwal }) => {
  const f = useCurrentFrame();
  const { hitam, putih } = tutupPada(data, jadwal, f);
  return (
    <>
      {hitam > 0 && <AbsoluteFill style={{ background: "#000", opacity: hitam }} />}
      {putih > 0 && <AbsoluteFill style={{ background: "#fff", opacity: putih }} />}
    </>
  );
};

export const RenderVideo: React.FC<PropsVideo> = (p) => {
  const jadwal = useMemo(() => hitungJadwal(p.data, p.suara), [p.data, p.suara]);
  const dunia = useMemo(() => new Dunia(p.data, jadwal, p.suara), [p.data, jadwal, p.suara]);
  const kamera = useMemo(() => new Kamera(dunia, p.data.format), [dunia, p.data.format]);
  const garis = !!p.garis;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {!p.audioSaja &&
        jadwal.adegan.map((ja, a) => (
          <Sequence key={`v${a}`} from={ja.mulai} durationInFrames={ja.panjang} layout="none">
            <AdeganVideo a={a} dunia={dunia} kamera={kamera} kualitas={p.kualitas} garis={garis} mulai={ja.mulai} />
          </Sequence>
        ))}
      {!p.audioSaja && <Tutup data={p.data} jadwal={jadwal} />}
      {!p.bisu && <AudioVideo {...p} jadwal={jadwal} />}
    </AbsoluteFill>
  );
};

/** semua audio: dialog (bahasa terpilih), SFX, dengung, suasana, musik dengan ducking di bawah dialog */
const AudioVideo: React.FC<PropsVideo & { jadwal: Jadwal }> = ({ data, jadwal, suara, suaraDialog, media, alamatMedia }) => {
  const sfx = useMemo(() => kumpulkanSfx(data, jadwal, media), [data, jadwal, media]);
  const dengung = useMemo(() => kumpulkanDengung(data, jadwal, media), [data, jadwal, media]);
  const suasana = useMemo(() => kumpulkanSuasana(data, jadwal, media), [data, jadwal, media]);
  const musik = useMemo(() => kumpulkanMusik(data, jadwal, media), [data, jadwal, media]);
  const bicara = useMemo(() => petaBicara(data, jadwal), [data, jadwal]);
  const bicaraPada = (f: number) => bicara[Math.min(bicara.length - 1, Math.max(0, f))] ?? 0;
  const V = OTOMATIS.volume;
  const dialog = suaraDialog ?? suara;
  return (
    <>
      {jadwal.segmen.map((s) => {
        const sb = dialog?.baris?.[s.kunci];
        if (!sb) return null;
        // dub boleh sedikit lebih panjang dari EN: diputar sampai baris berikutnya mulai
        const n = Math.max(1, s.panjang);
        return (
          <Sequence key={`d${s.kunci}`} from={s.mulai} durationInFrames={n} layout="none">
            <Audio src={berkas(sb.file, alamatMedia)} volume={(f) => V.suara * Math.max(0, Math.min(1, (f + 1) / 2, (n - f) / 2))} />
          </Sequence>
        );
      })}
      {sfx.map((e, i) => {
        const n = Math.max(1, (e.sampai ?? jadwal.total) - e.frame);
        return (
          <Sequence key={`x${i}`} from={e.frame} durationInFrames={n} layout="none">
            <Audio
              src={berkas(`sfx/${e.id}.mp3`, alamatMedia)}
              volume={(f) => e.volume * (1 - (1 - V.sfxSaatBicara) * bicaraPada(e.frame + f)) * (e.sampai ? Math.max(0, Math.min(1, (n - f) / 8)) : 1)}
            />
          </Sequence>
        );
      })}
      {dengung.map((s, i) => (
        <Sequence key={`g${i}`} from={s.dari} durationInFrames={Math.max(1, s.sampai - s.dari)} layout="none">
          <Audio src={berkas(`sfx/${s.id}.mp3`, alamatMedia)} loop volume={(f) => s.volume * (1 - 0.4 * bicaraPada(s.dari + f)) * Math.max(0, Math.min(1, f / 8, (s.sampai - s.dari - f) / 8))} />
        </Sequence>
      ))}
      {suasana.map((s, i) => (
        <Sequence key={`a${i}`} from={s.dari} durationInFrames={Math.max(1, s.sampai - s.dari)} layout="none">
          <Audio
            src={berkas(`sfx/${s.id}.mp3`, alamatMedia)}
            loop
            volume={(f) => {
              const b = bicaraPada(s.dari + f);
              const dasar = V.suasana + (V.suasanaSaatBicara - V.suasana) * b;
              return dasar * s.volume * Math.max(0, Math.min(1, f / 12, (s.sampai - s.dari - f) / 12));
            }}
          />
        </Sequence>
      ))}
      {musik.map((s, i) => (
        <Sequence key={`m${i}`} from={Math.max(0, s.dari - 15)} durationInFrames={Math.max(1, s.sampai - s.dari + 30)} layout="none">
          <Audio
            src={berkas(`musik/${s.id}.mp3`, alamatMedia)}
            loop
            volume={(f) => {
              const fa = Math.max(0, s.dari - 15) + f;
              const b = bicaraPada(fa);
              const dasar = V.musik + (V.musikSaatBicara - V.musik) * b;
              const n = s.sampai - s.dari + 30;
              return (dasar / Math.max(1e-3, V.musik)) * s.volume * Math.max(0, Math.min(1, f / 30, (n - f) / 30));
            }}
          />
        </Sequence>
      ))}
    </>
  );
};

export const panjangVideo = (data: DataVideo, suara?: DataSuara) => hitungJadwal(data, suara).total;
export { FPS };
