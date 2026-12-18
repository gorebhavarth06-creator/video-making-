// "5 Antigravity skills" vertical reel (1080x1920 @30). Timed to content.mp3 (= vo_raw.mp3, 28.24 s) word timestamps.
import React from "react";
import {
  AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, Easing,
} from "remotion";
import { Greybox } from "./Greybox";

export const FPS = 30;
const BG = "#0E0F14", GOLD = "#DCA906", GREY = "#8A8F9C";
const ez = (t: number, a: number, b: number, e = Easing.bezier(0.33, 0, 0.2, 1)) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
const sp = (f: number, at: number, d = 14, s = 200) => spring({ frame: f - Math.round(at * FPS), fps: FPS, config: { damping: d, stiffness: s, mass: 0.6 } });

// ---------------- timing (seconds in content.mp3) ----------------
export const T = {
  hookCards: 1.65, hookPush: 3.31,
  b1: 4.52, b1title: 5.18, b1grey: 6.74, scenes: 7.52, cameras: 8.12, lighting: 8.84,
  b2: 9.68, b2title: 10.48, phone: 11.28, anyvid: 12.28, fbf: 13.13,
  b3: 14.53, b3title: 15.43, strip: 16.93, stamps: [18.79, 19.07, 19.27], md: 19.62,
  b4: 20.03, b4title: 20.82, board: 21.96, arrows: [22.22, 22.56, 23.24, 23.54],
  b5: 24.32, b5title: 25.12, browser: 26.32, flash: 26.84, checks: [27.14, 27.42, 27.64], final: 27.98,
  end: 29.4,
};
export const DURATION = Math.round(T.end * FPS);

const CAPS: [string, number, number][] = [
  ["Here are five", 0.07, 1.0], ["Antigravity skills", 1.01, 1.96], ["that would help you", 1.97, 2.66], ["a lot", 2.67, 3.2], ["in this video.", 3.21, 4.2],
  ["One,", 4.52, 5.17], ["Three.js Skills.", 5.18, 6.6], ["Builds your 3D scenes,", 6.74, 8.1], ["cameras,", 8.12, 8.67], ["and lighting.", 8.68, 9.5],
  ["Two,", 9.68, 10.47], ["Watch.", 10.48, 11.2], ["Your agent watches", 11.28, 12.27], ["any video", 12.28, 13.1], ["frame by frame.", 13.13, 14.35],
  ["Three,", 14.53, 15.42], ["REA Video.", 15.43, 16.8], ["Reverse engineers", 16.93, 17.72], ["any video", 17.73, 18.77], ["shot by shot.", 18.79, 19.9],
  ["Four,", 20.03, 20.81], ["Shot Director.", 20.82, 21.9], ["Real camera language", 21.96, 22.93], ["for every shot.", 22.94, 24.15],
  ["Five,", 24.32, 25.11], ["Web App Testing.", 25.12, 26.2], ["Your agent checks", 26.32, 27.13], ["its own renders.", 27.14, 28.35],
];

const Fonts: React.FC = () => (
  <style>{`
@font-face{font-family:'PoppinsB';src:url('${staticFile("fonts/Poppins-Bold.ttf")}')}
@font-face{font-family:'PoppinsXB';src:url('${staticFile("fonts/Poppins-ExtraBold.ttf")}')}
@font-face{font-family:'JBM';src:url('${staticFile("fonts/JetBrainsMono.ttf")}');font-weight:100 800}
`}</style>
);

// ---------------- captions (gold, 6px black stroke, Poppins Bold 80, centred at y=1540, 3-frame fade) ----------------
const Captions: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const c = CAPS.find(([, a, b]) => t >= a && t < b);
  if (!c) return null;
  const [txt, a, b] = c;
  const o = Math.min(interpolate(f, [a * FPS, a * FPS + 3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    interpolate(f, [b * FPS - 3, b * FPS], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1540 - 60, textAlign: "center", opacity: o }}>
      <span style={{ fontFamily: "PoppinsB", fontSize: 80, color: GOLD, WebkitTextStroke: "12px #000", paintOrder: "stroke fill", letterSpacing: 0.5 }}>{txt}</span>
    </div>
  );
};

