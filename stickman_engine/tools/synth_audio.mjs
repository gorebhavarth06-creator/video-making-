import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mulberry32, hashString } from '../engine/prng.js';
import { clamp } from '../engine/easing.js';
import { retimeFilmToWords, formatScriptMarkdown } from './build_film.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_ROOT = path.resolve(__dirname, '..');

const SAMPLE_RATE = 44100;

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

function writeWav16Mono(filePath, floatSamples, sampleRate = SAMPLE_RATE) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const n = floatSamples.length;
  const dataBytes = n * 2;
  const buf = Buffer.alloc(44 + dataBytes);

  buf.write('RIFF', 0, 4, 'ascii');
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8, 4, 'ascii');
  buf.write('fmt ', 12, 4, 'ascii');
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36, 4, 'ascii');
  buf.writeUInt32LE(dataBytes, 40);

  for (let i = 0; i < n; i++) {
    const s = clamp(floatSamples[i], -1, 1);
    const val = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
    buf.writeInt16LE(val, 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

function readWav16MonoAsFloat(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 44) throw new Error(`Invalid WAV file (too small): ${filePath}`);
  let pos = 12;
  let sampleRate = SAMPLE_RATE;
  let channels = 1;
  let bitsPerSample = 16;
  let dataOffset = -1;
  let dataSize = 0;

  while (pos + 8 <= buf.length) {
    const id = buf.toString('ascii', pos, pos + 4);
    const size = buf.readUInt32LE(pos + 4);
    if (id === 'fmt ') {
      channels = buf.readUInt16LE(pos + 10);
      sampleRate = buf.readUInt32LE(pos + 12);
      bitsPerSample = buf.readUInt16LE(pos + 22);
    } else if (id === 'data') {
      dataOffset = pos + 8;
      dataSize = Math.min(size, buf.length - dataOffset);
      break;
    }
    pos += 8 + size + (size % 2);
  }
  if (dataOffset < 0 || bitsPerSample !== 16) {
    throw new Error(`Unsupported WAV format in ${filePath} (bits=${bitsPerSample})`);
  }
  const frameCount = Math.floor(dataSize / (2 * channels));
  const out = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    let acc = 0;
    for (let ch = 0; ch < channels; ch++) {
      acc += buf.readInt16LE(dataOffset + (i * channels + ch) * 2) / 32768;
    }
    out[i] = acc / channels;
  }
  return { samples: out, sampleRate };
}

function padSamplesToLength(samples, targetLength) {
  const out = new Float32Array(targetLength);
  const copyLen = Math.min(samples.length, targetLength);
  out.set(samples.subarray(0, copyLen), 0);
  return out;
}

function resolveOutPath(p, rootDir, filmDir) {
  if (!p) return null;
  if (path.isAbsolute(p)) return p;
  if (filmDir && !p.startsWith('films/') && !p.startsWith('films\\') && !p.startsWith('out/') && !p.startsWith('out\\')) {
    return path.resolve(filmDir, p);
  }
  return path.resolve(rootDir, p);
}

