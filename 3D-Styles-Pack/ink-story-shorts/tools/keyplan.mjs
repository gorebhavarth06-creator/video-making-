// Keyframe coverage for a take. Every camera setup and every camera move must have a styled keyframe before Seedance.
//   node keyplan.mjs plan  <take.json> <keysDir>   -> writes <keysDir>/keyplan.json + copies previs frames to <keysDir>/mock/
//   node keyplan.mjs check <take.json> <keysDir>   -> exit 1 (and lists gaps) unless every slot has an APPROVED keyframe
// Slots (all in frames at 24 fps):
//   LAND  each beat, 3 frames after it lands (the composition the move arrives at)
//   MID   the middle of every camera move >= 0.5 s (in-between compositions are where the previs leaks through)
//   MID2  for moves >= 1.0 s that change the view direction by > 60 deg (orbit, crane, top-down swing): slots at 1/3 and 2/3 instead of one MID
//   HOLD  the middle of any hold longer than 2.5 s
//   EVENT any actor action window given in take.actor (*Start/*End pairs) gets a slot at its midpoint if no other slot is within 0.4 s
// keyplan.json entries: { id, t, frame, kind, why, mock, key, status }  status: missing | generated | approved | rejected
// Keyframe files are expected at <keysDir>/<id>.png; the QC agent sets status after looking at them.
import fs from 'node:fs';
import path from 'node:path';

const [cmd, takePath, keysDir] = process.argv.slice(2);
if (!cmd || !takePath || !keysDir) { console.log('usage: plan|check <take.json> <keysDir>'); process.exit(2); }
const take = JSON.parse(fs.readFileSync(takePath, 'utf8'));
const FPS = take.fps || 24, NF = Math.round(take.duration * FPS);
const previsFrames = path.join(path.dirname(path.resolve(takePath)), 'previs', 'frames');
const planPath = path.join(keysDir, 'keyplan.json');

function dirOf(cam) { const p = cam.pos, l = cam.look; const d = [l[0] - p[0], l[1] - p[1], l[2] - p[2]]; const n = Math.hypot(...d) || 1; return d.map(x => x / n); }
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180 / Math.PI;

function buildSlots() {
  const s = [];
  const B = take.beats;
  B.forEach((b, i) => {
    s.push({ t: Math.min(take.duration - 1 / FPS, b.t + 3 / FPS), kind: 'LAND', why: `beat ${i} lands: ${b.comp || b.text}` });
    if (b.move_in) {
      const a = b.move_in.start, e = b.t, dur = e - a;
      const turn = angle(dirOf(B[i - 1].cam), dirOf(b.cam));
      if (dur >= 1.0 && (turn > 60 || b.move_in.type === 'ORBIT')) {
        s.push({ t: a + dur / 3, kind: 'MID2', why: `${b.move_in.type} 1/3 (turn ${turn.toFixed(0)} deg) into beat ${i}` });
        s.push({ t: a + 2 * dur / 3, kind: 'MID2', why: `${b.move_in.type} 2/3 (turn ${turn.toFixed(0)} deg) into beat ${i}` });
      } else if (dur >= 0.5) s.push({ t: a + dur / 2, kind: 'MID', why: `${b.move_in.type} midpoint into beat ${i}` });
    }
    const holdEnd = B[i + 1] ? B[i + 1].move_in.start : take.duration;
    if (holdEnd - b.t > 2.5) s.push({ t: (b.t + holdEnd) / 2, kind: 'HOLD', why: `long hold on beat ${i}` });
  });
  const act = take.actor || {};
  for (const k of Object.keys(act)) if (k.endsWith('Start')) {
    const base = k.slice(0, -5), end = act[base + 'End'];
    if (end == null) continue;
    const m = (act[k] + end) / 2;
    if (!s.some(x => Math.abs(x.t - m) < 0.4)) s.push({ t: m, kind: 'EVENT', why: `actor action "${base}" ${act[k]}-${end}s` });
  }
  s.sort((a, b) => a.t - b.t);
  return s.map((x, i) => {
    const frame = Math.max(0, Math.min(NF - 1, Math.round(x.t * FPS)));
    return { id: `K${String(i + 1).padStart(2, '0')}_f${String(frame).padStart(4, '0')}`, t: +(frame / FPS).toFixed(3), frame, kind: x.kind, why: x.why };
  });
}

if (cmd === 'plan') {
  fs.mkdirSync(path.join(keysDir, 'mock'), { recursive: true });
  const old = fs.existsSync(planPath) ? JSON.parse(fs.readFileSync(planPath, 'utf8')) : [];
  const slots = buildSlots().map(s => {
    const src = path.join(previsFrames, `f${String(s.frame).padStart(4, '0')}.png`);
    if (!fs.existsSync(src)) throw new Error(`previs frame missing: ${src} (render the full previs first)`);
    const mock = path.join('mock', `m_${String(s.frame).padStart(4, '0')}.png`);
    fs.copyFileSync(src, path.join(keysDir, mock));
    const prev = old.find(o => o.frame === s.frame);
    const key = `${s.id}.png`;
    const status = prev && prev.status !== 'missing' && fs.existsSync(path.join(keysDir, key)) ? prev.status : (fs.existsSync(path.join(keysDir, key)) ? 'generated' : 'missing');
    return { ...s, mock, key, status };
  });
  fs.writeFileSync(planPath, JSON.stringify(slots, null, 2));
  console.log(`${slots.length} keyframe slots for ${take.id} (${take.duration}s):`);
  for (const s of slots) console.log(`  ${s.id}  t=${s.t.toFixed(2)}s  ${s.kind.padEnd(5)} ${s.status.padEnd(9)} ${s.why}`);
} else if (cmd === 'check') {
  if (!fs.existsSync(planPath)) { console.log('FAIL: no keyplan.json, run plan first'); process.exit(1); }
  const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
  const fresh = buildSlots();
  const stale = fresh.length !== plan.length || fresh.some((f, i) => f.frame !== plan[i].frame);
  const gaps = plan.filter(s => s.status !== 'approved' || !fs.existsSync(path.join(keysDir, s.key)));
  if (stale) console.log('FAIL: take.json changed since the plan was made: run plan again');
  for (const g of gaps) console.log(`FAIL: ${g.id} t=${g.t}s ${g.kind} status=${g.status}  (${g.why})`);
  if (stale || gaps.length) process.exit(1);
  console.log(`PASS: all ${plan.length} keyframe slots approved`);
  // the Seedance reference list, in time order (max 30 images on 2.5, keep the character sheet last)
  console.log(JSON.stringify(plan.map(s => ({ file: s.key, t: s.t }))));
} else { console.log('unknown command'); process.exit(2); }
