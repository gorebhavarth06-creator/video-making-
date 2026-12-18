"""Previs-leak detector: flags stretches of a generated take that copy the grey 3D mock-up instead of being repainted in the ink style.
usage: python -I leakcheck.py <draft.mp4> <previs.mp4> [--out report.json] [--sheet leaks.png]
Draft and previs are aligned by time and scaled to 135x240. Per frame:
  mad      = mean absolute RGB difference to the previs frame
  edgecorr = correlation of the two gradient maps (does the draft keep the mock-up's exact shapes and edges?)
Where Seedance repaints properly, it redraws shapes and colours freely: mad sits near the take's median (about 0.2-0.3).
Where the previs leaks, it copies the mock-up's layout: mad drops to about half the median and the edges line up.
Calibrated on M01 v2: the un-keyframed top-down (5.0-6.7 s) had mad_rel 0.48 and edgecorr 0.25 at 480p AND at 1080p.
A frame is LEAK when mad_rel < 0.62 and edgecorr > 0.15. Runs of >= 4 leak frames fail the take.
"""
import sys, json, subprocess, os
import numpy as np

W, H = 135, 240

def frames(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'scale={W}:{H},fps=24', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True)
    a = np.frombuffer(p.stdout, np.uint8)
    return a.reshape(-1, H, W, 3).astype(np.float32) / 255.0

def box(x, k):
    pad = k // 2
    xp = np.pad(x, pad, mode='edge')
    c = np.cumsum(np.cumsum(xp, 0), 1)
    c = np.pad(c, ((1, 0), (1, 0)))
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)

def grad(y):
    return np.abs(np.diff(y, axis=1))[:-1, :] + np.abs(np.diff(y, axis=0))[:, :-1]

def main():
    a = sys.argv[1:]
    draft, previs = a[0], a[1]
    out = a[a.index('--out') + 1] if '--out' in a else None
    sheet = a[a.index('--sheet') + 1] if '--sheet' in a else None
    D, P = frames(draft), frames(previs)
    n = min(len(D), len(P))
    rows = []
    for i in range(n):
        d, p = D[i], P[i]
        mad = float(np.abs(d - p).mean())
        ec = float(np.corrcoef(grad(d.mean(2)).ravel(), grad(p.mean(2)).ravel())[0, 1])
        rows.append(dict(f=i, t=round(i / 24, 3), mad=mad, edgecorr=ec))
    mad_m = float(np.median([r['mad'] for r in rows]))
    for r in rows:
        r['mad_rel'] = r['mad'] / (mad_m + 1e-6)
        r['leak'] = bool(r['mad_rel'] < 0.62 and r['edgecorr'] > 0.15)
    runs, cur = [], None
    for r in rows:
        if r['leak']:
            cur = cur or [r['f'], r['f']]; cur[1] = r['f']
        elif cur:
            runs.append(cur); cur = None
    if cur: runs.append(cur)
    runs = [r for r in runs if r[1] - r[0] + 1 >= 4]
    rep = dict(draft=draft, previs=previs, frames=n, median_mad=mad_m,
               leaks=[dict(from_f=s, to_f=e, from_t=round(s / 24, 2), to_t=round(e / 24, 2)) for s, e in runs],
               verdict='FAIL' if runs else 'PASS', per_frame=rows)
    if out: json.dump(rep, open(out, 'w'), indent=1)
    print(f"{rep['verdict']}  median mad {mad_m:.3f}")
    for l in rep['leaks']: print(f"  LEAK {l['from_t']:.2f}-{l['to_t']:.2f}s (frames {l['from_f']}-{l['to_f']})")
    # compact per-second trace
    for s in range(0, n, 12):
        r = rows[s]; print(f"  t={r['t']:5.2f} mad_rel={r['mad_rel']:.2f} edgecorr={r['edgecorr']:.2f}{'  <LEAK' if r['leak'] else ''}")
    if sheet and runs:
        sel = '+'.join(f'eq(n\\,{(s + e) // 2})' for s, e in runs[:8])
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', draft, '-vf', f"select='{sel}',scale=270:480,tile={min(8, len(runs))}x1", '-frames:v', '1', sheet])
    sys.exit(1 if runs else 0)

if __name__ == '__main__':
    main()