// ---------------- section header: gold number badge + white title + grey mono repo id ----------------
const Header: React.FC<{ n: number; title: string; titleAt: number; repo: string; tag?: string; chip?: { text: string; at: number } }> =
  ({ n, title, titleAt, repo, tag, chip }) => {
    const f = useCurrentFrame(); const t = f / FPS;
    const b = sp(f, 0.02, 12, 260);
    const ti = sp(f, titleAt, 16, 220);
    const fs = Math.min(96, Math.floor(880 / (title.length * 0.66)));
    const mono = ez(t, titleAt + 0.1, titleAt + 0.4);
    return (
      <div style={{ position: "absolute", top: 230, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, height: 116 }}>
          <div style={{ width: 104, height: 104, borderRadius: 99, background: GOLD, display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "PoppinsXB", fontSize: 64, color: "#111", transform: `scale(${b})`, boxShadow: "0 0 40px rgba(220,169,6,0.35)" }}>{n}</div>
          <div style={{ fontFamily: "PoppinsXB", fontSize: fs, color: "#fff", whiteSpace: "nowrap", opacity: ti, transform: `translateY(${(1 - ti) * 30}px)` }}>{title}</div>
        </div>
        <div style={{ fontFamily: "JBM", fontWeight: 500, fontSize: 34, color: GREY, marginTop: 8, opacity: mono }}>{repo}</div>
        {tag && <div style={{ fontFamily: "PoppinsB", fontStyle: "italic", fontSize: 30, color: "#C9CCD6", marginTop: 6, opacity: ez(t, titleAt + 0.4, titleAt + 0.7) }}>{tag}</div>}
        {chip && <div style={{ marginTop: 10, padding: "8px 22px", borderRadius: 99, border: `3px solid ${GOLD}`, color: GOLD, fontFamily: "PoppinsB", fontSize: 30,
          transform: `scale(${sp(f, chip.at, 12, 240)})` }}>{chip.text}</div>}
      </div>
    );
  };

// ---------------- transitions ----------------
const Flip: React.FC<{ children: React.ReactNode; from?: [number, number] }> = ({ children, from = [540, 960] }) => {
  const f = useCurrentFrame();
  const p = ez(f / FPS, 0, 0.36, Easing.bezier(0.2, 0.7, 0.2, 1));
  return (
    <AbsoluteFill style={{ perspective: 2200 }}>
      <AbsoluteFill style={{ transformOrigin: `${from[0]}px ${from[1]}px`, transform: `scale(${0.18 + 0.82 * p}) rotateY(${(1 - p) * 180}deg)`,
        backfaceVisibility: "hidden", borderRadius: (1 - p) * 60, overflow: "hidden", border: p < 1 ? `${8 * (1 - p) + 2}px solid ${GOLD}` : "none", background: BG }}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const Whip: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 6], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <AbsoluteFill style={{ transform: `translateX(${(1 - p) * 1080}px) skewX(${(1 - p) * -12}deg)`, filter: `blur(${(1 - p) * 18}px)`, background: BG }}>
      {children}
      {p < 1 && <AbsoluteFill style={{ background: `linear-gradient(90deg, rgba(255,255,255,${0.25 * (1 - p)}), transparent 60%)` }} />}
    </AbsoluteFill>
  );
};

// ---------------- icons ----------------
const IC: Record<string, React.ReactNode> = {
  cube: <><path d="M12 2l9 5v10l-9 5-9-5V7z" /><path d="M3 7l9 5 9-5M12 12v10" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  film: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4" /></>,
  cam: <><path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><circle cx="12" cy="13" r="4" /></>,
  check: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M8 15l2.5 2.5L16 12" /></>,
};
const Icon: React.FC<{ n: string; s: number; c?: string }> = ({ n, s, c = "#fff" }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{IC[n]}</svg>
);
const SKILLS = [
  { n: 1, name: "Three.js Skills", icon: "cube" }, { n: 2, name: "Watch", icon: "eye" }, { n: 3, name: "REA Video", icon: "film" },
  { n: 4, name: "Shot Director", icon: "cam" }, { n: 5, name: "Webapp Testing", icon: "check" },
];

