import { clamp } from './easing.js';

export const TRANSITION_TYPES = [
  'cut',
  'dissolve',
  'screenReveal',
  'throughWindow',
  'followObject',
  'whipPan',
  'flashCut',
  'wipeByForeground'
];

const DEFAULT_DURATION_FRAMES = {
  cut: 0,
  dissolve: 10,
  screenReveal: 12,
  throughWindow: 10,
  followObject: 10,
  whipPan: 6,
  flashCut: 3,
  wipeByForeground: 8
};

/**
 * Evaluates transition state at localFrame within a shot.
 *
 * @param {string|object|null|undefined} transitionIn
 * @param {number} localFrame
 * @param {number} fps
 * @returns {{
 *   type: string,
 *   active: boolean,
 *   progress: number,
 *   needsAuxRender: boolean,
 *   auxRole: string|null,
 *   screenIndex: number,
 *   direction: string,
 *   flashColor: string,
 *   flashAlpha: number,
 *   wipeProgress: number
 * }}
 */
export function evaluateTransition(transitionIn, localFrame = 0, fps = 30) {
  const spec = typeof transitionIn === 'string'
    ? { type: transitionIn }
    : (transitionIn && typeof transitionIn === 'object' ? transitionIn : { type: 'cut' });

  const rawType = spec.type || 'cut';
  const type = TRANSITION_TYPES.includes(rawType) ? rawType : 'cut';
  const frame = Math.max(0, Number.isFinite(localFrame) ? localFrame : 0);
  const scale = Number.isFinite(fps) && fps > 0 ? fps / 30 : 1;

  const baseDefault = DEFAULT_DURATION_FRAMES[type] ?? 0;
  const durationFrames = type === 'cut'
    ? 0
    : Math.max(1, Math.round(
      Number.isFinite(spec.durationFrames)
        ? spec.durationFrames
        : baseDefault * scale
    ));

  const active = durationFrames > 0 && frame < durationFrames;
  const progress = durationFrames > 0 ? clamp(frame / durationFrames, 0, 1) : 1;

  let needsAuxRender = false;
  let auxRole = spec.auxRole ?? null;

  if (type === 'dissolve') {
    needsAuxRender = active;
    auxRole = spec.auxRole ?? 'prev';
  } else if (type === 'screenReveal') {
    needsAuxRender = true;
    auxRole = spec.auxRole ?? 'prev';
  }

  const screenIndex = Number.isInteger(spec.screenIndex) ? spec.screenIndex : 0;
  const direction = spec.direction ?? 'left';
  const flashColor = spec.flashColor ?? '#ffffff';
  const flashAlpha = type === 'flashCut' && active
    ? clamp(1 - frame / durationFrames, 0, 1)
    : 0;
  const wipeProgress = type === 'wipeByForeground'
    ? (active ? progress : 1)
    : progress;

  return {
    type,
    active,
    progress,
    needsAuxRender,
    auxRole,
    screenIndex,
    direction,
    flashColor,
    flashAlpha,
    wipeProgress
  };
}
