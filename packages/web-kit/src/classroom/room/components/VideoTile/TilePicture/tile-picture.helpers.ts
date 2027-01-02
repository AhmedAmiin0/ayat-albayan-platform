import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

/** One's own camera shows as in a mirror. */
export const isMirrored = (tile: TileView): boolean => tile.isLocal && tile.kind === 'camera';