// ---------------- B0 hook ----------------
const Hook: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const push = ez(t, T.hookPush, T.hookPush + 0.6);
  const scrim = ez(t, T.hookCards, T.hookCards + 0.2) * 0.3;
  const frameIn = ez(t, T.hookPush, T.hookPush + 0.25);
  const gold = sp(f, T.hookCards, 12, 260);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ transformOrigin: "50% 0%", transform: `scale(${1.18 * (1 + 0.08 * push)})` }}>
        <OffthreadVideo src={staticFile("hook.mp4")} muted style={{ width: 1080, height: 1920 }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${scrim})` }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(14,15,20,0.85) 0%, rgba(14,15,20,0) 26%, rgba(14,15,20,0) 62%, rgba(14,15,20,0.92) 84%, rgba(14,15,20,1) 90%)" }} />
      {frameIn > 0 && <div style={{ position: "absolute", left: 36, right: 36, top: 180, bottom: 300, border: `6px solid ${GOLD}`, borderRadius: 26, opacity: frameIn,
        transform: `scale(${1.04 - 0.04 * frameIn})` }} />}
      <div style={{ position: "absolute", top: 230, width: "100%", textAlign: "center", fontFamily: "PoppinsXB", lineHeight: 1.02 }}>
        <div style={{ fontSize: 100, color: "#fff", WebkitTextStroke: "8px #000", paintOrder: "stroke fill" }}>5 ANTIGRAVITY</div>
        <div style={{ fontSize: 112, color: GOLD, WebkitTextStroke: "8px #000", paintOrder: "stroke fill", transform: `scale(${gold})`, opacity: Math.min(1, gold * 2) }}>SKILLS</div>
      </div>
      <div style={{ position: "absolute", top: 1100, width: "100%", display: "flex", justifyContent: "center", gap: 20 }}>
        {SKILLS.map((s, i) => {
          const p = sp(f, T.hookCards + i * 0.1, 14, 220);
          return (
            <div key={i} style={{ width: 168, height: 212, borderRadius: 22, background: "rgba(14,15,20,0.82)", border: "3px solid rgba(220,169,6,0.85)",
              transform: `translateY(${(1 - p) * 420}px)`, opacity: Math.min(1, p * 1.5), display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", gap: 18, boxShadow: "0 18px 40px rgba(0,0,0,0.5)" }}>
              <div style={{ fontFamily: "PoppinsXB", fontSize: 44, color: GOLD }}>{s.n}</div>
              <div style={{ width: 72, height: 72, borderRadius: 16, border: "3px dashed rgba(255,255,255,0.35)" }} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------------- B1 three.js skills ----------------
const AG_CROP = [720, 690, 860, 400];
const B1: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const L = (x: number) => x - T.b1;
  const greyAt = L(T.b1grey);
  const W = 980, k = W / AG_CROP[2], H = AG_CROP[3] * k;
  const cmd = "npx skills add cloudai-x/threejs-skills";
  const typed = cmd.slice(0, Math.floor(ez(t, 0.3, 1.85, Easing.linear) * cmd.length));
  const zoom = 1 + 0.7 * ez(t, 0.2, 1.4);
  const ix = (797 - AG_CROP[0]) * k, iy = (1007 - AG_CROP[1]) * k;
  const panelOut = ez(t, greyAt - 0.12, greyAt);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Header n={1} title="THREE.JS SKILLS" titleAt={L(T.b1title)} repo="cloudai-x/threejs-skills" />
      {t < greyAt && <div style={{ position: "absolute", left: 50, top: 700, width: W, height: H, borderRadius: 24, overflow: "hidden",
        border: "2px solid #2A2D38", opacity: 1 - panelOut, boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: `${ix - 30}px ${iy}px`, transform: `scale(${zoom})` }}>
          <div style={{ position: "absolute", width: 1920 * k, height: 1080 * k, left: -AG_CROP[0] * k, top: -AG_CROP[1] * k }}>
            <Img src={staticFile("ag_blank.png")} style={{ width: "100%", height: "100%" }} />
          </div>
          <div style={{ position: "absolute", left: ix, top: iy - 12 * k, fontFamily: "Segoe UI, Arial", fontSize: 17 * k, color: "#E8E8EC", whiteSpace: "nowrap" }}>
            {typed}<span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0 }}>|</span>
          </div>
        </div>
      </div>}
      <Sequence from={Math.round(greyAt * FPS)}>
        <div style={{ position: "absolute", left: 50, top: 500, width: 980, height: 900, borderRadius: 28, overflow: "hidden", border: `3px solid #2A2D38`,
          boxShadow: "0 30px 80px rgba(0,0,0,0.6)", transform: `scale(${0.94 + 0.06 * sp(f - Math.round(greyAt * FPS), 0, 16, 200)})` }}>
          <Greybox width={980} height={900} scenesAt={L(T.scenes) - greyAt} camerasAt={L(T.cameras) - greyAt} lightingAt={L(T.lighting) - greyAt}
            dur={L(T.b2) - greyAt} />
          <div style={{ position: "absolute", left: 18, top: 14, padding: "6px 14px", borderRadius: 10, background: "rgba(0,0,0,0.6)", color: "#fff",
            fontFamily: "JBM", fontSize: 24 }}>three.js · greybox previs</div>
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};

