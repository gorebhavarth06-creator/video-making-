// Minimal ElevenLabs Image & Video (Flows) client. Key is read from video-creator/.env (never printed).
// CLI:
//   node el.mjs upload <file>                         -> prints asset_id (cached in assets.json by file path+mtime)
//   node el.mjs image <job.json>                      -> creates image generation, polls, downloads to job.out
//   node el.mjs video <job.json>                      -> same for video
//   node el.mjs get <image|video> <generation_id> [out]
// job.json: { "model_id": "...", "prompt": "...", "out": "path.png", "refs": ["file1.png", ...], ...extra body fields }
//   "refs" are local files, uploaded as assets and passed as reference_images / images (per model), see buildBody.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ENV = 'D:/B-Documents/claude brain/video-creator/.env';
const KEY = (fs.readFileSync(ENV, 'utf8').match(/^\s*ELEVENLABS_API_KEY\s*=\s*"?([^"\r\n]+)"?/m) || [])[1];
if (!KEY) throw new Error('ELEVENLABS_API_KEY not found in .env');
const BASE = 'https://api.elevenlabs.io';
const CACHE = path.join(ROOT, 'tools', 'assets.json');
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};

async function api(method, p, body, isForm) {
  const headers = { 'xi-api-key': KEY };
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const r = await fetch(BASE + p, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined });
  const txt = await r.text();
  let j; try { j = JSON.parse(txt); } catch { j = { raw: txt }; }
  if (!r.ok) { const e = new Error(`${method} ${p} -> ${r.status}: ${txt.slice(0, 800)}`); e.status = r.status; e.body = j; throw e; }
  return j;
}

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
export async function upload(file) {
  const abs = path.resolve(file);
  const st = fs.statSync(abs);
  const k = abs + '|' + st.mtimeMs;
  if (cache[k]) return cache[k];
  const fd = new FormData();
  fd.append('asset', new Blob([fs.readFileSync(abs)], { type: MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream' }), path.basename(abs));
  fd.append('name', path.basename(abs));
  const j = await api('POST', '/v1/assets', fd, true);
  cache[k] = j.asset_id;
  fs.writeFileSync(CACHE, JSON.stringify(cache, null, 2));
  return j.asset_id;
}
const assetRef = id => ({ type: 'asset', asset_id: id });

export async function poll(kind, id, { every = kind === 'video' ? 10000 : 3000, max = 1800000 } = {}) {
  const t0 = Date.now(); let wait = every;
  for (;;) {
    const g = await api('GET', `/v1/flows/${kind}/${id}`);
    if (g.status === 'completed' || g.status === 'failed') return g;
    if (Date.now() - t0 > max) throw new Error('poll timeout ' + id);
    process.stdout.write(`  ${g.status} ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
    await new Promise(r => setTimeout(r, wait));
    wait = Math.min(wait * 1.3, kind === 'video' ? 45000 : 10000);
  }
}

export async function download(url, out) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('download ' + r.status);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  return out;
}

// Upload local files referenced in the job and substitute asset refs.
// Supported job keys holding file paths: refs (-> reference_images for image models), images/videos/audios (seedance),
// start_frame/end_frame (single file).
async function buildBody(kind, job) {
  const body = { ...job }; delete body.out; delete body.refs; delete body.note;
  // default: inline base64 (works without the Pro-only assets API); set "useAssets": true to upload instead
  const up = async f => {
    const abs = path.resolve(job.base || ROOT, f);
    if (job.useAssets) return assetRef(await upload(abs));
    return { type: 'inline_base64', content_base64: fs.readFileSync(abs).toString('base64'), mime_type: MIME[path.extname(abs).toLowerCase()] };
  };
  delete body.useAssets; delete body.refField;
  delete body.base;
  if (job.refs) body[job.refField || 'images'] = await Promise.all(job.refs.map(up));
  for (const k of ['images', 'videos', 'audios']) if (Array.isArray(job[k])) body[k] = await Promise.all(job[k].map(x => typeof x === 'string' ? up(x) : x));
  for (const k of ['start_frame', 'end_frame']) if (typeof job[k] === 'string') body[k] = await up(job[k]);
  return body;
}

export async function run(kind, job) {
  const body = await buildBody(kind, job);
  const c = await api('POST', `/v1/flows/${kind}`, body);
  console.log(`${kind} generation ${c.id} (${body.model_id})`);
  const g = await poll(kind, c.id);
  if (g.status === 'failed') { console.log('FAILED', g.failure_reason, g.error_message); return g; }
  const out = path.resolve(job.base || ROOT, job.out);
  await download(g.content_url, out);
  fs.writeFileSync(out + '.gen.json', JSON.stringify({ id: c.id, request: body, result: { ...g, content_url: undefined } }, null, 2));
  console.log('saved', out);
  return g;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1].endsWith('el.mjs')) {
  const [cmd, a, b, c] = process.argv.slice(2);
  try {
    if (cmd === 'upload') console.log(await upload(a));
    else if (cmd === 'image' || cmd === 'video') {
      const job = JSON.parse(fs.readFileSync(a, 'utf8'));
      job.base = job.base || path.dirname(path.resolve(a));
      await run(cmd, job);
    } else if (cmd === 'get') {
      const g = await api('GET', `/v1/flows/${a}/${b}`);
      console.log(JSON.stringify({ ...g, content_url: g.content_url ? '(signed url)' : undefined }, null, 2));
      if (c && g.content_url) console.log('saved', await download(g.content_url, c));
    } else console.log('usage: see header');
  } catch (e) { console.error(e.message); process.exit(1); }
}
