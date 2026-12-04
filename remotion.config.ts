import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// WebGL di Chrome headless + GPU AMD terintegrasi: "angle" sudah terbukti jalan (proyek part1).
// Cadangan bila gambar hitam: "swangle" (lambat, tanpa GPU).
Config.setChromiumOpenGlRenderer("angle");
Config.setConcurrency(2);