// ---------------- B2 watch ----------------
const TRANSCRIPT = ["00:00  while everyone else runs", "00:02  the other way.", "00:04  Inside a classroom,", "00:06  a 16 year old with a rifle", "00:09  is holding 15 kids."];
const B2: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const L = (x: number) => x - T.b2;
  const ph = sp(f, L(T.phone), 16, 180);
  const ex = L(T.fbf);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Header n={2} title="WATCH" titleAt={L(T.b2title)} repo="bradautomates/claude-video" chip={{ text: "+ Gemini engine", at: L(T.anyvid) }} />
      {t >= L(T.phone) - 0.1 && <div style={{ position: "absolute", left: 60, top: 560, width: 400, height: 720, borderRadius: 48, background: "#000",
        border: "10px solid #23252E", overflow: "hidden", transform: `translateX(${(1 - ph) * -500}px) rotate(${(1 - ph) * -8}deg)`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>
        <Sequence from={Math.round(L(T.phone) * FPS)}>
          <OffthreadVideo src={staticFile("phone.mp4")} muted style={{ width: 380, height: 676, objectFit: "cover", transform: "scale(1.14)", transformOrigin: "50% 0%" }} />
        </Sequence>
        <div style={{ position: "absolute", top: 10, left: "50%", marginLeft: -50, width: 100, height: 24, borderRadius: 99, background: "#000" }} />
      </div>}
      {/* contact sheet cascade */}
      {t >= ex && <div style={{ position: "absolute", left: 500, top: 520, width: 540, height: 880, overflow: "hidden" }}>
        {Array.from({ length: 18 }).map((_, i) => {
          const col = i % 3, row = Math.floor(i / 3);
          const a = ex + i * 0.045;
          const p = sp(f, a, 15, 230);
          const fall = (t - ex) * 60;
          return (
            <div key={i} style={{ position: "absolute", left: col * 178, top: row * 330 - (1 - p) * 500 - fall + 10, width: 168, height: 320,
              borderRadius: 10, overflow: "hidden", opacity: p, border: `2px solid ${i % 4 === 0 ? GOLD : "#2A2D38"}`,
              transform: `rotate(${(1 - p) * (col - 1) * 14}deg)` }}>
              <Img src={staticFile(`tiles/t${String(i).padStart(2, "0")}.jpg`)} style={{ width: 168, height: 358, objectFit: "cover", objectPosition: "top" }} />
            </div>
          );
        })}
      </div>}
      {t >= ex && <div style={{ position: "absolute", left: 60, top: 1300, width: 440 }}>
        {TRANSCRIPT.map((l, i) => {
          const o = ez(t, ex + 0.1 + i * 0.16, ex + 0.2 + i * 0.16);
          return <div key={i} style={{ fontFamily: "JBM", fontSize: 22, color: i === TRANSCRIPT.length - 1 ? GOLD : "#B9BDC9", opacity: o, lineHeight: 1.35 }}>{l}</div>;
        })}
      </div>}
    </AbsoluteFill>
  );
};

