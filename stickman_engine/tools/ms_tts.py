import argparse
import asyncio
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import wave
from typing import Any, Dict, List, Optional, Tuple

import numpy as np


SAMPLE_RATE = 44100
SILENCE_DBFS = -45.0
SILENCE_AMP = 10.0 ** (SILENCE_DBFS / 20.0)  # ~0.005623


def get_wav_duration(wav_path: str) -> float:
    with wave.open(wav_path, "rb") as wf:
        frames = wf.getnframes()
        rate = wf.getframerate() or SAMPLE_RATE
        return round(frames / float(rate), 4)


def read_wav_mono_float(wav_path: str) -> Tuple[np.ndarray, int]:
    with wave.open(wav_path, "rb") as wf:
        sr = wf.getframerate() or SAMPLE_RATE
        ch = wf.getnchannels() or 1
        sw = wf.getsampwidth()
        raw = wf.readframes(wf.getnframes())
    if sw != 2:
        raise RuntimeError(f"Expected 16-bit PCM WAV, got sample width {sw} bytes: {wav_path}")
    arr = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        arr = arr.reshape(-1, ch).mean(axis=1)
    return arr, sr


def write_wav_mono_float(wav_path: str, samples: np.ndarray, sample_rate: int = SAMPLE_RATE) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(wav_path)), exist_ok=True)
    clipped = np.clip(samples, -1.0, 1.0)
    pcm16 = (clipped * 32767.0).astype(np.int16)
    with wave.open(wav_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm16.tobytes())


