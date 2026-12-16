import {
  createMushafStore,
  isLeader,
  useMushafOpen,
  useMushafSync,
  type MushafRoomPort,
  type MushafStore,
} from '@ab/client-core';
import type { JoinRole } from '@ab/schedule';
import { useState } from 'react';
import type { TileView } from '@ab/web-kit/classroom/room/components/room-types';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import { livekitMushafPort } from '@ab/web-kit/classroom/room/mushaf/livekit-mushaf.adapter';
import { webMushafFiles } from '@ab/web-kit/classroom/room/mushaf/mushaf-files.web.adapter';
import { webMushafFont } from '@ab/web-kit/classroom/room/mushaf/mushaf-font.web.adapter';
import type { MushafRoomOptions, RoomMushaf, RoomMushafInput } from './room-mushaf.types';

interface Held {
  identity: string | null;
  mushaf: MushafStore;
  port: MushafRoomPort;
}

const isMe = (tile: TileView): boolean => tile.isLocal;

/** This viewer's LiveKit identity, once the room lists the local participant. */
const identityIn = (room: RoomController): string | null =>
  room.snap.tiles.find(isMe)?.identity ?? null;

/** The data channel only once this viewer is in the room under a known identity. */
const portWhile = (held: Held, room: RoomController): MushafRoomPort | null =>
  held.identity !== null && room.snap.status === 'connected' ? held.port : null;

function hold(viewer: { identity: string | null; role: JoinRole }, room: RoomController): Held {
  const me = { identity: viewer.identity ?? '', role: viewer.role };
  const port = livekitMushafPort(room);
  return { identity: viewer.identity, mushaf: createMushafStore(me), port };
}

/** The leader's share button: the admin switch on and our own classroom, not a Meet lesson. */
const mayShare = ({ join, options }: RoomMushafInput): boolean =>
  options.enabled && isLeader(join.role) && join.meet !== true;

const portsOf = (options: MushafRoomOptions) => ({
  onSaveMarks: options.onSaveMarks ?? null,
  files: options.files ?? webMushafFiles,
  font: options.font ?? webMushafFont,
});

/**
 * One page store per LiveKit identity (a rejoin is a new identity, so a new store), on the room
 * while connected. The store lives in the room's chunk; the page UI loads only once shared.
 */
export function useRoomMushaf(input: RoomMushafInput): RoomMushaf {
  const { room, join } = input;
  const identity = identityIn(room);
  const [held, setHeld] = useState<Held>(() => hold({ identity, role: join.role }, room));
  if (held.identity !== identity) setHeld(hold({ identity, role: join.role }, room));
  const port = portWhile(held, room);
  useMushafSync(held.mushaf, port);
  const shared = useMushafOpen(held.mushaf);
  return {
    mushaf: held.mushaf,
    open: port !== null && shared,
    canShare: port !== null && mayShare(input),
    ...portsOf(input.options),
  };
}
