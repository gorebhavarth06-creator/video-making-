import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';
import { startServer } from './server.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');
const FONT_PATH = 'C:/Windows/Fonts/arialbd.ttf';

function resolveBrowserPath() {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe'
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error(`No headless Chrome or Edge executable found. Checked: ${candidates.join(', ')}`);
}

function resolveAssetPath(assetPath, rootAbs, filmDirAbs) {
  if (!assetPath || typeof assetPath !== 'string') return null;
  if (path.isAbsolute(assetPath)) {
    return fs.existsSync(assetPath) ? assetPath : null;
  }
  const rootCand = path.resolve(rootAbs, assetPath);
  if (fs.existsSync(rootCand)) return rootCand;
  const filmCand = path.resolve(filmDirAbs, assetPath);
  if (fs.existsSync(filmCand)) return filmCand;
  return null;
}

function parseArgs(argv) {
  const opts = {
    film: 'films/sample/film.json',
    out: 'out/final.mp4',
    sheet: 'out/contact_sheet.jpg',
    maxFrames: null,
    workers: null
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--film' && argv[i + 1]) opts.film = argv[++i];
    else if (a === '--out' && argv[i + 1]) opts.out = argv[++i];
    else if (a === '--sheet' && argv[i + 1]) opts.sheet = argv[++i];
    else if (a === '--max-frames' && argv[i + 1]) opts.maxFrames = Math.max(1, Number(argv[++i]) || 1);
    else if (a === '--workers' && argv[i + 1]) opts.workers = Math.max(1, Math.min(6, Number(argv[++i]) || 1));
  }
  return opts;
}

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (d) => { stderr += d.toString(); });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve({ stderr });
      else reject(new Error(`ffmpeg exited with code ${code}:\n${stderr}`));
    });
  });
}

async function generateContactSheet({ mp4Path, sheetPath, totalFrames, fps }) {
  fs.mkdirSync(path.dirname(sheetPath), { recursive: true });
  const safeFps = fps || 30;
  const sampleRate = 2; // 1 frame every 0.5s
  const frameStep = Math.max(1, Math.round(safeFps / sampleRate));
  const numSamples = Math.max(1, Math.ceil(totalFrames / frameStep));
  const cols = Math.min(10, Math.max(1, numSamples));
  const rows = Math.max(1, Math.ceil(numSamples / cols));

  const hasFont = fs.existsSync(FONT_PATH);
  const drawTextFilter = hasFont
    ? `,drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='t=%{eif\\:n/2\\:d}.%{eif\\:mod(n\\,2)*5\\:d}s f%{eif\\:n*${frameStep}\\:d}':x=6:y=6:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.65`
    : '';

  const vfWithText = `select='not(mod(n\\,${frameStep}))',setpts=N/FRAME_RATE/TB,scale=180:320${drawTextFilter},tile=${cols}x${rows},format=yuvj420p`;
  try {
    await runFfmpeg([
      '-y',
      '-v', 'error',
      '-i', mp4Path,
      '-vf', vfWithText,
      '-frames:v', '1',
      '-q:v', '3',
      '-strict', 'unofficial',
      sheetPath
    ]);
  } catch {
    const vfSimple = `select='not(mod(n\\,${frameStep}))',setpts=N/FRAME_RATE/TB,scale=180:320,tile=${cols}x${rows},format=yuvj420p`;
    await runFfmpeg([
      '-y',
      '-v', 'error',
      '-i', mp4Path,
      '-vf', vfSimple,
      '-frames:v', '1',
      '-q:v', '3',
      '-strict', 'unofficial',
      sheetPath
    ]);
  }
}

