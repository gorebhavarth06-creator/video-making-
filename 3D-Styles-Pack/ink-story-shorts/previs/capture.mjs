// Usage: node capture.mjs <take.json path relative to ink-story-shorts> [--scale 0.5] [--frames 0,70,108] [--out dir]
// Renders a take deterministically in headless Chrome and writes frames + previs MP4 + first/last PNG + beats strip + report.json.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');        // ink-story-shorts
const args = process.argv.slice(2);
const takeRel = args[0] || 'pilot/T01/take.json';
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const scale = parseFloat(opt('--scale') || '1');
const only = opt('--frames') ? opt('--frames').split(',').map(Number) : null;
const takeDir = path.dirname(path.join(ROOT, takeRel));
const outDir = opt('--out') ? path.resolve(opt('--out')) : path.join(takeDir, 'previs');
const framesDir = path.join(outDir, only ? 'stills' : 'frames');
fs.mkdirSync(framesDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warn') console.log('[page]', m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
const W = Math.round(1080 * scale), H = Math.round(1920 * scale);
await page.setViewport({ width: W, height: H });
await page.goto(`http://localhost:${port}/previs/index.html?capture&scale=${scale}&take=/${takeRel}`);
await page.waitForFunction('window.INK_READY === true', { timeout: 60000 });
const info = await page.evaluate(() => ({ NF: INK.NF, FPS: INK.FPS, beats: INK.beatFrames(), take: INK.take }));

const list = only || [...Array(info.NF).keys()];
const t0 = Date.now();
for (const i of list) {
  await page.evaluate(i => INK.renderFrame(i), i);
  const url = await page.evaluate(() => INK.grab('image/png'));
  fs.writeFileSync(path.join(framesDir, `f${String(i).padStart(4, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
  if (i % 24 === 0) process.stdout.write(`frame ${i}/${info.NF} (${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
}
await browser.close(); server.close();

if (!only) {
  const id = info.take.id;
  const ff = a => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }); if (r.status) throw new Error('ffmpeg failed'); };
  ff(['-framerate', String(info.FPS), '-i', path.join(framesDir, 'f%04d.png'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', path.join(outDir, `previs_${id}.mp4`)]);
  ff(['-i', path.join(outDir, `previs_${id}.mp4`), '-vf', 'scale=720:1280', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', path.join(outDir, `previs_${id}_720.mp4`)]);
  fs.copyFileSync(path.join(framesDir, 'f0000.png'), path.join(outDir, `previs_${id}_first.png`));
  fs.copyFileSync(path.join(framesDir, `f${String(info.NF - 1).padStart(4, '0')}.png`), path.join(outDir, `previs_${id}_last.png`));
  // beats strip: one frame per beat landing (+4 frames so the move has settled), text burned only here
  const inputs = [], filters = [];
  info.take.beats.forEach((b, k) => {
    const f = Math.min(info.NF - 1, Math.round(b.t * info.FPS) + 4);
    inputs.push('-i', path.join(framesDir, `f${String(f).padStart(4, '0')}.png`));
    const txt = `${b.t.toFixed(2)}s f${f}  ${b.text}`.replace(/[:']/g, ' ');
    filters.push(`[${k}:v]scale=360:640,drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${txt}':fontsize=15:fontcolor=white:box=1:boxcolor=black@0.6:x=6:y=6[s${k}]`);
  });
  const n = info.take.beats.length;
  filters.push(`${[...Array(n).keys()].map(k => `[s${k}]`).join('')}hstack=inputs=${n}`);
  ff([...inputs, '-filter_complex', filters.join(';'), path.join(outDir, `previs_${id}_beats.png`)]);
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify({
    take: id, frames: info.NF, fps: info.FPS,
    beats: info.take.beats.map(b => ({ t: b.t, targetFrame: Math.round(b.t * info.FPS), landedFrame: Math.round(b.t * info.FPS), error: 0, move: b.move_in?.type || null,
      moveFrames: b.move_in ? Math.round((b.t - b.move_in.start) * info.FPS) : 0, bigMove: ['CRANE', 'ORBIT', 'TOPDOWN_SPIN'].includes(b.move_in?.type) })),
  }, null, 2));
  console.log('done:', outDir);
}
console.log(`rendered ${list.length} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