function normWord(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Aligns original display words (preserving punctuation & emphasis flags)
 * onto spoken WordBoundary timestamps returned by Microsoft TTS.
 */
function alignDisplayWordsToTts(displayWords, ttsWords) {
  const n = displayWords.length;
  const m = ttsWords.length;
  if (n === 0 || m === 0) return displayWords;

  const out = new Array(n);
  let j = 0;

  for (let i = 0; i < n; i++) {
    const dw = displayWords[i];
    const target = normWord(dw.w);

    if (!target || j >= m) {
      const prevT1 = i > 0 ? out[i - 1].t1 : 0;
      out[i] = {
        w: dw.w,
        t0: round3(prevT1 + 0.02),
        t1: round3(prevT1 + 0.22),
        emphasis: Boolean(dw.emphasis)
      };
      continue;
    }

    // Direct or multi-token concatenation match (e.g. "Hall's" -> "hall" + "s")
    let matched = false;
    let concat = '';
    for (let k = j; k < Math.min(m, j + 4); k++) {
      concat += normWord(ttsWords[k].text);
      if (concat === target) {
        out[i] = {
          w: dw.w,
          t0: round3(ttsWords[j].t0),
          t1: round3(ttsWords[k].t1),
          emphasis: Boolean(dw.emphasis)
        };
        j = k + 1;
        matched = true;
        break;
      }
      if (concat.length > target.length + 2) break;
    }

    if (!matched) {
      // Lookahead up to 3 tokens in case TTS inserted/split an earlier token
      let foundAt = -1;
      for (let k = j + 1; k < Math.min(m, j + 4); k++) {
        if (normWord(ttsWords[k].text) === target) {
          foundAt = k;
          break;
        }
      }
      if (foundAt >= 0) {
        out[i] = {
          w: dw.w,
          t0: round3(ttsWords[foundAt].t0),
          t1: round3(ttsWords[foundAt].t1),
          emphasis: Boolean(dw.emphasis)
        };
        j = foundAt + 1;
      } else {
        out[i] = {
          w: dw.w,
          t0: round3(ttsWords[j].t0),
          t1: round3(ttsWords[j].t1),
          emphasis: Boolean(dw.emphasis)
        };
        j++;
      }
    }
  }

  // Enforce strict monotonicity (t0[i] >= t0[i-1], t1 > t0)
  for (let i = 0; i < n; i++) {
    if (i > 0 && out[i].t0 < out[i - 1].t0) {
      out[i].t0 = round3(out[i - 1].t0 + 0.01);
    }
    if (out[i].t1 <= out[i].t0) {
      out[i].t1 = round3(out[i].t0 + 0.08);
    }
  }

  return out;
}

export function buildTtsSegmentsForFilm(filmJson, { voice = 'en-US-BrianNeural', rate = '-4%' } = {}) {
  if (Array.isArray(filmJson.ttsSegments) && filmJson.ttsSegments.length > 0) {
    return filmJson.ttsSegments;
  }
  const words = Array.isArray(filmJson.words) ? filmJson.words : [];
  const shots = Array.isArray(filmJson.shots) ? filmJson.shots : [];
  if (words.length === 0) return [];

  // Map each word index to its shot & optional speaking character
  const wordMeta = new Array(words.length);
  let sCursor = 0;
  const shotWordIndices = shots.map(() => []);

  for (let wi = 0; wi < words.length; wi++) {
    const w = words[wi];
    while (sCursor < shots.length - 1 && w.t0 >= shots[sCursor].t1 - 1e-4) {
      sCursor++;
    }
    shotWordIndices[sCursor].push(wi);
    wordMeta[wi] = {
      shotIdx: sCursor,
      beat: shots[sCursor]?.beat ?? 1,
      speaker: 'narrator'
    };
  }

  for (let si = 0; si < shots.length; si++) {
    const shot = shots[si];
    const indices = shotWordIndices[si];
    if (!shot || indices.length === 0) continue;
    for (const actor of shot.actors || []) {
      if (Array.isArray(actor.speakingWordRange)) {
        const lo = Math.max(0, Number(actor.speakingWordRange[0]) || 0);
        const hi = Math.min(indices.length - 1, Number(actor.speakingWordRange[1]) ?? (indices.length - 1));
        for (let k = lo; k <= hi; k++) {
          wordMeta[indices[k]].speaker = actor.id;
        }
      } else if (actor.speaking) {
        for (const wi of indices) {
          wordMeta[wi].speaker = actor.id;
        }
      }
    }
  }

  // Extend a character quote across a shot boundary until sentence punctuation if it began mid-sentence
  let activeQuoteSpeaker = null;
  for (let wi = 0; wi < words.length; wi++) {
    const wm = wordMeta[wi];
    const txt = String(words[wi].w || '');
    if (wm.speaker !== 'narrator') {
      activeQuoteSpeaker = wm.speaker;
    } else if (activeQuoteSpeaker) {
      wm.speaker = activeQuoteSpeaker;
    }
    if (/[.!?]$/.test(txt)) {
      activeQuoteSpeaker = null;
    }
  }

  const CHARACTER_VOICES = {
    pip: { voice: 'en-US-ChristopherNeural', rate: '+4%', pitch: '+4Hz', volume: '+4%' },
    mira: { voice: 'en-US-AriaNeural', rate: '+1%', pitch: '+2Hz', volume: '+3%' },
    chief: { voice: 'en-US-GuyNeural', rate: '-2%', pitch: '-3Hz', volume: '+3%' },
    bart: { voice: 'en-US-EricNeural', rate: '+2%', pitch: '+0Hz', volume: '+0%' }
  };

  const narratorProsodyFor = (beat, text, isLast) => {
    if (isLast || beat === 8) {
      return { voice, rate: '-2%', pitch: '-1Hz', volume: '+4%', pauseAfterMs: isLast ? 0 : 280 };
    }
    if (beat === 1) {
      return { voice, rate: '+2%', pitch: '+2Hz', volume: '+4%', pauseAfterMs: 280 };
    }
    if (beat === 2) {
      if (/^never\s+lift/i.test(text)) {
        return { voice, rate: '-4%', pitch: '-3Hz', volume: '+2%', pauseAfterMs: 280 };
      }
      return { voice, rate: '+0%', pitch: '+0Hz', volume: '+0%', pauseAfterMs: 140 };
    }
    if (beat === 3) {
      return { voice, rate: '+2%', pitch: '+0Hz', volume: '+0%', pauseAfterMs: 140 };
    }
    if (beat === 4) {
      return { voice, rate: '+3%', pitch: '+1Hz', volume: '+0%', pauseAfterMs: 280 };
    }
    if (beat === 5) {
      if (text.endsWith('!')) {
        return { voice, rate: '+6%', pitch: '+4Hz', volume: '+6%', pauseAfterMs: 220 };
      }
      return { voice, rate: '+4%', pitch: '+2Hz', volume: '+2%', pauseAfterMs: 300 };
    }
    if (beat === 6) {
      return { voice, rate: '+0%', pitch: '+2Hz', volume: '+2%', pauseAfterMs: 280 };
    }
    if (beat === 7) {
      if (text.endsWith(':')) {
        return { voice, rate: '-2%', pitch: '+1Hz', volume: '+2%', pauseAfterMs: 140 };
      }
      if (/^warm\s+/i.test(text) || /^heat\s+/i.test(text)) {
        return { voice, rate: '+3%', pitch: '+2Hz', volume: '+2%', pauseAfterMs: 300 };
      }
      return { voice, rate: '+1%', pitch: '+0Hz', volume: '+0%', pauseAfterMs: 150 };
    }
    return { voice, rate, pitch: '+0Hz', volume: '+0%', pauseAfterMs: 240 };
  };

  // Partition words into continuous natural segments
  const groups = [];
  let cur = [];

  for (let wi = 0; wi < words.length; wi++) {
    const w = words[wi];
    const wm = wordMeta[wi];
    const txt = String(w.w || '').trim();

    if (cur.length > 0) {
      const prevIdx = cur[cur.length - 1];
      const prevMeta = wordMeta[prevIdx];
      const prevTxt = String(words[prevIdx].w || '').trim();

      const speakerChanged = wm.speaker !== prevMeta.speaker;
      const endedSentenceOrColon = /[.!?:]$/.test(prevTxt);
      const beatBoundaryClause = wm.beat !== prevMeta.beat && /[,;—]$/.test(prevTxt);
      const longClauseBreak = /,$/.test(prevTxt) && (
        (cur.length >= 12 && wm.beat === 2 && /^never$/i.test(txt)) ||
        (cur.length >= 16 && wm.beat === 7 && /^(warm|heat)$/i.test(txt))
      );

      if (speakerChanged || endedSentenceOrColon || beatBoundaryClause || longClauseBreak) {
        groups.push(cur);
        cur = [];
      }
    }
    cur.push(wi);
  }
  if (cur.length > 0) {
    groups.push(cur);
  }

  return groups.map((indices, idx) => {
    const firstMeta = wordMeta[indices[0]];
    const text = indices
      .map((wi) => String(words[wi].w || '').replace(/—/g, ', '))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    const isLast = idx === groups.length - 1;
    const charSpec = firstMeta.speaker !== 'narrator' ? CHARACTER_VOICES[firstMeta.speaker] : null;
    if (charSpec) {
      return {
        id: `seg_${String(idx + 1).padStart(2, '0')}_b${firstMeta.beat}_${firstMeta.speaker}`,
        text,
        voice: charSpec.voice,
        rate: charSpec.rate,
        pitch: charSpec.pitch,
        volume: charSpec.volume,
        pauseAfterMs: isLast ? 0 : 280
      };
    }
    const prosody = narratorProsodyFor(firstMeta.beat, text, isLast);
    return {
      id: `seg_${String(idx + 1).padStart(2, '0')}_b${firstMeta.beat}_narr`,
      text,
      voice: prosody.voice,
      rate: prosody.rate,
      pitch: prosody.pitch,
      volume: prosody.volume,
      pauseAfterMs: prosody.pauseAfterMs
    };
  });
}

function runMsTts(filmJson, outWavPath, { rootDir, engine = 'auto', voice = 'en-US-BrianNeural', rate = '-4%' }) {
  const words = Array.isArray(filmJson.words) ? filmJson.words : [];
  const narration = words
    .map((w) => String(w.w || '').replace(/—/g, ', '))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stickman-mstts-'));
  try {
    const metaPath = path.join(tmpDir, 'tts_meta.json');
    const pyScript = path.resolve(rootDir, 'tools/ms_tts.py');

    let pyArgs;
    if (engine === 'sapi') {
      const txtPath = path.join(tmpDir, 'narration.txt');
      fs.writeFileSync(txtPath, narration, 'utf8');
      pyArgs = [
        pyScript,
        '--text-file', txtPath,
        '--out', outWavPath,
        '--meta', metaPath,
        '--engine', 'sapi',
        '--voice', voice,
        `--rate=${rate}`
      ];
    } else {
      const segments = buildTtsSegmentsForFilm(filmJson, { voice, rate });
      const segPath = path.join(tmpDir, 'segments.json');
      fs.writeFileSync(segPath, JSON.stringify(segments, null, 2), 'utf8');
      pyArgs = [
        pyScript,
        '--segments-json', segPath,
        '--out', outWavPath,
        '--meta', metaPath,
        '--engine', engine,
        '--voice', voice,
        `--rate=${rate}`
      ];
    }

    const proc = spawnSync(
      'python',
      pyArgs,
      { encoding: 'utf8', windowsHide: true }
    );
    if (proc.error) throw proc.error;
    if (proc.status !== 0) {
      throw new Error(`ms_tts.py exited with code ${proc.status}:\n${proc.stderr || proc.stdout}`);
    }
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    return meta;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function synthVoiceOver(filmJson, totalSamples) {
  const out = new Float32Array(totalSamples);
  const words = Array.isArray(filmJson.words) ? filmJson.words : [];
  const baseSeed = (filmJson.seed !== undefined && filmJson.seed !== null) ? (Number(filmJson.seed) >>> 0) : 1337;

  for (let wi = 0; wi < words.length; wi++) {
    const w = words[wi];
    const startIdx = clamp(Math.round((w.t0 || 0) * SAMPLE_RATE), 0, totalSamples - 1);
    const endIdx = clamp(Math.round((w.t1 || (w.t0 + 0.2)) * SAMPLE_RATE), startIdx + 1, totalSamples);
    const len = endIdx - startIdx;
    if (len < 16) continue;

    const wSeed = (baseSeed ^ hashString(`vo:${wi}:${w.w}`)) >>> 0;
    const rng = mulberry32(wSeed);

    const isEmph = Boolean(w.emphasis);
    const baseF0 = (isEmph ? 172 : 142) + (rng() - 0.5) * 24;
    const endF0 = baseF0 * (/[?]$/.test(w.w) ? 1.16 : /[.,!]$/.test(w.w) ? 0.88 : 0.96);

    const lower = String(w.w || '').toLowerCase();
    let f1 = 540;
    let f2 = 1480;
    if (lower.includes('a')) { f1 = 720; f2 = 1180; }
    else if (lower.includes('e') || lower.includes('i')) { f1 = 420; f2 = 2050; }
    else if (lower.includes('o') || lower.includes('u')) { f1 = 460; f2 = 920; }

    const syllables = Math.max(1, Math.min(3, Math.ceil(lower.replace(/[^a-z]/g, '').length / 4)));
    const amp = isEmph ? 0.36 : 0.27;
    let phase0 = 0;
    let phase1 = 0;
    let phase2 = 0;

    for (let j = 0; j < len; j++) {
      const u = j / len;
      const envFade = Math.min(1, j / (0.012 * SAMPLE_RATE)) * Math.min(1, (len - 1 - j) / (0.018 * SAMPLE_RATE));
      const sylMod = 0.65 + 0.35 * Math.sin(u * syllables * Math.PI);
      const f0 = baseF0 + (endF0 - baseF0) * u;

      phase0 += (2 * Math.PI * f0) / SAMPLE_RATE;
      phase1 += (2 * Math.PI * f1) / SAMPLE_RATE;
      phase2 += (2 * Math.PI * f2) / SAMPLE_RATE;

      const glottal = 0.55 * Math.sin(phase0) + 0.28 * Math.sin(phase0 * 2) + 0.14 * Math.sin(phase0 * 3);
      const formant1 = 0.42 * Math.sin(phase1) * (0.5 + 0.5 * Math.sin(phase0));
      const formant2 = 0.20 * Math.sin(phase2) * (0.5 + 0.5 * Math.sin(phase0));
      const cons = j < 0.022 * SAMPLE_RATE ? (rng() * 2 - 1) * 0.14 * (1 - j / (0.022 * SAMPLE_RATE)) : 0;

      out[startIdx + j] += (glottal * 0.55 + formant1 + formant2 + cons) * envFade * sylMod * amp;
    }
  }

  return out;
}

function synthMusicBed(filmJson, totalSamples) {
  const out = new Float32Array(totalSamples);
  const words = Array.isArray(filmJson.words) ? filmJson.words : [];
  const shots = Array.isArray(filmJson.shots) ? filmJson.shots : [];
  const baseSeed = (filmJson.seed !== undefined && filmJson.seed !== null) ? (Number(filmJson.seed) >>> 0) : 1337;
  const seed = (baseSeed ^ 0x4D555349) >>> 0;
  const rng = mulberry32(seed);

  const swellRanges = [];
  for (const s of shots) {
    if (s.beat === 6 || s.beat === 8) {
      swellRanges.push([s.t0, s.t1]);
    }
  }

  const scaleHz = [293.66, 349.23, 392.00, 440.00, 523.25, 587.33, 440.00, 392.00];
  const bassHz = [146.83, 146.83, 174.61, 130.81];
  const stepSec = 0.25;
  const stepSamples = Math.round(stepSec * SAMPLE_RATE);
  const totalSteps = Math.ceil(totalSamples / stepSamples);

  for (let st = 0; st < totalSteps; st++) {
    const tStart = st * stepSamples;
    const freq = scaleHz[(st + (st % 4 === 3 ? 2 : 0)) % scaleHz.length] * (st % 16 >= 12 ? 1.12246 : 1.0);
    const noteLen = Math.min(totalSamples - tStart, Math.round(0.28 * SAMPLE_RATE));
    const jitter = 0.92 + rng() * 0.16;

    for (let j = 0; j < noteLen; j++) {
      const t = j / SAMPLE_RATE;
      const env = Math.min(1, t / 0.006) * Math.exp(-t * 11.5);
      const tone = Math.sin(2 * Math.PI * freq * t) + 0.22 * Math.sin(2 * Math.PI * freq * 2 * t);
      out[tStart + j] += tone * env * 0.042 * jitter;
    }

    if (st % 4 === 0) {
      const bFreq = bassHz[Math.floor(st / 4) % bassHz.length];
      const bLen = Math.min(totalSamples - tStart, Math.round(0.75 * SAMPLE_RATE));
      for (let j = 0; j < bLen; j++) {
        const t = j / SAMPLE_RATE;
        const env = Math.min(1, t / 0.015) * Math.exp(-t * 3.8);
        out[tStart + j] += Math.sin(2 * Math.PI * bFreq * t) * env * 0.036;
      }
    }
  }

  const wordMask = new Uint8Array(totalSamples);
  for (const w of words) {
    const s0 = clamp(Math.round(((w.t0 || 0) - 0.04) * SAMPLE_RATE), 0, totalSamples - 1);
    const s1 = clamp(Math.round(((w.t1 || w.t0) + 0.06) * SAMPLE_RATE), s0 + 1, totalSamples);
    for (let i = s0; i < s1; i++) wordMask[i] = 1;
  }

  const swellMask = new Uint8Array(totalSamples);
  for (const [t0, t1] of swellRanges) {
    const s0 = clamp(Math.round(t0 * SAMPLE_RATE), 0, totalSamples - 1);
    const s1 = clamp(Math.round(t1 * SAMPLE_RATE), s0 + 1, totalSamples);
    for (let i = s0; i < s1; i++) swellMask[i] = 1;
  }

  let smoothGain = 1.0;
  for (let i = 0; i < totalSamples; i++) {
    const duck = wordMask[i] ? 0.631 : 1.0;
    const swell = swellMask[i] ? 1.33 : 1.0;
    const target = duck * swell;
    smoothGain += (target - smoothGain) * 0.0025;
    out[i] *= smoothGain;
  }

  return out;
}

function synthSfxSamples(fileName, seed) {
  const rng = mulberry32(seed >>> 0);
  const base = path.basename(fileName).toLowerCase();

  if (base.includes('whoosh')) {
    const len = Math.round(0.32 * SAMPLE_RATE);
    const out = new Float32Array(len);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const env = Math.sin(u * Math.PI);
      const cutoff = 0.04 + Math.sin(u * Math.PI) * 0.24;
      const noise = rng() * 2 - 1;
      lp += (noise - lp) * cutoff;
      out[i] = lp * env * 0.65;
    }
    return out;
  }

  if (base.includes('pop')) {
    const len = Math.round(0.12 * SAMPLE_RATE);
    const out = new Float32Array(len);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const u = i / len;
      const freq = 280 + u * 640;
      phase += (2 * Math.PI * freq) / SAMPLE_RATE;
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 36);
      out[i] = Math.sin(phase) * env * 0.6;
    }
    return out;
  }

  if (base.includes('thud')) {
    const len = Math.round(0.28 * SAMPLE_RATE);
    const out = new Float32Array(len);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const freq = 46 + 115 * Math.exp(-t * 28);
      phase += (2 * Math.PI * freq) / SAMPLE_RATE;
      const env = Math.min(1, t / 0.003) * Math.exp(-t * 14);
      const transient = (rng() * 2 - 1) * Math.exp(-t * 75) * 0.35;
      out[i] = (Math.sin(phase) * 0.8 + transient) * env * 0.72;
    }
    return out;
  }

  if (base.includes('alarm')) {
    const len = Math.round(0.55 * SAMPLE_RATE);
    const out = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const pulse = (Math.floor(t * 7.5) % 2 === 0) ? 1.0 : 0.25;
      const f = (Math.floor(t * 7.5) % 2 === 0) ? 880 : 660;
      const tone = 0.65 * Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * f * 2 * t);
      const env = Math.min(1, t / 0.01) * Math.min(1, (0.55 - t) / 0.03);
      out[i] = tone * pulse * env * 0.36;
    }
    return out;
  }

  if (base.includes('snap')) {
    const len = Math.round(0.14 * SAMPLE_RATE);
    const out = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      const env = Math.exp(-t * 48);
      const click = (rng() * 2 - 1) * Math.exp(-t * 120) * 0.6;
      const ping = Math.sin(2 * Math.PI * 1650 * t) * 0.45 + Math.sin(2 * Math.PI * 2480 * t) * 0.3;
      out[i] = (click + ping) * env * 0.65;
    }
    return out;
  }

  if (base.includes('shimmer')) {
    const len = Math.round(0.45 * SAMPLE_RATE);
    const out = new Float32Array(len);
    const notes = [1046.5, 1318.5, 1567.98, 2093.0];
    for (let i = 0; i < len; i++) {
      const t = i / SAMPLE_RATE;
      let acc = 0;
      for (let k = 0; k < notes.length; k++) {
        const dt = t - k * 0.045;
        if (dt > 0) {
          acc += Math.sin(2 * Math.PI * notes[k] * dt) * Math.exp(-dt * 9.5) * 0.22;
        }
      }
      out[i] = acc * 0.7;
    }
    return out;
  }

  const len = Math.round(0.46 * SAMPLE_RATE);
  const out = new Float32Array(len);
  const taps = [0.0, 0.075, 0.14, 0.215, 0.29, 0.36];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    let acc = 0;
    for (let k = 0; k < taps.length; k++) {
      const dt = t - taps[k];
      if (dt >= 0 && dt < 0.09) {
        const metallic = Math.sin(2 * Math.PI * (420 + k * 25) * dt) * 0.45
          + Math.sin(2 * Math.PI * 1190 * dt) * 0.35
          + (rng() * 2 - 1) * 0.25;
        acc += metallic * Math.exp(-dt * 42);
      }
    }
    out[i] = acc * 0.52;
  }
  return out;
}