function buildAudioGraph(filmJson, rootAbs, filmDirAbs, videoDurationSec) {
  const inputs = [];
  const filters = [];
  const labels = [];
  let nextInputIdx = 1; // 0 is image2 input

  const voAbs = resolveAssetPath(filmJson.vo, rootAbs, filmDirAbs);
  if (voAbs) {
    const idx = nextInputIdx++;
    inputs.push('-i', voAbs);
    filters.push(`[${idx}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=1.000[avo]`);
    labels.push('[avo]');
  }

  const musicAbs = resolveAssetPath(filmJson.music, rootAbs, filmDirAbs);
  if (musicAbs) {
    const idx = nextInputIdx++;
    inputs.push('-i', musicAbs);
    filters.push(`[${idx}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=0.850[amus]`);
    labels.push('[amus]');
  }

  const shots = Array.isArray(filmJson.shots) ? filmJson.shots : [];
  let sfxCount = 0;
  for (const shot of shots) {
    const sfxList = Array.isArray(shot.sfx) ? shot.sfx : [];
    for (const sfx of sfxList) {
      if (!sfx?.file) continue;
      const trigSec = (Number(shot.t0) || 0) + (Number(sfx.at) || 0);
      if (trigSec < 0 || trigSec >= videoDurationSec) continue;
      const sfxAbs = resolveAssetPath(sfx.file, rootAbs, filmDirAbs);
      if (!sfxAbs) continue;

      const idx = nextInputIdx++;
      inputs.push('-i', sfxAbs);
      const delayMs = Math.max(0, Math.round(trigSec * 1000));
      const gain = Math.max(0, Math.min(2.0, Number.isFinite(sfx.gain) ? sfx.gain : 0.5));
      const lbl = `[asfx${sfxCount++}]`;
      filters.push(`[${idx}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${gain.toFixed(3)},adelay=${delayMs}|${delayMs}${lbl}`);
      labels.push(lbl);
    }
  }

  if (labels.length === 0) {
    return { inputs: [], filterComplex: null, hasAudio: false };
  }

  const durStr = videoDurationSec.toFixed(6);
  const mixStage = labels.length === 1
    ? `${labels[0]}apad,atrim=0:${durStr},loudnorm=I=-14:TP=-3:LRA=7[aout]`
    : `${labels.join('')}amix=inputs=${labels.length}:duration=longest:normalize=0,apad,atrim=0:${durStr},loudnorm=I=-14:TP=-3:LRA=7[aout]`;

  return {
    inputs,
    filterComplex: [...filters, mixStage].join(';'),
    hasAudio: true,
    hasVo: Boolean(voAbs),
    hasMusic: Boolean(musicAbs),
    sfxCount
  };
}

async function launchWorker(executablePath, previewUrl, filmRelUrl, errors) {
  const browser = await puppeteer.launch({
    executablePath,
    headless: true,
    defaultViewport: { width: 1080, height: 1920, deviceScaleFactor: 1 },
    args: [
      '--use-gl=angle',
      '--use-angle=swiftshader-webgl',
      '--enable-webgl',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--no-sandbox'
    ]
  });

  const page = await browser.newPage();
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const locUrl = msg.location()?.url || '';
      if (locUrl.endsWith('/favicon.ico')) return;
      errors.push(`console.error: ${msg.text()} (${locUrl})`);
    }
  });
  page.on('requestfailed', (req) => {
    if (req.url().endsWith('/favicon.ico')) return;
    errors.push(`requestfailed: ${req.url()} (${req.failure()?.errorText || 'failed'})`);
  });

  await page.goto(previewUrl, { waitUntil: 'networkidle0' });
  const meta = await page.evaluate(async (fUrl) => {
    return window.initEngine(fUrl);
  }, filmRelUrl);

  return { browser, page, meta };
}

