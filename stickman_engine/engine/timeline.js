import { clamp } from './easing.js';
import { evaluateTransition } from './transitions.js';

export class FilmTimeline {
  constructor(film, words = null) {
    this.film = film || { fps: 30, width: 1080, height: 1920, shots: [], words: [] };
    this.fps = this.film.fps || 30;
    this.shots = Array.isArray(this.film.shots) ? this.film.shots : [];
    this.words = Array.isArray(words)
      ? words
      : Array.isArray(this.film.words)
        ? this.film.words
        : [];
  }

  get durationSec() {
    if (this.shots.length === 0) return 0;
    return this.shots[this.shots.length - 1].t1;
  }

  get totalFrames() {
    return Math.round(this.durationSec * this.fps);
  }

  _findShotIndex(timeSec) {
    const n = this.shots.length;
    if (n === 0) return -1;
    for (let i = 0; i < n; i++) {
      const s = this.shots[i];
      if (timeSec >= s.t0 - 1e-9 && (timeSec < s.t1 - 1e-9 || i === n - 1)) {
        return i;
      }
    }
    return n - 1;
  }

  _getWordState(frameIndex) {
    if (this.words.length === 0) return null;
    const timeSec = frameIndex / this.fps;
    let activeIdx = -1;
    for (let i = 0; i < this.words.length; i++) {
      const startFrame = Math.round(this.words[i].t0 * this.fps);
      if (frameIndex >= startFrame) {
        activeIdx = i;
      } else {
        break;
      }
    }
    if (activeIdx < 0) return null;
    const w = this.words[activeIdx];
    const isLast = activeIdx === this.words.length - 1;
    if (!isLast && timeSec > w.t1 + 0.45) {
      return null;
    }
    const startFrame = Math.round(w.t0 * this.fps);
    const ageFrames = Math.max(0, frameIndex - startFrame);
    const endSec = w.t1 ?? (w.t0 + 0.2);
    const span = Math.max(0.04, endSec - w.t0);
    const wordProgress = clamp((timeSec - w.t0) / span, 0, 1);
    const isSpokenActive = timeSec >= (w.t0 - 0.025) && timeSec <= (endSec + 0.025);
    return {
      word: w,
      ageFrames,
      wordProgress,
      wordIndex: activeIdx,
      isSpokenActive
    };
  }

  getEndingState(frameIndex) {
    const total = this.totalFrames;
    const ending = this.film.ending || {};
    const holdFrames = ending.holdFrames ?? 6;
    const irisFrames = ending.irisFrames ?? 12;
    const lastWord = this.words.length > 0 ? this.words[this.words.length - 1] : null;
    const rawFreeze = lastWord
      ? Math.round(lastWord.t0 * this.fps)
      : Math.max(0, total - (holdFrames + irisFrames));
    const freezeFrame = total > 0 ? clamp(rawFreeze, 0, Math.max(0, total - 1)) : 0;
    const irisStartFrame = freezeFrame + holdFrames;
    const frozen = frameIndex >= freezeFrame;
    const irisProgress = irisFrames > 0
      ? clamp((frameIndex - irisStartFrame) / irisFrames, 0, 1)
      : (frameIndex >= irisStartFrame ? 1 : 0);

    return {
      frozen,
      freezeFrame,
      holdFrames,
      irisStartFrame,
      irisFrames,
      irisProgress,
      irisTarget: ending.irisTarget ?? [0, 1.1, 0]
    };
  }

  getFrameState(frameIndex) {
    const total = this.totalFrames;
    const clampedFrame = total > 0 ? clamp(Math.round(frameIndex), 0, total - 1) : 0;
    const endingState = this.getEndingState(clampedFrame);
    const wordState = this._getWordState(clampedFrame);

    const evalFrame = endingState.frozen ? endingState.freezeFrame : clampedFrame;
    const evalTime = evalFrame / this.fps;

    const shotIdx = this._findShotIndex(evalTime);
    if (shotIdx < 0) {
      return {
        shot: null,
        prevShot: null,
        nextShot: null,
        localFrame: 0,
        localTime: 0,
        wordState,
        endingState,
        transitionState: evaluateTransition('cut', 0, this.fps)
      };
    }

    const shot = this.shots[shotIdx];
    const prevShot = shotIdx > 0 ? this.shots[shotIdx - 1] : null;
    const nextShot = shotIdx < this.shots.length - 1 ? this.shots[shotIdx + 1] : null;
    const shotStartFrame = Math.round(shot.t0 * this.fps);
    const localFrame = Math.max(0, evalFrame - shotStartFrame);
    const localTime = Math.max(0, evalTime - shot.t0);
    const transitionState = evaluateTransition(shot.transitionIn ?? 'cut', localFrame, this.fps);

    return {
      shot,
      prevShot,
      nextShot,
      localFrame,
      localTime,
      wordState,
      endingState,
      transitionState
    };
  }
}
