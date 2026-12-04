// Titik masuk Remotion: kartu pustaka (robot, latar), uji mesin, semua video (dari video/daftar.ts), dan thumbnail.
import React from "react";
import { Composition } from "remotion";
import { KartuRobot, selRobot } from "../pustaka/pratinjau/KartuRobot";
import { KartuLatar, LEBAR_KARTU, TINGGI_KARTU, selLatar } from "../pustaka/pratinjau/KartuLatar";
import { KartuProperti, selProperti } from "../pustaka/pratinjau/KartuProperti";
import { RenderVideo, muatMedia, panjangVideo, type PropsVideo } from "../pustaka/panggung/RenderVideo";
import { FPS, UKURAN, UKURAN_DRAF, type DataVideo } from "../pustaka/mesin/tipe";
import contoh from "../pustaka/pratinjau/contoh-adegan.json";

const dataContoh = contoh as unknown as DataVideo;

export const Root: React.FC = () => (
  <>
    <Composition
      id="KartuRobot"
      component={KartuRobot}
      durationInFrames={selRobot("tawi").length}
      fps={30}
      width={480}
      height={480}
      defaultProps={{ robot: "tawi", gaya: "flat" as "flat" | "garis", kualitas: "final" as const, ukuran: 480 }}
      calculateMetadata={({ props }) => ({ durationInFrames: selRobot(props.robot).length, width: props.ukuran, height: props.ukuran })}
    />
    <Composition
      id="KartuLatar"
      component={KartuLatar}
      durationInFrames={selLatar().length}
      fps={30}
      width={LEBAR_KARTU}
      height={TINGGI_KARTU}
      defaultProps={{ latar: "depot", kualitas: "final" as const, garis: false }}
    />
    <Composition
      id="KartuProperti"
      component={KartuProperti}
      durationInFrames={selProperti().length}
      fps={30}
      width={360}
      height={360}
      defaultProps={{ kualitas: "final" as const, ukuran: 360 }}
      calculateMetadata={({ props }) => ({ width: props.ukuran, height: props.ukuran })}
    />
    {/* uji mesin: data contoh di pustaka/pratinjau/contoh-adegan.json (draf kecil dan final) */}
    <Composition
      id="UjiMesin"
      component={RenderVideo}
      durationInFrames={panjangVideo(dataContoh)}
      fps={FPS}
      width={UKURAN_DRAF.lebar.w}
      height={UKURAN_DRAF.lebar.h}
      defaultProps={{ idVideo: "uji", data: dataContoh, kualitas: "draf" } as PropsVideo}
      calculateMetadata={muatMedia}
    />
    <Composition
      id="UjiMesinFinal"
      component={RenderVideo}
      durationInFrames={panjangVideo(dataContoh)}
      fps={FPS}
      width={UKURAN.lebar.w}
      height={UKURAN.lebar.h}
      defaultProps={{ idVideo: "uji", data: dataContoh, kualitas: "final" } as PropsVideo}
      calculateMetadata={muatMedia}
    />
  </>
);
