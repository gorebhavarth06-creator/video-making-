// node sheet.mjs <stillsDir> <out.png> [cols=5] [w=270]  -> contact sheet of f*.png with frame labels
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const [dir, out, cols = 5, w = 270] = process.argv.slice(2);
const files = fs.readdirSync(dir).filter(f => /^f\d+\.png$/.test(f)).sort();
const h = Math.round(w * 16 / 9), C = +cols, rows = Math.ceil(files.length / C);
const inp = [], fc = [];
files.forEach((f, k) => { inp.push('-i', path.join(dir, f)); fc.push(`[${k}:v]scale=${w}:${h},drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${f.slice(1, 5)}  ${(parseInt(f.slice(1, 5)) / 24).toFixed(2)}s':fontsize=14:fontcolor=white:box=1:boxcolor=black@0.6:x=4:y=4[s${k}]`); });
for (let k = files.length; k < rows * C; k++) { inp.push('-f', 'lavfi', '-i', `color=black:s=${w}x${h}:d=1`); fc.push(`[${k}:v]null[s${k}]`); }
const rowL = [];
for (let r = 0; r < rows; r++) { fc.push(`${[...Array(C).keys()].map(c => `[s${r * C + c}]`).join('')}hstack=inputs=${C}[r${r}]`); rowL.push(`[r${r}]`); }
fc.push(rows > 1 ? `${rowL.join('')}vstack=inputs=${rows}` : `[r0]null`);
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...inp, '-filter_complex', fc.join(';'), '-frames:v', '1', out], { stdio: 'inherit' });
process.exit(r.status);
