import {
  createMushafStore,
  isLeader,
  useMushafOpen,
  useMushafSync,
  type MushafRoomPort,
  type MushafStore,
} from '@ab/client-core/mushaf';
import { useEffect, useState } from 'react';
import { inRoom } from '../../model/room-presence';
import type { RoomTile } from '../../model/room-types';
import {
  nativeMushafFiles,
  nativeMushafFont,
  nativeMushafPort,
  nativeMushafStorage,
} from '../native';
import type { MushafRoomOptions, RoomMushaf, RoomMushafInput } from './room-mushaf.types';

interface Held {
  identity: string | null;
  mushaf: MushafStore;
}

const isMe = (tile: RoomTile): boolean => tile.local;

const identityIn = ({ snap }: RoomMushafInput): string | null =>
  snap.tiles.find(isMe)?.identity ?? null;

/** The data channel only once this viewer is in the room under a known identity. */
const portWhile = (held: Held, ctx: { input: RoomMushafInput; port: MushafRoomPort }) =>
  held.identity !== null && ctx.input.snap.status === 'connected' ? ctx.port : null;

const storageOf = (options: MushafRoomOptions) => options.storage ?? nativeMushafStorage;

/** A leader's page is kept per room on the phone, so an app restart keeps its marks. */
function hold(identity: string | null, input: RoomMushafInput): Held {
  const me = { identity: identity ?? '', role: input.join.role };
  const saved = { key: input.join.key, storage: storageOf(input.options) };
  return { identity, mushaf: createMushafStore(me, 1, saved) };
}

/** The leader's share button: the admin switch on and our own classroom, not a Meet lesson. */
const mayShare = ({ join, options }: RoomMushafInput): boolean =>
  options.enabled && isLeader(join.role) && !join.meet;

const portsOf = (options: MushafRoomOptions) => ({
  onSaveMarks: options.onSaveMarks ?? null,
  students: options.students ?? [],
  files: options.files ?? nativeMushafFiles,
  font: options.font ?? nativeMushafFont,
});

/** The room was ended for everyone: the leader's saved page has no further use. */
function useForgetWhenEnded(mushaf: MushafStore, input: RoomMushafInput): void {
  const ended = input.snap.status === 'ended';
  useEffect(() => {
    if (ended) mushaf.forgetSaved();
  }, [ended, mushaf]);
}

/**
 * One page store per LiveKit identity (a rejoin is a new identity, so a new store), on the room
 * while connected (the web's use-room-mushaf). The port listens from the first render, so a page
 * pushed the moment this viewer connects waits for the store.
 */
export function useRoomMushaf(input: RoomMushafInput): RoomMushaf {
  const identity = identityIn(input);
  const [port] = useState(() => nativeMushafPort(input.room));
  const [held, setHeld] = useState<Held>(() => hold(identity, input));
  if (held.identity !== identity) setHeld(hold(identity, input));
  const live = portWhile(held, { input, port });
  useMushafSync(held.mushaf, live);
  useForgetWhenEnded(held.mushaf, input);
  const shared = useMushafOpen(held.mushaf);
  return {
    mushaf: held.mushaf,
    open: held.identity !== null && inRoom(input.snap.status) && shared,
    canShare: live !== null && mayShare(input),
    meeting: input.join.meeting,
    ...portsOf(input.options),
  };
}
