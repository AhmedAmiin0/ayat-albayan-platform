import { canGrantShare } from '@ab/schedule';
import { useEffect, useEffectEvent } from 'react';
import type { RoomTile } from '../model/room-types';
import type { useShareAsks } from './use-share-asks';

const grants = (x: RoomTile): boolean => !x.local && !x.screen && canGrantShare(x.role, 'guest');

/** Who may answer a request now, as one key: a teacher who joins or reloads changes it. */
const grantorsOf = (tiles: readonly RoomTile[]): string =>
  tiles
    .filter(grants)
    .map((x) => x.identity)
    .sort()
    .join(' ');

/**
 * A request sent before any teacher was in the room, or to a teacher whose room has since
 * reloaded, reached no one: it goes again whenever the grantors in the room change.
 */
export function useAskAgain(asks: ReturnType<typeof useShareAsks>, tiles: readonly RoomTile[]) {
  const grantors = grantorsOf(tiles);
  const again = useEffectEvent(() => {
    if (asks.state.mine === 'pending') asks.send({ t: 'request', what: 'screen' });
  });
  useEffect(() => {
    if (grantors !== '') again();
  }, [grantors]);
}