def polish_to_wav(input_audio: str, out_wav: str) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        raise RuntimeError("ffmpeg not found on PATH; cannot convert TTS audio to WAV.")

    cmd = [
        ffmpeg_bin,
        "-y",
        "-v",
        "error",
        "-i",
        input_audio,
        "-af",
        "highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=10:release=120,alimiter=limit=0.95",
        "-ar",
        str(SAMPLE_RATE),
        "-ac",
        "1",
        "-c:a",
        "pcm_s16le",
        out_wav,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg polish failed ({proc.returncode}): {proc.stderr}")


def trim_silence_pcm(
    samples: np.ndarray,
    sr: int = SAMPLE_RATE,
    threshold_amp: float = SILENCE_AMP,
    attack_ms: float = 15.0,
    release_ms: float = 15.0,
) -> Tuple[np.ndarray, float, float]:
    """Trim leading and trailing silence (< -45 dBFS) while preserving natural attack/release."""
    n = len(samples)
    if n == 0:
        return samples, 0.0, 0.0

    win = max(1, int(round(0.010 * sr)))
    hop = max(1, int(round(0.002 * sr)))

    active_starts: List[int] = []
    active_ends: List[int] = []

    if n <= win:
        rms = float(np.sqrt(np.mean(samples * samples)))
        peak = float(np.max(np.abs(samples)))
        if rms > threshold_amp or peak > threshold_amp * 2.5:
            active_starts.append(0)
            active_ends.append(n)
    else:
        for i in range(0, n - win + 1, hop):
            chunk = samples[i : i + win]
            rms = float(np.sqrt(np.mean(chunk * chunk)))
            peak = float(np.max(np.abs(chunk)))
            if rms > threshold_amp or peak > threshold_amp * 2.5:
                active_starts.append(i)
                active_ends.append(i + win)

    if not active_starts:
        return samples, 0.0, 0.0

    first_active = active_starts[0]
    last_active = active_ends[-1]

    # Narrow down exact first/last sample above threshold inside those boundary windows
    first_chunk = np.abs(samples[first_active : min(n, first_active + win)])
    above_first = np.where(first_chunk > threshold_amp)[0]
    if len(above_first) > 0:
        first_active = first_active + int(above_first[0])

    last_win_start = max(0, last_active - win)
    last_chunk = np.abs(samples[last_win_start:last_active])
    above_last = np.where(last_chunk > threshold_amp)[0]
    if len(above_last) > 0:
        last_active = last_win_start + int(above_last[-1]) + 1

    attack_samples = int(round((attack_ms / 1000.0) * sr))
    release_samples = int(round((release_ms / 1000.0) * sr))

    start_idx = max(0, first_active - attack_samples)
    end_idx = min(n, last_active + release_samples)
    if end_idx <= start_idx:
        return samples, 0.0, 0.0

    trimmed = samples[start_idx:end_idx].copy()

    # Tiny 3ms cosine fade at boundaries to avoid clicks on stitch
    fade_n = min(int(round(0.003 * sr)), len(trimmed) // 4)
    if fade_n > 1:
        ramp = 0.5 - 0.5 * np.cos(np.linspace(0.0, np.pi, fade_n, dtype=np.float32))
        trimmed[:fade_n] *= ramp
        trimmed[-fade_n:] *= ramp[::-1]

    lead_trim_sec = start_idx / float(sr)
    trail_trim_sec = (n - end_idx) / float(sr)
    return trimmed, lead_trim_sec, trail_trim_sec


def _norm_word(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", str(s or "").lower())


def _rms_envelope(samples: np.ndarray, sr: int = SAMPLE_RATE, win_ms: float = 12.0, hop_ms: float = 2.0) -> Tuple[np.ndarray, float]:
    win = max(1, int(round((win_ms / 1000.0) * sr)))
    hop = max(1, int(round((hop_ms / 1000.0) * sr)))
    n = len(samples)
    if n < win:
        rms = float(np.sqrt(np.mean(samples * samples))) if n > 0 else 0.0
        return np.array([rms], dtype=np.float32), hop / float(sr)
    sq = samples.astype(np.float64) ** 2
    csum = np.concatenate(([0.0], np.cumsum(sq)))
    starts = np.arange(0, n - win + 1, hop)
    means = (csum[starts + win] - csum[starts]) / float(win)
    rms = np.sqrt(np.maximum(0.0, means)).astype(np.float32)
    return rms, hop / float(sr)


def _window_rms(samples: np.ndarray, sr: int, t0: float, t1: float) -> float:
    s0 = max(0, min(len(samples), int(round(t0 * sr))))
    s1 = max(s0, min(len(samples), int(round(t1 * sr))))
    if s1 <= s0:
        return 0.0
    seg = samples[s0:s1]
    return float(np.sqrt(np.mean(seg * seg)))


def _align_whisper_to_segment_words(
    wb_words: List[Dict[str, Any]],
    wh_words: List[Dict[str, Any]],
) -> List[Optional[Dict[str, Any]]]:
    """Monotonically match Whisper word objects onto segment WordBoundary entries."""
    n = len(wb_words)
    m = len(wh_words)
    matches: List[Optional[Dict[str, Any]]] = [None] * n
    if n == 0 or m == 0:
        return matches

    j = 0
    for i in range(n):
        wb = wb_words[i]
        target = _norm_word(wb["text"])
        wb_mid = 0.5 * (wb["t0"] + wb["t1"])
        if not target or j >= m:
            continue

        # Direct or multi-token concatenation match
        best_idx = -1
        best_end_idx = -1
        concat = ""
        for k in range(j, min(m, j + 4)):
            wh_mid = 0.5 * (wh_words[k]["t0"] + wh_words[k]["t1"])
            if k == j and abs(wh_mid - wb_mid) > 0.65:
                break
            concat += _norm_word(wh_words[k]["text"])
            if concat == target:
                best_idx = j
                best_end_idx = k
                break
            if len(concat) > len(target) + 2:
                break

        if best_idx >= 0:
            matches[i] = {
                "t0": wh_words[best_idx]["t0"],
                "t1": wh_words[best_end_idx]["t1"],
            }
            j = best_end_idx + 1
            continue

        # Lookahead up to 3 tokens for exact normalized match near expected time
        found_k = -1
        for k in range(j, min(m, j + 4)):
            wh_mid = 0.5 * (wh_words[k]["t0"] + wh_words[k]["t1"])
            if abs(wh_mid - wb_mid) <= 0.55 and _norm_word(wh_words[k]["text"]) == target:
                found_k = k
                break
        if found_k >= 0:
            matches[i] = {"t0": wh_words[found_k]["t0"], "t1": wh_words[found_k]["t1"]}
            j = found_k + 1
            continue

        # 1:1 phonetic substitution bridge (e.g. "in" heard as "and"):
        # if next WB word matches wh_words[j + 1], consume wh_words[j] for current word
        if (
            i + 1 < n
            and j + 1 < m
            and _norm_word(wb_words[i + 1]["text"]) == _norm_word(wh_words[j + 1]["text"])
            and abs(0.5 * (wh_words[j]["t0"] + wh_words[j]["t1"]) - wb_mid) <= 0.45
        ):
            matches[i] = {"t0": wh_words[j]["t0"], "t1": wh_words[j]["t1"]}
            j += 1

    return matches


def _refine_segment_words_acoustic(
    samples: np.ndarray,
    sr: int,
    seg_words: List[Dict[str, Any]],
    seg_start: float,
    seg_end: float,
    wh_words_in_seg: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """Refine word [t0, t1] using WordBoundary + Whisper timestamps + RMS speech envelope."""
    if not seg_words:
        return []

    rms_env, hop_sec = _rms_envelope(samples, sr, win_ms=12.0, hop_ms=2.0)
    wh_matches = _align_whisper_to_segment_words(seg_words, wh_words_in_seg)

    refined: List[Dict[str, Any]] = []
    for i, wb in enumerate(seg_words):
        t0 = float(wb["t0"])
        t1 = float(wb["t1"])
        wh = wh_matches[i]

        if wh is not None:
            wh_t0 = float(wh["t0"])
            wh_t1 = float(wh["t1"])
            # Blend/prefer acoustic Whisper onset if WordBoundary sits in silence or trails behind
            if abs(wh_t0 - t0) <= 0.35:
                wb_head_rms = _window_rms(samples, sr, t0, min(t1, t0 + 0.04))
                wh_head_rms = _window_rms(samples, sr, wh_t0, min(wh_t1, wh_t0 + 0.04))
                if wb_head_rms < 0.012 and wh_head_rms >= 0.012:
                    t0 = wh_t0
                else:
                    t0 = 0.5 * t0 + 0.5 * wh_t0
            if abs(wh_t1 - t1) <= 0.45 and wh_t1 > t0 + 0.04:
                # WordBoundary often under-reports final syllable tail; extend via Whisper when active
                if wh_t1 > t1:
                    t1 = wh_t1
                else:
                    t1 = 0.5 * t1 + 0.5 * wh_t1

        refined.append({
            "text": wb["text"],
            "t0": round(max(seg_start, t0), 4),
            "t1": round(min(seg_end, max(t0 + 0.05, t1)), 4),
        })

    # Second pass: snap onset/offset against actual acoustic RMS inside safe neighbor bounds
    n_env = len(rms_env)
    for i, w in enumerate(refined):
        prev_bound = seg_start if i == 0 else max(seg_start, refined[i - 1]["t1"] + 0.008)
        next_bound = seg_end if i == len(refined) - 1 else min(seg_end, refined[i + 1]["t0"] - 0.008)
        if next_bound <= prev_bound + 0.05:
            next_bound = min(seg_end, prev_bound + 0.06)

        t0 = max(prev_bound, min(w["t0"], next_bound - 0.05))
        t1 = max(t0 + 0.05, min(w["t1"], next_bound))

        # Check if leading part of [t0, t1] is silent (< 0.012) while active speech is nearby
        cur_rms = _window_rms(samples, sr, t0, t1)
        head_rms = _window_rms(samples, sr, t0, min(t1, t0 + 0.035))
        if cur_rms < 0.015 or head_rms < 0.010:
            search_lo = max(prev_bound, t0 - 0.035)
            search_hi = min(next_bound, t1 + 0.085)
            idx_lo = max(0, int(search_lo / hop_sec))
            idx_hi = min(n_env, int(search_hi / hop_sec) + 1)
            if idx_hi > idx_lo:
                sub = rms_env[idx_lo:idx_hi]
                active = np.where(sub >= 0.015)[0]
                if len(active) > 0:
                    onset_t = (idx_lo + int(active[0])) * hop_sec - 0.006
                    offset_t = (idx_lo + int(active[-1])) * hop_sec + 0.014
                    t0 = max(prev_bound, min(onset_t, next_bound - 0.05))
                    t1 = max(t0 + 0.05, min(max(t1, offset_t), next_bound))
                else:
                    # Peak fallback
                    pk = idx_lo + int(np.argmax(sub))
                    pk_t = pk * hop_sec
                    t0 = max(prev_bound, min(pk_t - 0.04, next_bound - 0.05))
                    t1 = max(t0 + 0.05, min(pk_t + 0.08, next_bound))

        # Extend tail if speech energy continues past t1 before next word
        tail_probe_hi = min(next_bound, t1 + 0.16)
        if tail_probe_hi > t1 + 0.015:
            idx_t1 = max(0, int(t1 / hop_sec))
            idx_hi = min(n_env, int(tail_probe_hi / hop_sec))
            if idx_hi > idx_t1:
                sub_tail = rms_env[idx_t1:idx_hi]
                # Extend continuously while RMS >= 0.014
                ext_steps = 0
                for val in sub_tail:
                    if val >= 0.014:
                        ext_steps += 1
                    else:
                        break
                if ext_steps > 0:
                    t1 = min(next_bound, t1 + ext_steps * hop_sec + 0.010)

        w["t0"] = round(t0, 4)
        w["t1"] = round(max(t0 + 0.05, t1), 4)

    # Strict monotonic cleanup
    for i in range(len(refined)):
        if i > 0 and refined[i]["t0"] < refined[i - 1]["t0"]:
            refined[i]["t0"] = round(refined[i - 1]["t0"] + 0.01, 4)
        if refined[i]["t1"] <= refined[i]["t0"]:
            refined[i]["t1"] = round(refined[i]["t0"] + 0.05, 4)

    return refined


def _resample_to_16k(samples: np.ndarray, sr: int) -> np.ndarray:
    if sr == 16000:
        return samples.astype(np.float32)
    n_out = max(1, int(round(len(samples) * 16000.0 / float(sr))))
    x_old = np.linspace(0.0, 1.0, len(samples), endpoint=False)
    x_new = np.linspace(0.0, 1.0, n_out, endpoint=False)
    return np.interp(x_new, x_old, samples).astype(np.float32)


def _run_whisper_words(samples: np.ndarray, sr: int, model_name: str = "base.en") -> List[Dict[str, Any]]:
    if not model_name or model_name.lower() == "none":
        return []
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        return []

    try:
        model = WhisperModel(model_name, device="cpu", compute_type="int8", local_files_only=True)
    except Exception:
        model = WhisperModel(model_name, device="cpu", compute_type="int8")

    audio_16k = _resample_to_16k(samples, sr)
    segments, _ = model.transcribe(audio_16k, word_timestamps=True, language="en", vad_filter=False)
    out: List[Dict[str, Any]] = []
    for seg in segments:
        for w in (seg.words or []):
            txt = str(getattr(w, "word", "") or "").strip()
            if not txt:
                continue
            t0 = float(getattr(w, "start", 0.0) or 0.0)
            t1 = float(getattr(w, "end", t0 + 0.05) or (t0 + 0.05))
            out.append({"text": txt, "t0": round(max(0.0, t0), 4), "t1": round(max(t0 + 0.03, t1), 4)})
    return out


async def _edge_synth_async(
    text: str,
    voice: str,
    rate: str,
    mp3_path: str,
    pitch: str = "+0Hz",
    volume: str = "+0%",
) -> List[Dict[str, Any]]:
    import edge_tts

    comm = edge_tts.Communicate(
        text,
        voice=voice,
        rate=rate,
        pitch=pitch,
        volume=volume,
        boundary="WordBoundary",
    )
    words: List[Dict[str, Any]] = []
    with open(mp3_path, "wb") as f:
        async for chunk in comm.stream():
            ctype = chunk.get("type")
            if ctype == "audio":
                f.write(chunk["data"])
            elif ctype == "WordBoundary":
                offset_sec = float(chunk.get("offset", 0)) / 10_000_000.0
                dur_sec = float(chunk.get("duration", 0)) / 10_000_000.0
                wtext = str(chunk.get("text", "")).strip()
                if wtext:
                    t0 = round(max(0.0, offset_sec), 4)
                    t1 = round(max(t0 + 0.04, offset_sec + dur_sec), 4)
                    words.append({"text": wtext, "t0": t0, "t1": t1})
    return words


def synthesize_edge(
    text: str,
    out_wav: str,
    voice: str,
    rate: str,
    pitch: str = "+0Hz",
    volume: str = "+0%",
    whisper_model: str = "base.en",
) -> dict:
    with tempfile.TemporaryDirectory(prefix="ms_edge_tts_") as tmpdir:
        mp3_path = os.path.join(tmpdir, "raw_edge.mp3")
        raw_wav = os.path.join(tmpdir, "raw_edge.wav")
        words = asyncio.run(_edge_synth_async(text, voice, rate, mp3_path, pitch=pitch, volume=volume))
        if not os.path.exists(mp3_path) or os.path.getsize(mp3_path) < 256:
            raise RuntimeError("Edge Neural TTS returned empty audio stream.")
        if not words:
            raise RuntimeError("Edge Neural TTS returned zero WordBoundary events.")
        polish_to_wav(mp3_path, raw_wav)
        pcm, sr = read_wav_mono_float(raw_wav)
        trimmed, lead_trim, _ = trim_silence_pcm(pcm, sr=sr, threshold_amp=SILENCE_AMP, attack_ms=15.0, release_ms=15.0)
        write_wav_mono_float(out_wav, trimmed, sr)

    dur = get_wav_duration(out_wav)
    shifted_words = []
    for w in words:
        t0 = max(0.0, float(w["t0"]) - lead_trim)
        t1 = max(t0 + 0.04, float(w["t1"]) - lead_trim)
        shifted_words.append({"text": w["text"], "t0": round(t0, 4), "t1": round(min(dur, t1), 4)})

    wh_words = _run_whisper_words(trimmed, sr, model_name=whisper_model)
    refined_words = _refine_segment_words_acoustic(trimmed, sr, shifted_words, 0.0, dur, wh_words)

    return {
        "engine": "edge",
        "voice": voice,
        "rate": rate,
        "pitch": pitch,
        "volume": volume,
        "sampleRate": SAMPLE_RATE,
        "speechDurationSec": dur,
        "wav": os.path.abspath(out_wav),
        "words": refined_words,
    }


async def _synth_all_segments_async(segments: List[Dict[str, Any]], tmpdir: str) -> List[Dict[str, Any]]:
    sem = asyncio.Semaphore(3)

    async def synth_one(idx: int, seg: Dict[str, Any]) -> Dict[str, Any]:
        seg_id = str(seg.get("id") or f"seg_{idx:02d}")
        text = " ".join(str(seg.get("text") or "").split())
        if not text:
            raise RuntimeError(f"Segment {seg_id} has empty text.")
        voice = str(seg.get("voice") or "en-US-BrianNeural")
        rate = str(seg.get("rate") or "+0%")
        pitch = str(seg.get("pitch") or "+0Hz")
        volume = str(seg.get("volume") or "+0%")
        pause_after_ms = max(0, int(seg.get("pauseAfterMs") or 0))

        mp3_path = os.path.join(tmpdir, f"{idx:03d}_{seg_id}.mp3")
        raw_wav = os.path.join(tmpdir, f"{idx:03d}_{seg_id}.wav")

        async with sem:
            words = await _edge_synth_async(text, voice, rate, mp3_path, pitch=pitch, volume=volume)

        if not os.path.exists(mp3_path) or os.path.getsize(mp3_path) < 256:
            raise RuntimeError(f"Edge Neural TTS returned empty audio stream for segment {seg_id}.")
        if not words:
            raise RuntimeError(f"Edge Neural TTS returned zero WordBoundary events for segment {seg_id}.")

        polish_to_wav(mp3_path, raw_wav)
        pcm, sr = read_wav_mono_float(raw_wav)
        trimmed, lead_trim, _ = trim_silence_pcm(
            pcm,
            sr=sr,
            threshold_amp=SILENCE_AMP,
            attack_ms=15.0,
            release_ms=15.0,
        )
        seg_dur = len(trimmed) / float(sr)
        shifted = []
        for w in words:
            t0 = max(0.0, float(w["t0"]) - lead_trim)
            t1 = max(t0 + 0.04, float(w["t1"]) - lead_trim)
            shifted.append({
                "text": w["text"],
                "t0": round(t0, 4),
                "t1": round(min(seg_dur, t1), 4),
            })

        return {
            "id": seg_id,
            "voice": voice,
            "rate": rate,
            "pitch": pitch,
            "volume": volume,
            "pauseAfterMs": pause_after_ms,
            "leadTrimSec": round(lead_trim, 4),
            "durationSec": round(seg_dur, 4),
            "pcm": trimmed,
            "sr": sr,
            "words": shifted,
        }

    tasks = [synth_one(i, seg) for i, seg in enumerate(segments)]
    return await asyncio.gather(*tasks)


def synthesize_edge_segments(
    segments: List[Dict[str, Any]],
    out_wav: str,
    whisper_model: str = "base.en",
) -> dict:
    if not segments:
        raise RuntimeError("Empty segments list provided.")

    with tempfile.TemporaryDirectory(prefix="ms_edge_segs_") as tmpdir:
        seg_results = asyncio.run(_synth_all_segments_async(segments, tmpdir))

    chunks: List[np.ndarray] = []
    seg_meta: List[Dict[str, Any]] = []
    cursor_samples = 0

    for idx, sr_res in enumerate(seg_results):
        pcm = sr_res["pcm"]
        sr = sr_res["sr"]
        seg_start_sec = cursor_samples / float(sr)
        chunks.append(pcm)
        cursor_samples += len(pcm)
        seg_end_sec = cursor_samples / float(sr)

        abs_words = []
        for w in sr_res["words"]:
            abs_words.append({
                "text": w["text"],
                "t0": round(seg_start_sec + float(w["t0"]), 4),
                "t1": round(seg_start_sec + float(w["t1"]), 4),
            })

        seg_meta.append({
            "id": sr_res["id"],
            "voice": sr_res["voice"],
            "rate": sr_res["rate"],
            "pitch": sr_res["pitch"],
            "volume": sr_res["volume"],
            "pauseAfterMs": sr_res["pauseAfterMs"],
            "leadTrimSec": sr_res["leadTrimSec"],
            "t0": round(seg_start_sec, 4),
            "t1": round(seg_end_sec, 4),
            "words": abs_words,
        })

        # Append pauseAfterMs gap between segments (skip trailing silence on very last segment)
        if idx < len(seg_results) - 1 and sr_res["pauseAfterMs"] > 0:
            gap_samples = int(round((sr_res["pauseAfterMs"] / 1000.0) * sr))
            if gap_samples > 0:
                chunks.append(np.zeros(gap_samples, dtype=np.float32))
                cursor_samples += gap_samples

    stitched = np.concatenate(chunks) if chunks else np.zeros(0, dtype=np.float32)
    write_wav_mono_float(out_wav, stitched, SAMPLE_RATE)
    total_dur = get_wav_duration(out_wav)

    wh_words = _run_whisper_words(stitched, SAMPLE_RATE, model_name=whisper_model)

    all_words: List[Dict[str, Any]] = []
    for sm in seg_meta:
        s0 = float(sm["t0"])
        s1 = float(sm["t1"])
        wh_in_seg = [
            w for w in wh_words
            if (s0 - 0.18) <= 0.5 * (w["t0"] + w["t1"]) <= (s1 + 0.18)
        ]
        refined_seg_words = _refine_segment_words_acoustic(
            stitched,
            SAMPLE_RATE,
            sm["words"],
            s0,
            s1,
            wh_in_seg,
        )
        sm["words"] = refined_seg_words
        all_words.extend(refined_seg_words)

    # Final global monotonic safety check across segments
    for i in range(len(all_words)):
        if i > 0 and all_words[i]["t0"] < all_words[i - 1]["t0"]:
            all_words[i]["t0"] = round(all_words[i - 1]["t0"] + 0.01, 4)
        if all_words[i]["t1"] <= all_words[i]["t0"]:
            all_words[i]["t1"] = round(all_words[i]["t0"] + 0.05, 4)

    voices_used = []
    for sm in seg_meta:
        if sm["voice"] not in voices_used:
            voices_used.append(sm["voice"])

    return {
        "engine": "edge",
        "voice": ", ".join(voices_used),
        "rate": "multi",
        "sampleRate": SAMPLE_RATE,
        "speechDurationSec": total_dur,
        "whisperUsed": bool(wh_words),
        "wav": os.path.abspath(out_wav),
        "segments": [
            {k: v for k, v in sm.items() if k != "words"}
            for sm in seg_meta
        ],
        "words": all_words,
    }


def synthesize_sapi(text: str, out_wav: str, rate_int: int = 1) -> dict:
    with tempfile.TemporaryDirectory(prefix="ms_sapi_tts_") as tmpdir:
        txt_path = os.path.join(tmpdir, "input.txt")
        raw_wav = os.path.join(tmpdir, "raw_sapi.wav")
        json_path = os.path.join(tmpdir, "sapi_words.json")
        ps_path = os.path.join(tmpdir, "run_sapi.ps1")

        with open(txt_path, "w", encoding="utf-8") as f:
            f.write(text)

        ps_script = r"""
param(
  [string]$TextFile,
  [string]$OutWav,
  [string]$OutJson,
  [int]$Rate
)
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voices = $synth.GetInstalledVoices() | Where-Object { $_.Enabled }
$preferred = $voices | Where-Object { $_.VoiceInfo.Culture.Name -like 'en-*' } | Select-Object -First 1
if ($preferred) {
  $synth.SelectVoice($preferred.VoiceInfo.Name)
}
$selectedVoice = $synth.Voice.Name
$synth.Rate = $Rate
$synth.Volume = 100
$events = New-Object System.Collections.ArrayList
$handler = {
  param($sender, $e)
  $ms = [double]$e.AudioPosition.TotalSeconds
  $null = $events.Add(@{
    text = $e.Text
    pos = [int]$e.CharacterPosition
    t0 = [Math]::Round($ms, 4)
  })
}
$reg = Register-ObjectEvent -InputObject $synth -EventName SpeakProgress -Action $handler
$text = [System.IO.File]::ReadAllText($TextFile, [System.Text.Encoding]::UTF8)
$synth.SetOutputToWaveFile($OutWav)
$synth.Speak($text)
$synth.SetOutputToNull()
Unregister-Event -SourceIdentifier $reg.Name -ErrorAction SilentlyContinue
$synth.Dispose()
$payload = @{
  voice = $selectedVoice
  words = @($events)
}
$payload | ConvertTo-Json -Depth 4 | Set-Content -Path $OutJson -Encoding UTF8
"""
        with open(ps_path, "w", encoding="utf-8") as f:
            f.write(ps_script)

        proc = subprocess.run(
            [
                "powershell",
                "-NoProfile",
                "-ExecutionPolicy",
                "Bypass",
                "-File",
                ps_path,
                "-TextFile",
                txt_path,
                "-OutWav",
                raw_wav,
                "-OutJson",
                json_path,
                "-Rate",
                str(rate_int),
            ],
            capture_output=True,
            text=True,
        )
        if proc.returncode != 0:
            raise RuntimeError(f"SAPI synthesis failed ({proc.returncode}): {proc.stderr}")
        if not os.path.exists(raw_wav) or os.path.getsize(raw_wav) < 256:
            raise RuntimeError("SAPI produced empty WAV file.")

        polish_to_wav(raw_wav, out_wav)
        dur = get_wav_duration(out_wav)

        with open(json_path, "r", encoding="utf-8-sig") as f:
            sapi_data = json.load(f)

        raw_words = sapi_data.get("words", [])
        if isinstance(raw_words, dict):
            raw_words = [raw_words]

        raw_words = [w for w in raw_words if str(w.get("text", "")).strip()]
        raw_words.sort(key=lambda w: (float(w.get("t0", 0.0)), int(w.get("pos", 0))))

        words = []
        for idx, item in enumerate(raw_words):
            wtext = str(item.get("text", "")).strip()
            t0 = round(max(0.0, float(item.get("t0", 0.0))), 4)
            next_t0 = (
                float(raw_words[idx + 1].get("t0", t0 + 0.25))
                if idx + 1 < len(raw_words)
                else min(dur, t0 + 0.35)
            )
            t1 = round(max(t0 + 0.06, min(next_t0 - 0.01, t0 + 0.45)), 4)
            words.append({"text": wtext, "t0": t0, "t1": t1})

        if not words:
            raise RuntimeError("SAPI produced zero SpeakProgress word boundaries.")

        return {
            "engine": "sapi",
            "voice": sapi_data.get("voice", "System.Speech"),
            "rate": str(rate_int),
            "sampleRate": SAMPLE_RATE,
            "speechDurationSec": dur,
            "wav": os.path.abspath(out_wav),
            "words": words,
        }


def main():
    parser = argparse.ArgumentParser(description="Microsoft Neural / Windows TTS voiceover synthesizer.")
    parser.add_argument("--text", default="", help="Narration text")
    parser.add_argument("--text-file", default="", help="UTF-8 file containing narration text")
    parser.add_argument("--segments-json", default="", help="JSON file of multi-voice segment specs")
    parser.add_argument("--out", required=True, help="Output 44.1 kHz 16-bit PCM WAV path")
    parser.add_argument("--meta", default="", help="Optional output JSON metadata path")
    parser.add_argument("--engine", default="auto", choices=["auto", "edge", "sapi"], help="TTS backend")
    parser.add_argument("--voice", default="en-US-BrianNeural", help="Edge Neural voice name")
    parser.add_argument("--rate", default="+4%", help="Speech rate (e.g. +0%, +4%, -4%)")
    parser.add_argument("--pitch", default="+0Hz", help="Edge pitch offset (e.g. +2Hz, -2Hz)")
    parser.add_argument("--volume", default="+0%", help="Edge volume offset (e.g. +0%, +8%)")
    parser.add_argument("--whisper-model", default="base.en", help="faster_whisper model name or 'none'")
    args = parser.parse_args()

    result = None
    edge_err = None

    if args.segments_json:
        with open(args.segments_json, "r", encoding="utf-8-sig") as f:
            segments = json.load(f)
        if not isinstance(segments, list) or len(segments) == 0:
            raise RuntimeError("segments-json must contain a non-empty JSON array.")

        if args.engine in ("auto", "edge"):
            try:
                result = synthesize_edge_segments(
                    segments,
                    args.out,
                    whisper_model=args.whisper_model,
                )
            except Exception as exc:
                edge_err = exc
                if args.engine == "edge":
                    raise

        if result is None:
            joined = " ".join(" ".join(str(s.get("text") or "").split()) for s in segments).strip()
            try:
                result = synthesize_sapi(joined, args.out, rate_int=1)
            except Exception as sapi_exc:
                raise RuntimeError(
                    f"Both Microsoft Edge TTS and SAPI failed.\nEdge error: {edge_err}\nSAPI error: {sapi_exc}"
                ) from sapi_exc
    else:
        text = args.text
        if args.text_file:
            with open(args.text_file, "r", encoding="utf-8-sig") as f:
                text = f.read()
        text = " ".join(text.split())
        if not text:
            raise RuntimeError("Empty narration text provided.")

        if args.engine in ("auto", "edge"):
            try:
                result = synthesize_edge(
                    text,
                    args.out,
                    args.voice,
                    args.rate,
                    pitch=args.pitch,
                    volume=args.volume,
                    whisper_model=args.whisper_model,
                )
            except Exception as exc:
                edge_err = exc
                if args.engine == "edge":
                    raise

        if result is None:
            try:
                result = synthesize_sapi(text, args.out, rate_int=1)
            except Exception as sapi_exc:
                raise RuntimeError(
                    f"Both Microsoft Edge TTS and SAPI failed.\nEdge error: {edge_err}\nSAPI error: {sapi_exc}"
                ) from sapi_exc

    if args.meta:
        os.makedirs(os.path.dirname(os.path.abspath(args.meta)), exist_ok=True)
        with open(args.meta, "w", encoding="utf-8") as f:
            json.dump(result, f, indent=2)
    else:
        print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
