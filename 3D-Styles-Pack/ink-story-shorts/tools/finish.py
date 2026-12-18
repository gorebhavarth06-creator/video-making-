"""Finish a take: scale/grade/grain the video, burn gold captions, mix VO + SFX, master to -16 LUFS.
usage: python -I finish.py <edit.json>
edit.json: {
  "video": "path.mp4", "out": "final.mp4", "duration": 10.0, "video_start": 0.0,
  "vo": "vo_placed.wav", "captions": "captions.json",
  "bed": {"file": "sfx/storm.mp3", "db": -20},
  "sfx": [{"file": "sfx/thunder.mp3", "t": 4.6, "db": -8}, ...],
  "grade": "eq=gamma=1.0:saturation=1.0"   (optional ffmpeg filter)
}
All paths relative to the edit.json folder.
"""
import json, os, subprocess, sys

FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts', 'Poppins-Bold.ttf').replace('\\', '/').replace(':', '\\:')
FPS = 24

def main(cfg_path):
    base = os.path.dirname(os.path.abspath(cfg_path))
    cfg = json.load(open(cfg_path, encoding='utf-8'))
    P = lambda p: os.path.join(base, p)
    dur = cfg.get('duration', 10.0)
    caps = json.load(open(P(cfg['captions']), encoding='utf-8')) if cfg.get('captions') else []

    # captions: one drawtext per chunk; appears at t - 1 frame, 3-frame fade-in, holds until the next chunk
    dt = []
    for i, c in enumerate(caps):
        t0 = max(0.0, c['t'] - 1 / FPS)
        t1 = caps[i + 1]['t'] - 1 / FPS if i + 1 < len(caps) else dur
        txt = c['text'].replace('\\', '\\\\').replace("'", "’").replace(':', '\\:').replace(',', '\\,')
        fade = 3 / FPS
        dt.append(
            f"drawtext=fontfile='{FONT}':text='{txt}':fontsize=80:fontcolor=0xDCA906:"
            f"borderw=6:bordercolor=0x0B0B0B:shadowx=3:shadowy=3:shadowcolor=0x000000@0.4:"
            f"x=(w-text_w)/2:y=1540-text_h/2:enable='between(t,{t0:.3f},{t1:.3f})':"
            f"alpha='min(1,(t-{t0:.3f})/{fade:.3f})'")
    vf = [f"trim=start={cfg.get('video_start', 0)}:duration={dur}", "setpts=PTS-STARTPTS",
          "scale=1080:1920:flags=lanczos", f"fps={FPS}"]
    if cfg.get('grade'): vf.append(cfg['grade'])
    vf.append("noise=alls=5:allf=t")  # light film grain, refreshed every frame
    vf += dt
    vf.append("format=yuv420p")

    inputs = ['-i', P(cfg['video']), '-i', P(cfg['vo'])]
    af = ["[1:a]aformat=sample_rates=48000:channel_layouts=stereo,apad[vo]"]
    mix = ['[vo]']
    k = 2
    if cfg.get('bed'):
        b = cfg['bed']
        inputs += ['-stream_loop', '-1', '-i', P(b['file'])]
        af.append(f"[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{dur},volume={b['db']}dB,afade=t=in:d=0.3,afade=t=out:st={dur-0.4}:d=0.4[bed]")
        mix.append('[bed]'); k += 1
    for j, s in enumerate(cfg.get('sfx', [])):
        inputs += ['-i', P(s['file'])]
        ms = int(s['t'] * 1000)
        af.append(f"[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={s.get('db', -10)}dB,adelay={ms}|{ms}[s{j}]")
        mix.append(f'[s{j}]'); k += 1
    af.append(f"{''.join(mix)}amix=inputs={len(mix)}:normalize=0,atrim=0:{dur},"
              f"loudnorm=I=-16:TP=-1.5:LRA=5[aout]")
    out = P(cfg['out'])
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', *inputs,
           '-filter_complex', f"[0:v]{','.join(vf)}[vout];" + ';'.join(af),
           '-map', '[vout]', '-map', '[aout]', '-t', str(dur),
           '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-profile:v', 'high', '-r', str(FPS),
           '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', out]
    r = subprocess.run(cmd)
    if r.returncode: sys.exit(r.returncode)
    # report loudness
    m = subprocess.run(['ffmpeg', '-i', out, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    summ = m[m.rfind('Summary:'):].split('\n')
    print('saved', out); print(' '.join(l.strip() for l in summ if 'I:' in l or 'LRA:' in l))

if __name__ == '__main__':
    main(sys.argv[1])