export async function renderFilmToMp4({
  film = 'films/sample/film.json',
  out = 'out/final.mp4',
  sheet = 'out/contact_sheet.jpg',
  rootDir = DEFAULT_ROOT,
  maxFrames = null,
  workers = null
} = {}) {
  const rootAbs = path.resolve(rootDir);
  const filmAbs = path.isAbsolute(film) ? film : path.resolve(rootAbs, film);
  const filmDirAbs = path.dirname(filmAbs);
  const filmRelUrl = path.relative(rootAbs, filmAbs).replace(/\\/g, '/');
  const outAbs = path.isAbsolute(out) ? out : path.resolve(rootAbs, out);
  const sheetAbs = sheet ? (path.isAbsolute(sheet) ? sheet : path.resolve(rootAbs, sheet)) : null;

  if (!fs.existsSync(filmAbs)) {
    throw new Error(`Film JSON not found: ${filmAbs}`);
  }

  const filmJson = JSON.parse(fs.readFileSync(filmAbs, 'utf8'));
  const fps = filmJson.fps || 30;
  const executablePath = resolveBrowserPath();

  fs.mkdirSync(path.dirname(outAbs), { recursive: true });
  const tmpFramesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stickman-frames-'));

  const srv = await startServer({ rootDir: rootAbs, port: 0 });
  const workerHandles = [];

  try {
    const errors = [];
    const previewUrl = `${srv.url}/preview.html?mode=export&film=${encodeURIComponent(filmRelUrl)}`;

    const firstWorker = await launchWorker(executablePath, previewUrl, filmRelUrl, errors);
    workerHandles.push(firstWorker);

    const totalFrames = maxFrames ? Math.min(firstWorker.meta.totalFrames, maxFrames) : firstWorker.meta.totalFrames;
    if (!totalFrames || totalFrames <= 0) {
      throw new Error(`Invalid totalFrames (${totalFrames}) in ${filmRelUrl}`);
    }

    const workerCount = workers ?? (totalFrames >= 120 ? 4 : 1);
    while (workerHandles.length < workerCount) {
      workerHandles.push(await launchWorker(executablePath, previewUrl, filmRelUrl, errors));
    }

    // Partition [0, totalFrames) into contiguous chunks so each worker caches only its local sets
    let renderedCount = 0;
    const chunkSize = Math.ceil(totalFrames / workerCount);
    const workerTasks = workerHandles.map((worker, wIdx) => {
      const start = wIdx * chunkSize;
      const end = Math.min(totalFrames, start + chunkSize);
      return (async () => {
        for (let idx = start; idx < end; idx++) {
          const dataUrl = await worker.page.evaluate(async (fIdx) => {
            await window.renderFrame(fIdx);
            const canvas = document.getElementById('renderCanvas');
            return canvas.toDataURL('image/png');
          }, idx);

          const commaIdx = dataUrl.indexOf(',');
          const pngBuf = Buffer.from(dataUrl.slice(commaIdx + 1), 'base64');
          const framePath = path.join(tmpFramesDir, `f_${String(idx).padStart(5, '0')}.png`);
          fs.writeFileSync(framePath, pngBuf);

          renderedCount++;
          if (renderedCount === 1 || renderedCount % 100 === 0 || renderedCount === totalFrames) {
            console.log(`Rendered frame ${renderedCount}/${totalFrames}`);
          }
        }
      })();
    });

    await Promise.all(workerTasks);

    if (errors.length > 0) {
      throw new Error(`Browser runtime/WebGL errors detected:\n${errors.join('\n')}`);
    }

    const videoDurationSec = totalFrames / fps;
    const audioGraph = buildAudioGraph(filmJson, rootAbs, filmDirAbs, videoDurationSec);

    const ffmpegArgs = [
      '-y',
      '-v', 'error',
      '-framerate', String(fps),
      '-i', path.join(tmpFramesDir, 'f_%05d.png'),
      ...audioGraph.inputs
    ];

    if (audioGraph.hasAudio) {
      ffmpegArgs.push(
        '-filter_complex', audioGraph.filterComplex,
        '-map', '0:v',
        '-map', '[aout]',
        '-c:v', 'libx264',
        '-profile:v', 'high',
        '-pix_fmt', 'yuv420p',
        '-crf', '16',
        '-r', String(fps),
        '-c:a', 'aac',
        '-b:a', '192k',
        '-t', videoDurationSec.toFixed(6)
      );
    } else {
      ffmpegArgs.push(
        '-c:v', 'libx264',
        '-profile:v', 'high',
        '-pix_fmt', 'yuv420p',
        '-crf', '16',
        '-r', String(fps),
        '-an',
        '-t', videoDurationSec.toFixed(6)
      );
    }

    ffmpegArgs.push(outAbs);
    await runFfmpeg(ffmpegArgs);

    if (sheetAbs) {
      await generateContactSheet({
        mp4Path: outAbs,
        sheetPath: sheetAbs,
        totalFrames,
        fps
      });
    }

    return {
      outPath: outAbs,
      sheetPath: sheetAbs,
      totalFrames,
      fps,
      hasAudio: audioGraph.hasAudio
    };
  } finally {
    for (const w of workerHandles) {
      await w.browser?.close?.().catch(() => {});
    }
    await srv.close();
    fs.rmSync(tmpFramesDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const opts = parseArgs(process.argv.slice(2));
  const result = await renderFilmToMp4(opts);
  console.log(`Render complete: ${result.outPath} (${result.totalFrames} frames @ ${result.fps} fps)`);
  if (result.sheetPath) {
    console.log(`Contact sheet: ${result.sheetPath}`);
  }
}
