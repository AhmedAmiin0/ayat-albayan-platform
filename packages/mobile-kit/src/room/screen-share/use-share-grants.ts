import { canGrantShare, isFamilySide } from '@ab/schedule';
import { useState } from 'react';
import type { RoomTile } from '../model/room-types';
import { classroomError } from '../state/room-failure';
import type { Person, ScreenShareInput, ShareGrants } from './screen-share.types';
import type { useShareAsks } from './use-share-asks';

interface GrantsInput {
  input: ScreenShareInput;
  asks: ReturnType<typeof useShareAsks>;
  enabled: boolean;
}

const personOf = ({ identity, name }: RoomTile): Person => ({ identity, name });
const isCamera = (x: RoomTile): boolean => !x.screen && !x.local;
const isFamilyShare = (x: RoomTile): boolean => x.screen && !x.local && isFamilySide(x.role);

/** The teacher's answers: «سماح» grants through the API, «ليس الآن» tells the room. */
export function useShareGrants({ input, asks, enabled }: GrantsInput): ShareGrants {
  const [error, setError] = useState<string | null>(null);
  const grant = enabled && canGrantShare(input.join.role, 'guest') ? input.grant : null;
  const people = input.snap.tiles.filter(isCamera);
  const settle = (identity: string) => asks.dispatch({ kind: 'settled', identity });
  const apply = (identity: string, allow: boolean) => {
    setError(null);
    grant?.({ identity, allow }).catch((e: unknown) => setError(classroomError(e)));
  };
  const waiting = grant ? asks.state.pending : [];
  return {
    asks: people.filter((x) => waiting.includes(x.identity)).map(personOf),
    sharers: grant ? input.snap.tiles.filter(isFamilyShare).map(personOf) : [],
    error,
    allow: (identity) => {
      settle(identity);
      apply(identity, true);
    },
    notNow: (identity) => {
      setError(null);
      settle(identity);
      asks.send({ t: 'deny', who: identity, what: 'screen' });
    },
    revoke: (identity) => apply(identity, false),
  };
}
