import path from "path";
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setConcurrency(4);
Config.setPixelFormat("yuv420p");
Config.setCodec("h264");

// Reuse the app's /public folder so brand SVGs (claude.svg, openai.svg, …)
// are addressable via staticFile("brands/claude.svg").
Config.setPublicDir(path.resolve(process.cwd(), "../public"));
