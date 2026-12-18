// Generate styled keyframes for keyplan slots that are missing or rejected (GPT Image 2.6 Flare via kie.ai).
//   node keygen.mjs <take.json> <keysDir> [--only K03_f0072,K05_f0116] [--sheet path] [--anchor path]
// Per slot it sends: [previs mock frame, look anchor, character sheet] + head/shot/crowd/style/tail prompt blocks.
//   shot   = slot.shot (written by the QC agent: what the finished frame must show) || slot.why
//   anchor = slot.anchor || the nearest APPROVED keyframe in time || take.style_anchor (relative to the take folder)
//   sheet  = --sheet || take.character_sheet (relative to the take folder)
// After generation the slot status becomes "generated"; only the QC agent may set "approved" / "rejected".
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const [takePath, keysDir] = args;
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const only = opt('--only') ? opt('--only').split(',') : null;
const take = JSON.parse(fs.readFileSync(takePath, 'utf8'));
const takeDir = path.dirname(path.resolve(takePath));
const K = path.resolve(keysDir);
const planPath = path.join(K, 'keyplan.json');
const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
const ST = path.join(import.meta.dirname, 'style');
const block = f => fs.readFileSync(path.join(ST, f), 'utf8').trim();
const sheet = path.resolve(opt('--sheet') || path.join(takeDir, take.character_sheet || ''));
if (!fs.existsSync(sheet)) throw new Error('character sheet not found: ' + sheet + ' (set take.character_sheet or --sheet)');
const defAnchor = opt('--anchor') ? path.resolve(opt('--anchor')) : take.style_anchor ? path.join(takeDir, take.style_anchor) : null;

const todo = plan.filter(s => (only ? only.includes(s.id) : ['missing', 'rejected'].includes(s.status)));
if (!todo.length) { console.log('nothing to generate'); process.exit(0); }
const jobs = [];
for (const s of todo) {
  let anchor = s.anchor ? path.resolve(K, s.anchor) : null;
  if (!anchor) {
    const ok = plan.filter(o => o.status === 'approved' && o.id !== s.id && fs.existsSync(path.join(K, o.key)))
      .sort((a, b) => Math.abs(a.t - s.t) - Math.abs(b.t - s.t));
    anchor = ok.length ? path.join(K, ok[0].key) : defAnchor;
  }
  if (!anchor || !fs.existsSync(anchor)) throw new Error(`no look anchor for ${s.id}: approve one keyframe first or set take.style_anchor`);
  const prompt = [block('head.txt'), 'SHOT: ' + (s.shot || s.why), block('crowd.txt'), block('style.txt'), s.fix ? 'FIX FROM LAST TRY: ' + s.fix : '', block('tail.txt')].filter(Boolean).join('\n\n');
  const job = { model: 'gpt-image-2-6/flare-image-to-image', out: s.key,
    input: { prompt, input_urls: ['file:' + path.join(K, s.mock), 'file:' + anchor, 'file:' + sheet], aspect_ratio: '9:16', resolution: '2K', quality: 'high' } };
  const jf = path.join(K, 'jobs', `${s.id}.json`);
  fs.mkdirSync(path.dirname(jf), { recursive: true });
  // job file lives in jobs/, so make the output land in keysDir
  job.out = path.join('..', s.key);
  job.input.input_urls = job.input.input_urls.map(u => 'file:' + path.relative(path.dirname(jf), u.slice(5)));
  fs.writeFileSync(jf, JSON.stringify(job, null, 2));
  jobs.push(jf);
  if (fs.existsSync(path.join(K, s.key))) { // keep the previous try for comparison
    const bak = path.join(K, 'tries'); fs.mkdirSync(bak, { recursive: true });
    fs.renameSync(path.join(K, s.key), path.join(bak, `${s.id}_${Date.now()}.png`));
  }
}
const r = spawnSync('node', [path.join(import.meta.dirname, 'kie.mjs'), 'run', ...jobs], { stdio: 'inherit' });
for (const s of todo) if (fs.existsSync(path.join(K, s.key))) { s.status = 'generated'; delete s.fix; }
fs.writeFileSync(planPath, JSON.stringify(plan, null, 2));
// review sheet: mock above key for each generated slot
const done = todo.filter(s => fs.existsSync(path.join(K, s.key)));
if (done.length) {
  const inp = [], f = [];
  done.forEach((s, i) => { inp.push('-i', path.join(K, s.mock), '-i', path.join(K, s.key)); f.push(`[${2 * i}]scale=216:384[m${i}];[${2 * i + 1}]scale=216:384[k${i}];[m${i}][k${i}]vstack[c${i}]`); });
  const cols = done.map((_, i) => `[c${i}]`).join('');
  spawnSync('ffmpeg', ['-y', '-v', 'error', ...inp, '-filter_complex', f.join(';') + (done.length > 1 ? `;${cols}hstack=${done.length}` : `;[c0]null`), path.join(K, '_review_generated.png')], { stdio: 'inherit' });
  console.log('review sheet: ' + path.join(K, '_review_generated.png'));
}
process.exit(r.status || 0);
