"""Music (120 BPM minimal lofi pulse, -11 dB under VO, cut dead on the final hit) + SFX from DIRECTOR_NOTES, re-timed to content.mp3."""
import subprocess, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent
SR = 48000
VO = Path("D:/B-Documents/B-Downloads/content.mp3")
END = 29.4
HIT = 27.98
rng = np.random.default_rng(11)


def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(t / max(a, 1e-4), 1) * np.exp(-t / d)


def bp_noise(n, lo, hi):
    x = rng.normal(0, 1, n); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)


def sine(freq, n, ph=0):
    return np.sin(2 * np.pi * np.cumsum(np.broadcast_to(freq, (n,))) / SR + ph)


# ---------------- music ----------------
def music(dur):
    n = int(dur * SR); m = np.zeros(n, np.float32)
    beat = 0.5
    def put(x, t, g=1.0):
        a = int(t * SR); b = min(n, a + len(x))
        if a < n: m[a:b] += x[:b - a] * g
    kn = int(0.35 * SR); t = np.arange(kn) / SR
    kick = sine(48 + 90 * np.exp(-t * 30), kn) * env(kn, 0.002, 0.12)
    hn = int(0.05 * SR); hat = bp_noise(hn, 7000, 14000) * env(hn, 0.001, 0.012)
    cn = int(0.2 * SR); clap = bp_noise(cn, 900, 4000) * env(cn, 0.002, 0.05)
    # chord progression Am7 - Fmaj7 - Cmaj7 - G6, 2 beats... 4 beats each
    chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]]
    bass = [45, 41, 48, 43]
    hz = lambda k: 440 * 2 ** ((k - 69) / 12)
    nb = int(dur / beat)
    for i in range(nb):
        tb = i * beat
        if i % 2 == 0: put(kick, tb, 0.9)
        else: put(clap, tb, 0.25)
        put(hat, tb + beat / 2, 0.18); put(hat, tb, 0.08)
        if i % 4 == 0:
            c = chords[(i // 4) % 4]; ln = int(beat * 4 * SR); tt = np.arange(ln) / SR
            pad = sum(np.sin(2 * np.pi * hz(k) * tt) * 0.6 + np.sin(2 * np.pi * hz(k) * 2.003 * tt) * 0.15 for k in c)
            pad *= np.minimum(tt / 0.08, 1) * np.exp(-tt / 1.6) * 0.09
            put(pad, tb)
            bl = int(beat * 3.6 * SR); tt = np.arange(bl) / SR
            put(np.sin(2 * np.pi * hz(bass[(i // 4) % 4]) * tt) * np.minimum(tt / 0.01, 1) * np.exp(-tt / 0.9) * 0.35, tb)
    return m


# ---------------- sfx ----------------
def whoosh(d=0.45, peak=0.55, lo=300, hi=3500):
    n = int(d * SR); y = bp_noise(n, lo, hi); tt = np.linspace(0, 1, n)
    e = np.where(tt < peak, (tt / peak) ** 2, ((1 - tt) / (1 - peak)) ** 1.6)
    return y * e

def tick():
    n = int(0.04 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 2600 * t) * 0.6 + np.sin(2 * np.pi * 3900 * t) * 0.3) * env(n, 0.0005, 0.008)

def pop():
    n = int(0.09 * SR); t = np.arange(n) / SR
    return sine(900 * np.exp(-t * 10) + 380, n) * env(n, 0.002, 0.03)

def riser(d=1.15):
    n = int(d * SR); t = np.arange(n) / SR
    y = bp_noise(n, 800, 9000) * (t / d) ** 2.2 * 0.7 + sine(200 + 900 * (t / d) ** 2, n) * (t / d) ** 2 * 0.25
    y[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR)); return y

def flip():
    a = whoosh(0.22, 0.6, 1500, 8000) * 0.7
    n = int(0.05 * SR); c = bp_noise(n, 1500, 6000) * env(n, 0.0005, 0.01)
    out = np.zeros(len(a) + n); out[:len(a)] += a; out[int(0.18 * SR):int(0.18 * SR) + n] += c * 0.8; return out

def key():
    n = int(0.014 * SR); return bp_noise(n, 1500, 9000) * env(n, 0.0005, 0.003)

def clatter(d=1.1):
    n = int(d * SR); y = np.zeros(n)
    for t0 in np.arange(0, d, 1 / 24):
        k = key() * rng.uniform(0.5, 1.0); a = int(t0 * SR); y[a:a + len(k)] += k[:n - a]
    return y * np.minimum(np.linspace(0, 6, n), 1) * np.minimum(np.linspace(6, 0, n), 1)

def stamp():
    n = int(0.25 * SR); t = np.arange(n) / SR
    return sine(110 * np.exp(-t * 6) + 50, n) * env(n, 0.001, 0.06) + bp_noise(n, 200, 2500) * env(n, 0.0005, 0.015) * 0.6

def pen():
    n = int(0.28 * SR); t = np.linspace(0, 1, n)
    return bp_noise(n, 2500, 9000) * np.sin(np.pi * t) ** 1.5 * 0.6

def shutter():
    n = int(0.12 * SR); y = np.zeros(n); c = bp_noise(int(0.02 * SR), 1500, 9000) * env(int(0.02 * SR), 0.0005, 0.004)
    y[:len(c)] += c; y[int(0.06 * SR):int(0.06 * SR) + len(c)] += c * 0.8; return y

def ding():
    n = int(0.5 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1568 * t) + 0.4 * np.sin(2 * np.pi * 2349 * t)) * env(n, 0.002, 0.18) * 0.5

def hit():
    n = int(1.4 * SR); t = np.arange(n) / SR
    return sine(55 * np.exp(-t * 1.5) + 30, n) * env(n, 0.002, 0.5) * 1.0 + bp_noise(n, 80, 1200) * env(n, 0.001, 0.08) * 0.4


def main():
    vo = load(VO)
    n = int(END * SR); out = np.zeros(n)
    out[:len(vo)] += vo
    vo_rms = np.sqrt(np.mean(vo[np.abs(vo) > 0.02] ** 2))
    mu = music(HIT)
    mu_rms = np.sqrt(np.mean(mu ** 2))
    mu *= vo_rms * 10 ** (-11.5 / 20) / mu_rms
    mu[-int(0.004 * SR):] *= np.linspace(1, 0, int(0.004 * SR))     # cut dead on the hit
    out[:len(mu)] += mu
    sfx = np.zeros(n)
    def put(x, t, g):
        a = int(t * SR); b = min(n, a + len(x))
        if 0 <= a < n: sfx[a:b] += x[:b - a] * g
    put(whoosh(0.6, 0.35, 120, 1500), 0.0, 0.5)
    for i in range(5): put(tick(), 1.65 + i * 0.1, 0.45)
    put(riser(1.15), 4.45 - 1.15, 0.35)
    put(flip(), 4.47, 0.6)
    tt = 4.8
    while tt < 6.4:
        put(key(), tt, rng.uniform(0.18, 0.3)); tt += rng.uniform(0.05, 0.09)
    for t in (7.52, 8.12, 8.84): put(pop(), t, 0.45)
    put(whoosh(0.3, 0.5, 600, 6000), 9.6, 0.55)
    put(clatter(1.1), 13.1, 0.22)
    put(flip(), 14.48, 0.6)
    for t in (18.79, 19.07, 19.27): put(stamp(), t, 0.7)
    put(whoosh(0.3, 0.5, 600, 6000), 19.95, 0.55)
    for t in (22.22, 22.56, 23.24, 23.54): put(pen(), t, 0.35)
    put(flip(), 24.27, 0.6)
    put(shutter(), 26.84, 0.6)
    for t in (27.14, 27.42, 27.64): put(ding(), t, 0.35)
    put(hit(), HIT, 0.75)
    sfx *= vo_rms / 0.25 * 0.5
    out += sfx
    tmp = ROOT / "work/mix_raw.wav"
    pcm = (np.clip(out, -1, 1) * 32767).astype(np.int16)
    with wave.open(str(tmp), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", "loudnorm=I=-14:TP=-1.0:LRA=9", "-ar", str(SR), "-ac", "2",
                    str(ROOT / "work/mix.wav")], check=True)
    print("mix ok")


if __name__ == "__main__":
    main()
