import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync, renameSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "public/video/gola-assembly-scrub.mp4");
const out = join(root, "public/video");
const cache = join(root, "node_modules/.cache/gola-assembly.json");
const require = createRequire(import.meta.url);
const platform = process.platform + "-" + process.arch;
let ffmpeg = process.env.FFMPEG_PATH;
if (!ffmpeg) {
  try {
    const pkg = require.resolve("@ffmpeg-installer/" + platform + "/package.json");
    ffmpeg = join(dirname(pkg), process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
  } catch {
    ffmpeg = "ffmpeg"; // Other platforms can use an installed FFmpeg executable.
  }
}

const outputs = [
  ["assembly-desktop-v1.mp4", ["-an", "-vf", "scale=1440:-2", "-c:v", "libx264", "-preset", "fast", "-crf", "23", "-g", "4", "-keyint_min", "4", "-sc_threshold", "0", "-bf", "0", "-pix_fmt", "yuv420p", "-threads", "2", "-movflags", "+faststart"]],
  ["assembly-mobile-v1.mp4", ["-an", "-vf", "crop=606:1076,scale=540:960", "-c:v", "libx264", "-preset", "fast", "-crf", "24", "-g", "6", "-keyint_min", "6", "-sc_threshold", "0", "-bf", "0", "-pix_fmt", "yuv420p", "-threads", "2", "-movflags", "+faststart"]],
  ["assembly-first-v1.webp", ["-frames:v", "1", "-vf", "scale=1440:-2", "-c:v", "libwebp", "-quality", "83"]],
  ["assembly-last-v1.webp", ["-ss", "10", "-frames:v", "1", "-vf", "scale=1440:-2", "-c:v", "libwebp", "-quality", "83"]]
];

const key = createHash("sha256").update(readFileSync(source)).update(readFileSync(fileURLToPath(import.meta.url))).digest("hex");
try {
  const previous = JSON.parse(readFileSync(cache, "utf8"));
  if (previous.key === key && outputs.every(([name]) => existsSync(join(out, name)) && statSync(join(out, name)).size === previous.sizes[name])) {
    console.log("Assembly media already generated.");
    process.exit(0);
  }
} catch { /* Missing cache is expected on a clean build. */ }

mkdirSync(out, { recursive: true });
const sizes = {};
for (const [name, options] of outputs) {
  const final = join(out, name);
  const temp = join(out, ".tmp-" + name);
  const result = spawnSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", source, ...options, temp], { stdio: "inherit", timeout: 180000 });
  if (result.error || result.status !== 0 || !existsSync(temp) || statSync(temp).size === 0) {
    rmSync(temp, { force: true });
    throw new Error("Cannot generate " + name + ". Install FFmpeg or set FFMPEG_PATH. " + (result.error?.message || "Exit " + result.status));
  }
  rmSync(final, { force: true });
  renameSync(temp, final);
  sizes[name] = statSync(final).size;
  console.log(name + ": " + (sizes[name] / 1000000).toFixed(2) + " MB");
}
mkdirSync(dirname(cache), { recursive: true });
writeFileSync(cache, JSON.stringify({ key, sizes }, null, 2));
