// kie.ai client (Nano Banana Pro, Seedance 2.x ...). Key from ink-story-shorts/.env (KIE_API_KEY), never printed.
// CLI:
//   node kie.mjs credits
//   node kie.mjs upload <file>                -> prints a temporary URL (valid 24 h; cached in uploads.json)
//   node kie.mjs run <job.json> [more.json…]  -> uploads local inputs, creates tasks in parallel, polls, downloads
//   node kie.mjs get <taskId> [out]
// job.json: { "model": "...", "out": "file.png|mp4" (relative to job file), "input": { ... } }
//   Any string value in input (or inside input arrays) starting with "file:" is a local path (relative to the job file)
//   and is uploaded and replaced by its URL.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const KEY = (fs.readFileSync(path.join(ROOT, '.env'), 'utf8').match(/^\s*KIE_API_KEY\s*=\s*"?([^"\r\n]+)"?/m) || [])[1]?.trim();
if (!KEY) throw new Error('KIE_API_KEY missing in ink-story-shorts/.env');
const API = 'https://api.kie.ai';
const UP = 'https://kieai.redpandaai.co';
const CACHE = path.join(ROOT, 'tools', 'uploads.json');
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
const H = { Authorization: `Bearer ${KEY}` };

async function call(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { ...H, ...(opts.json ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) },
    body: opts.json ? JSON.stringify(opts.json) : opts.body });
  const txt = await r.text();
  let j; try { j = JSON.parse(txt); } catch { throw new Error(`${url} -> HTTP ${r.status}: ${txt.slice(0, 400)}`); }
  if (j.code !== 200) throw new Error(`${url} -> code ${j.code}: ${j.msg || txt.slice(0, 400)}`);
  return j.data;
}

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
export async function upload(file) {
  const abs = path.resolve(file); const st = fs.statSync(abs);
  const k = abs + '|' + st.mtimeMs;
  if (cache[k] && Date.now() - cache[k].t < 20 * 3600e3) return cache[k].url;
  const fd = new FormData();
  fd.append('file', new Blob([fs.readFileSync(abs)], { type: MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream' }), path.basename(abs));
  fd.append('uploadPath', 'ink-story-shorts');
  fd.append('fileName', `${Date.now()}_${path.basename(abs).replace(/[^\w.-]/g, '_')}`);
  const d = await call(`${UP}/api/file-stream-upload`, { method: 'POST', body: fd });
  cache[k] = { url: d.downloadUrl, t: Date.now() };
  fs.writeFileSync(CACHE, JSON.stringify(cache, null, 2));
  return d.downloadUrl;
}

async function resolveFiles(v, base) {
  if (typeof v === 'string' && v.startsWith('file:')) return upload(path.resolve(base, v.slice(5)));
  if (Array.isArray(v)) return Promise.all(v.map(x => resolveFiles(x, base)));
  if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) o[k] = await resolveFiles(x, base); return o; }
  return v;
}

export async function poll(taskId, label = '') {
  const t0 = Date.now(); let wait = 4000, last = '';
  for (;;) {
    const d = await call(`${API}/api/v1/jobs/recordInfo?taskId=${taskId}`);
    if (d.state === 'success' || d.state === 'fail') return d;
    if (d.state !== last) { console.log(`  [${label}] ${d.state} ${((Date.now() - t0) / 1000).toFixed(0)}s`); last = d.state; }
    if (Date.now() - t0 > 40 * 60e3) throw new Error('poll timeout ' + taskId);
    await new Promise(r => setTimeout(r, wait)); wait = Math.min(wait * 1.25, 20000);
  }
}

async function download(url, out) {
  const r = await fetch(url); if (!r.ok) throw new Error('download ' + r.status);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(await r.arrayBuffer())); return out;
}

export async function runJob(jobFile) {
  const job = JSON.parse(fs.readFileSync(jobFile, 'utf8'));
  const base = path.dirname(path.resolve(jobFile));
  const label = path.basename(jobFile, '.json');
  const input = await resolveFiles(job.input, base);
  const { taskId } = await call(`${API}/api/v1/jobs/createTask`, { method: 'POST', json: { model: job.model, input } });
  console.log(`  [${label}] task ${taskId} (${job.model})`);
  const d = await poll(taskId, label);
  const meta = { taskId, model: job.model, input, state: d.state, failCode: d.failCode, failMsg: d.failMsg, costTime: d.costTime, creditsConsumed: d.creditsConsumed };
  if (d.state === 'fail') { console.log(`  [${label}] FAILED ${d.failCode} ${d.failMsg}`); fs.writeFileSync(path.resolve(base, job.out) + '.task.json', JSON.stringify(meta, null, 2)); return meta; }
  const res = JSON.parse(d.resultJson || '{}');
  const urls = res.resultUrls || [];
  const outs = [];
  for (let i = 0; i < urls.length; i++) {
    const o = path.resolve(base, i === 0 ? job.out : job.out.replace(/(\.\w+)$/, `_${i}$1`));
    outs.push(await download(urls[i], o));
  }
  meta.outputs = outs; meta.resultUrls = urls;
  fs.writeFileSync(outs[0] + '.task.json', JSON.stringify(meta, null, 2));
  console.log(`  [${label}] saved ${outs.map(o => path.basename(o)).join(', ')}  (${d.creditsConsumed} credits, ${d.costTime}s)`);
  return meta;
}

const [cmd, ...rest] = process.argv.slice(2);
try {
  if (cmd === 'credits') console.log('credits:', await call(`${API}/api/v1/chat/credit`));
  else if (cmd === 'upload') console.log(await upload(rest[0]));
  else if (cmd === 'run') { const r = await Promise.allSettled(rest.map(runJob)); r.forEach((x, i) => { if (x.status === 'rejected') console.log(`  [${rest[i]}] ERROR ${x.reason.message}`); }); }
  else if (cmd === 'get') { const d = await call(`${API}/api/v1/jobs/recordInfo?taskId=${rest[0]}`); console.log(JSON.stringify({ ...d, param: undefined }, null, 2)); if (rest[1] && d.resultJson) console.log(await download(JSON.parse(d.resultJson).resultUrls[0], rest[1])); }
  else console.log('usage: credits | upload <file> | run <job.json…> | get <taskId> [out]');
} catch (e) { console.error(e.message); process.exit(1); }
