import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';

/** A remote guest's camera tile; `over` sets what the test is about. */
export const aTile = (identity: string, over: Partial<TileView> = {}): TileView => ({
  key: identity,
  identity,
  name: identity,
  role: 'guest',
  isLocal: false,
  kind: 'camera',
  speaking: false,
  micOn: false,
  hasVideo: false,
  videoRev: '',
  isBoard: false,
  shareAllowed: false,
  ...over,
});