export async function synthesizeFilmAudio(filmJson, {
  rootDir = DEFAULT_ROOT,
  filmDir = null,
  mode = 'synth',
  voice = 'en-US-BrianNeural',
  rate = '-4%',
  syncFilm = true
} = {}) {
  const rootAbs = path.resolve(rootDir);
  const fps = filmJson.fps || 30;
  let workingFilm = JSON.parse(JSON.stringify(filmJson));
  let ttsEngineUsed = 'synth';
  let ttsVoiceUsed = 'mulberry32-formant';

  const wantMs = mode === 'ms' || mode === 'edge' || mode === 'sapi' || mode === 'auto';
  const voAbs = workingFilm.vo ? resolveOutPath(workingFilm.vo, rootAbs, filmDir) : null;

  if (wantMs && voAbs) {
    try {
      const engineArg = mode === 'edge' ? 'edge' : (mode === 'sapi' ? 'sapi' : 'auto');
      const meta = runMsTts(workingFilm, voAbs, { rootDir: rootAbs, engine: engineArg, voice, rate });
      ttsEngineUsed = meta.engine;
      ttsVoiceUsed = meta.voice;

      const alignedWords = alignDisplayWordsToTts(workingFilm.words || [], meta.words || []);
      if (syncFilm) {
        workingFilm = retimeFilmToWords(workingFilm, alignedWords);
      } else {
        workingFilm.words = alignedWords;
      }

      const finalDurationSec = workingFilm.shots.length > 0
        ? workingFilm.shots[workingFilm.shots.length - 1].t1
        : Math.max(1.0, meta.speechDurationSec + 0.65);
      const totalFrames = Math.max(1, Math.round(finalDurationSec * fps));
      const targetSamples = Math.max(1, Math.round((totalFrames / fps) * SAMPLE_RATE));

      const rawVo = readWav16MonoAsFloat(voAbs);
      const paddedVo = padSamplesToLength(rawVo.samples, targetSamples);
      writeWav16Mono(voAbs, paddedVo, SAMPLE_RATE);
    } catch (err) {
      if (mode === 'ms' || mode === 'edge' || mode === 'sapi') {
        throw err;
      }
      console.warn(`Microsoft TTS unavailable in auto mode, falling back to offline synth: ${err.message}`);
      ttsEngineUsed = 'synth';
    }
  }

  const shots = Array.isArray(workingFilm.shots) ? workingFilm.shots : [];
  const durationSec = shots.length > 0 ? shots[shots.length - 1].t1 : 1.0;
  const totalFrames = Math.max(1, Math.round(durationSec * fps));
  const exactDurationSec = totalFrames / fps;
  const totalSamples = Math.max(1, Math.round(exactDurationSec * SAMPLE_RATE));
  const baseSeed = (workingFilm.seed !== undefined && workingFilm.seed !== null) ? (Number(workingFilm.seed) >>> 0) : 1337;

  const generated = [];

  if (voAbs) {
    if (ttsEngineUsed === 'synth') {
      const voSamples = synthVoiceOver(workingFilm, totalSamples);
      writeWav16Mono(voAbs, voSamples);
    }
    generated.push(voAbs);
  }

  if (workingFilm.music) {
    const musicAbs = resolveOutPath(workingFilm.music, rootAbs, filmDir);
    const musicSamples = synthMusicBed(workingFilm, totalSamples);
    writeWav16Mono(musicAbs, musicSamples);
    generated.push(musicAbs);
  }

  const sfxSeen = new Set();
  for (const shot of shots) {
    for (const sfx of shot.sfx || []) {
      if (!sfx?.file) continue;
      const sfxAbs = resolveOutPath(sfx.file, rootAbs, filmDir);
      if (!sfxAbs || sfxSeen.has(sfxAbs)) continue;
      sfxSeen.add(sfxAbs);
      const sfxSeed = (baseSeed ^ hashString(path.basename(sfxAbs))) >>> 0;
      const samples = synthSfxSamples(sfxAbs, sfxSeed);
      writeWav16Mono(sfxAbs, samples);
      generated.push(sfxAbs);
    }
  }

  return {
    durationSec: exactDurationSec,
    totalFrames,
    sampleRate: SAMPLE_RATE,
    ttsEngine: ttsEngineUsed,
    ttsVoice: ttsVoiceUsed,
    film: workingFilm,
    files: generated
  };
}