// ---------------- B3 REA video ----------------
const STAMPS = ["AI", "3D", "AI"];
const B3: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const L = (x: number) => x - T.b3;
  const st = L(T.strip);
  const slide = ez(t, st, st + 0.6);
  const md = sp(f, L(T.md), 16, 220);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Header n={3} title="R·E·A VIDEO" titleAt={L(T.b3title)} repo="JuneYaooo/rea-video" tag="filmed? AI? code? it tells you" />
      {t >= st && <div style={{ position: "absolute", top: 600, left: 0, width: 1080, height: 520, overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 40, left: interpolate(slide, [0, 1], [1100, -80]) - (t - st) * 14, display: "flex", gap: 14,
          padding: "26px 20px", background: "#16181F", borderTop: "8px dashed #2A2D38", borderBottom: "8px dashed #2A2D38" }}>
          {Array.from({ length: 8 }).map((_, i) => {
            const si = i - 1; // stamps on shots 1,2,3
            const sa = si >= 0 && si < 3 ? L(T.stamps[si]) : 99;
            const s = sp(f, sa, 9, 380);
            return (
              <div key={i} style={{ position: "relative", width: 230, height: 380, borderRadius: 8, overflow: "hidden", border: "2px solid #2A2D38" }}>
                <Img src={staticFile(`shots/s${i}.jpg`)} style={{ width: 230, height: 409, objectFit: "cover", objectPosition: "top" }} />
                <div style={{ position: "absolute", left: 8, top: 6, fontFamily: "JBM", fontSize: 20, color: "#fff", background: "rgba(0,0,0,0.6)", padding: "2px 8px", borderRadius: 6 }}>
                  shot {i + 1}</div>
                {t >= sa && <div style={{ position: "absolute", left: "50%", top: "52%", transform: `translate(-50%,-50%) rotate(-10deg) scale(${2.2 - 1.2 * s})`,
                  opacity: Math.min(1, s * 2), border: "8px solid #E0342C", color: "#E0342C", fontFamily: "PoppinsXB", fontSize: 86, padding: "0 22px",
                  borderRadius: 14, background: "rgba(255,255,255,0.12)", letterSpacing: 2 }}>{STAMPS[si]}</div>}
              </div>
            );
          })}
        </div>
      </div>}
      {t >= L(T.md) && <div style={{ position: "absolute", left: 120, top: 1130 + (1 - md) * 400, width: 840, height: 290, borderRadius: 22, background: "#161922",
        border: `3px solid ${GOLD}`, padding: "22px 30px", boxSizing: "border-box", fontFamily: "JBM", fontSize: 25, color: "#C9CCD6", lineHeight: 1.45 }}>
        <div style={{ color: GOLD, fontWeight: 700 }}># VIDEO.md</div>
        <div>## shot 2 · 0:04–0:06 · <b style={{ color: "#ff6b62" }}>AI</b> · dolly-in</div>
        <div>## shot 3 · 0:06–0:09 · <b style={{ color: "#ff6b62" }}>3D</b> · crane over</div>
        <div>## shot 4 · 0:09–0:12 · <b style={{ color: "#ff6b62" }}>AI</b> · push to face</div>
      </div>}
    </AbsoluteFill>
  );
};

