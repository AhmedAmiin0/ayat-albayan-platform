import {
  createMushafStore,
  isLeader,
  useMushafOpen,
  useMushafSync,
  type MushafRoomPort,
  type MushafStore,
} from '@ab/client-core/mushaf';
import { targetOfRoom } from '@ab/schedule';
import { useState } from 'react';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import { livekitMushafPort } from '@ab/web-kit/classroom/room/mushaf/livekit-mushaf.adapter';
import { webMushafFiles } from '@ab/web-kit/classroom/room/mushaf/mushaf-files.web.adapter';
import { webMushafFont } from '@ab/web-kit/classroom/room/mushaf/mushaf-font.web.adapter';
import { webMushafStorage } from '@ab/web-kit/classroom/room/mushaf/mushaf-storage.web.adapter';
import type { MushafRoomOptions, RoomMushaf, RoomMushafInput } from './room-mushaf.types';

interface Held {
  identity: string | null;
  mushaf: MushafStore;
}

const isMe = (tile: TileView): boolean => tile.isLocal;

/** This viewer's LiveKit identity, once the room lists the local participant. */
const identityIn = (room: RoomController): string | null =>
  room.snap.tiles.find(isMe)?.identity ?? null;

/** The data channel only once this viewer is in the room under a known identity. */
const portWhile = (held: Held, ctx: { room: RoomController; port: MushafRoomPort }) =>
  held.identity !== null && ctx.room.snap.status === 'connected' ? ctx.port : null;

/** A leader's page is kept per room in this browser, so a reload keeps its marks. */
function hold(identity: string | null, input: RoomMushafInput): Held {
  const me = { identity: identity ?? '', role: input.join.role };
  const saved = { key: input.join.room, storage: input.options.storage ?? webMushafStorage };
  return { identity, mushaf: createMushafStore(me, 1, saved) };
}

/** The leader's share button: the admin switch on and our own classroom, not a Meet lesson. */
const mayShare = ({ join, options }: RoomMushafInput): boolean =>
  options.enabled && isLeader(join.role) && join.meet !== true;

const portsOf = (options: MushafRoomOptions) => ({
  onSaveMarks: options.onSaveMarks ?? null,
  students: options.students ?? [],
  files: options.files ?? webMushafFiles,
  font: options.font ?? webMushafFont,
});

/**
 * One page store per LiveKit identity (a rejoin is a new identity, so a new store), on the room
 * while connected. The port listens from the first render, so a page pushed the moment this
 * viewer connects waits for the store. The page UI loads only once shared.
 */
export function useRoomMushaf(input: RoomMushafInput): RoomMushaf {
  const { room } = input;
  const identity = identityIn(room);
  const [port] = useState(() => livekitMushafPort(room));
  const [held, setHeld] = useState<Held>(() => hold(identity, input));
  if (held.identity !== identity) setHeld(hold(identity, input));
  const live = portWhile(held, { room, port });
  useMushafSync(held.mushaf, live);
  const shared = useMushafOpen(held.mushaf);
  return {
    mushaf: held.mushaf,
    open: live !== null && shared,
    canShare: live !== null && mayShare(input),
    meeting: targetOfRoom(input.join.room)?.kind === 'meeting',
    ...portsOf(input.options),
  };
}