function parseArgs(argv) {
  const opts = {
    film: 'films/sample/film.json',
    tts: 'auto',
    voice: 'en-US-BrianNeural',
    rate: '-4%',
    sync: true
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--film' && argv[i + 1]) opts.film = argv[++i];
    else if (a === '--tts' && argv[i + 1]) opts.tts = argv[++i];
    else if (a === '--voice' && argv[i + 1]) opts.voice = argv[++i];
    else if (a === '--rate' && argv[i + 1]) opts.rate = argv[++i];
    else if (a === '--no-sync') opts.sync = false;
  }
  return opts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const opts = parseArgs(process.argv.slice(2));
  const filmAbs = path.isAbsolute(opts.film) ? opts.film : path.resolve(DEFAULT_ROOT, opts.film);
  if (!fs.existsSync(filmAbs)) {
    throw new Error(`Film JSON not found: ${filmAbs}`);
  }
  const filmDir = path.dirname(filmAbs);
  const filmJson = JSON.parse(fs.readFileSync(filmAbs, 'utf8'));
  const res = await synthesizeFilmAudio(filmJson, {
    rootDir: DEFAULT_ROOT,
    filmDir,
    mode: opts.tts,
    voice: opts.voice,
    rate: opts.rate,
    syncFilm: opts.sync
  });

  if (opts.sync && res.ttsEngine !== 'synth') {
    fs.writeFileSync(filmAbs, JSON.stringify(res.film, null, 2) + '\n', 'utf8');
    if (res.film.wordsFile) {
      const wordsAbs = resolveOutPath(res.film.wordsFile, DEFAULT_ROOT, filmDir);
      if (wordsAbs) {
        fs.mkdirSync(path.dirname(wordsAbs), { recursive: true });
        fs.writeFileSync(wordsAbs, JSON.stringify(res.film.words, null, 2) + '\n', 'utf8');
      }
    }
    const scriptAbs = path.join(filmDir, 'script.md');
    fs.writeFileSync(scriptAbs, formatScriptMarkdown(res.film), 'utf8');
  }

  console.log(`Synthesized ${res.files.length} WAV files via [${res.ttsEngine}: ${res.ttsVoice}] (${res.durationSec.toFixed(2)}s @ ${res.sampleRate}Hz):`);
  for (const f of res.files) {
    console.log(` - ${f}`);
  }
}