// ---------------- B4 shot director ----------------
const MOVES = [["M01", "orbit"], ["M03", "pull-back"], ["M07", "crane"], ["M09", "arc to profile"]];
const arrowPaths = [
  "M30 300 C 20 160, 200 120, 210 250",       // orbit arc
  "M115 160 L 115 330",                        // pull-back
  "M25 330 C 40 60, 190 60, 210 300",          // crane arc
  "M200 120 C 230 260, 140 340, 40 330",       // arc to profile
];
const heads = [[210, 250, 80], [115, 330, 90], [210, 300, 75], [40, 330, 175]];
const B4: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const L = (x: number) => x - T.b4;
  const bd = L(T.board);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Header n={4} title="SHOT DIRECTOR" titleAt={L(T.b4title)} repo="AustinZ21/cinematic-skills" tag="niche · barely known" />
      {t >= bd - 0.05 && <div style={{ position: "absolute", top: 640, left: 0, width: 1080, display: "flex", justifyContent: "center", gap: 14, transformOrigin: "540px 0px", transform: "scale(1.06)" }}>
        {MOVES.map(([m, lab], i) => {
          const p = sp(f, bd + i * 0.06, 15, 220);
          const dr = ez(t, L(T.arrows[i]), L(T.arrows[i]) + 0.32);
          const [hx, hy, ha] = heads[i];
          return (
            <div key={m} style={{ transform: `translateY(${(1 - p) * 300}px)`, opacity: Math.min(1, p * 1.5) }}>
              <div style={{ position: "relative", width: 240, height: 407, borderRadius: 12, overflow: "hidden", border: `3px solid ${dr > 0.95 ? GOLD : "#2A2D38"}` }}>
                <Img src={staticFile(`moves/${m}.jpg`)} style={{ width: 240, height: 407, objectFit: "cover" }} />
                <svg width={240} height={407} viewBox="0 0 240 407" style={{ position: "absolute", left: 0, top: 0 }}>
                  <path d={arrowPaths[i]} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={14} strokeLinecap="round" pathLength={100} strokeDasharray={100} strokeDashoffset={100 - 100 * dr} />
                  <path d={arrowPaths[i]} fill="none" stroke={GOLD} strokeWidth={8} strokeLinecap="round" pathLength={100} strokeDasharray={100} strokeDashoffset={100 - 100 * dr} />
                  {dr > 0.9 && <polygon points="0,-16 30,0 0,16" fill={GOLD} transform={`translate(${hx},${hy}) rotate(${ha})`} />}
                </svg>
              </div>
              <div style={{ marginTop: 14, textAlign: "center", fontFamily: "JBM", fontSize: 24, color: dr > 0.5 ? GOLD : GREY }}>{m} · {lab}</div>
            </div>
          );
        })}
      </div>}
    </AbsoluteFill>
  );
};

