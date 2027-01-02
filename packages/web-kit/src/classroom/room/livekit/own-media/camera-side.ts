import type { CameraSide } from './own-media.types';

interface Sided {
  getSettings?: (() => { facingMode?: string | undefined }) | undefined;
}

/** A computer's camera names no side: like a phone's front one, it looks at the person. */
export const sideOf = (track: Sided | undefined): CameraSide =>
  track?.getSettings?.().facingMode === 'environment' ? 'environment' : 'user';
