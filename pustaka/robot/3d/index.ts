// Pembangun 3D tiap robot (id dari pustaka/robot/index.ts -> fungsi pembangun rig three.js).
// Robot yang belum punya bentuk 3D memakai badan sementara (polos.ts) di panggung.
import type { RigRobot } from "./bagian";
import { buatTawi } from "./tawi";
import { buatSema } from "./sema";
import { buatPip } from "./pip";
import { buatSprout } from "./sprout";
import { buatGrit } from "./grit";
import { buatBow } from "./bow";
import { buatWarden } from "./warden";
import { buatKraa } from "./kraa";

const PEMBANGUN: Record<string, () => RigRobot> = {
  tawi: buatTawi,
  sema: buatSema,
  pip: buatPip,
  sprout: buatSprout,
  grit: buatGrit,
  bow: buatBow,
  warden: buatWarden,
  kraa: buatKraa,
};

export const buatRig = (id: string): RigRobot => {
  const f = PEMBANGUN[id];
  if (!f) throw new Error(`Bentuk 3D robot "${id}" belum ada (pustaka/robot/3d/${id}.ts)`);
  return f();
};
export const adaRig = (id: string) => id in PEMBANGUN;
export type { RigRobot } from "./bagian";
