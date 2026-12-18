import { buildVaultHall } from './vaultHall.js';
import { buildGalleryDay } from './galleryDay.js';
import { buildBriefingRoom } from './briefingRoom.js';
import { buildControlRoom } from './controlRoom.js';
import { buildTunnelCrossSection } from './tunnelCrossSection.js';
import { buildMacroMechanism } from './macroMechanism.js';
import { buildStreetExterior } from './streetExterior.js';
import { buildSpaceObservatory } from './spaceObservatory.js';

export const SET_BUILDERS = {
  vaultHall: buildVaultHall,
  galleryDay: buildGalleryDay,
  briefingRoom: buildBriefingRoom,
  controlRoom: buildControlRoom,
  tunnelCrossSection: buildTunnelCrossSection,
  macroMechanism: buildMacroMechanism,
  streetExterior: buildStreetExterior,
  spaceObservatory: buildSpaceObservatory
};

export const SET_NAMES = Object.keys(SET_BUILDERS);

const ALIASES = {
  vault: 'vaultHall',
  gallery: 'galleryDay',
  briefing: 'briefingRoom',
  control: 'controlRoom',
  tunnel: 'tunnelCrossSection',
  macro: 'macroMechanism',
  street: 'streetExterior',
  space: 'spaceObservatory'
};

export function buildSet(setName, setOpts = {}, seed = 1) {
  const resolved = SET_BUILDERS[setName] ? setName : (ALIASES[setName] || null);
  if (!resolved) {
    throw new Error(`Unknown set "${setName}". Valid sets: ${SET_NAMES.join(', ')}`);
  }
  const built = SET_BUILDERS[resolved](setOpts || {}, seed >>> 0);
  return {
    group: built.group,
    heroProps: Array.isArray(built.heroProps) ? built.heroProps : [],
    screenMeshes: Array.isArray(built.screenMeshes) ? built.screenMeshes : [],
    foregroundWipers: Array.isArray(built.foregroundWipers) ? built.foregroundWipers : [],
    update: typeof built.update === 'function' ? built.update : () => {},
    dispose: typeof built.dispose === 'function' ? built.dispose : () => {}
  };
}