// ---------------- B5 webapp testing + end card ----------------
const B5: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const L = (x: number) => x - T.b5;
  const br = sp(f, L(T.browser), 16, 200);
  const fl = L(T.flash);
  const flash = t >= fl && t < fl + 2 / FPS ? 1 : 0;
  const fin = L(T.final);
  const finP = ez(t, fin, fin + 0.25);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ opacity: 1 - finP }}>
        <Header n={5} title="WEBAPP TESTING" titleAt={L(T.b5title)} repo="anthropics/skills → webapp-testing" />
        {t >= L(T.browser) - 0.05 && <div style={{ position: "absolute", left: 50, top: 520, width: 640, height: 860, borderRadius: 20, overflow: "hidden",
          background: "#1C1E26", border: "2px solid #2E3140", transform: `translateY(${(1 - br) * 500}px)`, boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>
          <div style={{ height: 54, background: "#252833", display: "flex", alignItems: "center", gap: 9, padding: "0 16px" }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 14, height: 14, borderRadius: 99, background: c }} />)}
            <div style={{ marginLeft: 14, flex: 1, height: 32, borderRadius: 8, background: "#151720", color: "#AEB3C2", fontFamily: "JBM", fontSize: 19,
              display: "flex", alignItems: "center", paddingLeft: 12 }}>localhost:5173/previs</div>
          </div>
          <div style={{ position: "absolute", top: 54, left: 0, right: 0, bottom: 0, display: "flex", justifyContent: "center", background: "#0A0B10" }}>
            <Sequence from={Math.round(L(T.browser) * FPS)}>
              <div style={{ width: 452, height: 806, margin: "0 auto" }}>
                <OffthreadVideo src={staticFile("previs.mp4")} muted style={{ width: 452, height: 806 }} />
              </div>
            </Sequence>
          </div>
          {flash > 0 && <AbsoluteFill style={{ background: "#fff" }} />}
        </div>}
        {[0, 1, 2].map((i) => {
          const a = fl + 0.06 + i * 0.12;
          const p = sp(f, a, 13, 260);
          const ck = sp(f, L(T.checks[i]), 10, 320);
          return t >= a && (
            <div key={i} style={{ position: "absolute", left: 730, top: 540 + i * 285, width: 300, height: 262, transform: `translateX(${(1 - p) * -260}px) scale(${0.6 + 0.4 * p})`,
              opacity: p }}>
              <div style={{ width: 300, height: 262, borderRadius: 14, overflow: "hidden", border: `3px solid ${ck > 0.5 ? "#2FBF5A" : "#2E3140"}` }}>
                <Img src={staticFile(`shots/pv${[2, 5, 8][i]}.jpg`)} style={{ width: 300, height: 533, objectFit: "cover", marginTop: -120 }} />
              </div>
              {t >= L(T.checks[i]) && <div style={{ position: "absolute", right: -14, top: -14, width: 62, height: 62, borderRadius: 99, background: "#2FBF5A",
                display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${ck})` }}>
                <svg width="36" height="36" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </div>}
            </div>
          );
        })}
      </AbsoluteFill>
      {t >= fin && <AbsoluteFill style={{ opacity: finP }}>
        <div style={{ position: "absolute", top: 300, width: "100%", textAlign: "center", fontFamily: "PoppinsXB", fontSize: 76, color: "#fff", letterSpacing: 2 }}>
          SAVE THIS <svg width="46" height="52" viewBox="0 0 24 24" style={{ verticalAlign: "-6px" }}><path d="M6 3h12v18l-6-4-6 4z" fill={GOLD} /></svg>
        </div>
        <div style={{ position: "absolute", top: 700, width: "100%", display: "flex", justifyContent: "center", gap: 14 }}>
          {SKILLS.map((s, i) => {
            const p = sp(f, fin + i * 0.05, 14, 240);
            return (
              <div key={i} style={{ width: 198, height: 340, borderRadius: 22, background: "#161922", border: `4px solid ${GOLD}`, boxShadow: "0 0 40px rgba(220,169,6,0.25)",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-evenly", padding: "16px 8px", boxSizing: "border-box",
                transform: `translateY(${(1 - p) * 120}px) scale(${0.85 + 0.15 * p})`, opacity: p }}>
                <div style={{ width: 62, height: 62, borderRadius: 99, background: GOLD, color: "#111", fontFamily: "PoppinsXB", fontSize: 38,
                  display: "flex", alignItems: "center", justifyContent: "center" }}>{s.n}</div>
                <Icon n={s.icon} s={66} />
                <div style={{ fontFamily: "PoppinsB", fontSize: 25, color: "#fff", textAlign: "center", lineHeight: 1.15 }}>{s.name}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>}
    </AbsoluteFill>
  );
};

const at = (s: number) => Math.round(s * FPS);
export const Reel: React.FC = () => (
  <AbsoluteFill style={{ background: BG }}>
    <Fonts />
    <Sequence from={0} durationInFrames={at(T.b1)}><Hook /></Sequence>
    <Sequence from={at(T.b1)} durationInFrames={at(T.b2) - at(T.b1)}><Flip from={[540 - 2 * 188, 1206]}><B1 /></Flip></Sequence>
    <Sequence from={at(T.b2)} durationInFrames={at(T.b3) - at(T.b2)}><Whip><B2 /></Whip></Sequence>
    <Sequence from={at(T.b3)} durationInFrames={at(T.b4) - at(T.b3)}><Flip><B3 /></Flip></Sequence>
    <Sequence from={at(T.b4)} durationInFrames={at(T.b5) - at(T.b4)}><Whip><B4 /></Whip></Sequence>
    <Sequence from={at(T.b5)} durationInFrames={DURATION - at(T.b5)}><Flip><B5 /></Flip></Sequence>
    <Captions />
  </AbsoluteFill>
);
