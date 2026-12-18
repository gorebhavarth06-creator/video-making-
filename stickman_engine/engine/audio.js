/**
 * Interactive audio playback & frame synchronization controller for preview.html.
 * Never used inside headless deterministic renderFrame(); pure HTMLAudioElement sync.
 */

export class AudioSyncController {
  constructor() {
    this._audio = null;
    this._fps = 30;
    this._hasAudio = false;
    this._lastFrame = 0;
    this._endedHandler = null;
  }

  async load(voUrl, fps = 30) {
    this.dispose();
    this._fps = fps || 30;
    this._lastFrame = 0;

    if (!voUrl || typeof Audio === 'undefined') {
      this._hasAudio = false;
      return false;
    }

    const audio = new Audio();
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';

    return new Promise((resolve) => {
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        audio.removeEventListener('loadedmetadata', onReady);
        audio.removeEventListener('canplay', onReady);
        audio.removeEventListener('error', onError);
        this._hasAudio = ok;
        resolve(ok);
      };
      const onReady = () => finish(true);
      const onError = () => finish(false);

      audio.addEventListener('loadedmetadata', onReady);
      audio.addEventListener('canplay', onReady);
      audio.addEventListener('error', onError);

      this._endedHandler = () => {
        this._lastFrame = Math.round((audio.currentTime || 0) * this._fps);
      };
      audio.addEventListener('ended', this._endedHandler);

      this._audio = audio;
      audio.src = voUrl;
      audio.load();
    });
  }

  playFromFrame(frameIndex) {
    this.seekToFrame(frameIndex);
    if (this._audio && this._hasAudio) {
      const p = this._audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    }
  }

  pause() {
    if (this._audio) {
      this._lastFrame = this.getCurrentFrame();
      this._audio.pause();
    }
  }

  seekToFrame(frameIndex) {
    const f = Math.max(0, Math.round(frameIndex || 0));
    this._lastFrame = f;
    if (this._audio && this._hasAudio) {
      const targetTime = f / this._fps;
      const dur = this._audio.duration;
      this._audio.currentTime = Number.isFinite(dur) && dur > 0
        ? Math.min(targetTime, Math.max(0, dur - 0.001))
        : targetTime;
    }
  }

  getCurrentFrame() {
    if (this._audio && this._hasAudio && !this._audio.paused) {
      return Math.max(0, Math.round(this._audio.currentTime * this._fps));
    }
    return this._lastFrame;
  }

  isPlaying() {
    return Boolean(this._audio && this._hasAudio && !this._audio.paused && !this._audio.ended);
  }

  dispose() {
    if (this._audio) {
      try {
        this._audio.pause();
        if (this._endedHandler) {
          this._audio.removeEventListener('ended', this._endedHandler);
        }
        this._audio.removeAttribute('src');
        this._audio.load();
      } catch {
        // Ignore cleanup errors in non-DOM environments
      }
    }
    this._audio = null;
    this._hasAudio = false;
    this._endedHandler = null;
  }
}
