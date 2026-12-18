import { Config } from "@remotion/cli/config";
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
Config.setConcurrency(6);
if (!process.env.AUDIO_ONLY) Config.setCrf(16);
Config.setBrowserExecutable("C:/Program Files/Google/Chrome/Application/chrome.exe");
Config.setOffthreadVideoCacheSizeInBytes(512 * 1024 * 1024);
