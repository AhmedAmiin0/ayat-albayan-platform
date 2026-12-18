import {
  createVideoStore,
  useVideoOpen,
  useVideoSync,
  type VideoStore,
} from '@ab/client-core/video';
import { useState } from 'react';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import { livekitVideoPort } from './livekit-video.adapter';
import type { RoomVideo, RoomVideoInput } from './room-video.types';

interface Held {
  identity: string | null;
  video: VideoStore;
}

const identityIn = (room: RoomController): string | null =>
  room.snap.tiles.find((tile) => tile.isLocal)?.identity ?? null;

/** In our classroom (not a Meet lesson), connected, and known in the room by identity. */
const isLive = ({ room, join }: RoomVideoInput, identity: string | null): boolean =>
  join.meet !== true && identity !== null && room.snap.status === 'connected';

const hold = (identity: string | null, input: RoomVideoInput): Held => ({
  identity,
  video: createVideoStore({ identity: identity ?? '', role: input.join.role }),
});

/**
 * One video store per LiveKit identity (a rejoin is a new identity, so a new store), on the room
 * while connected. The port listens from the first render, so a video
 * pushed the moment this viewer connects waits for the store.
 */
export function useClassroomVideo(input: RoomVideoInput): RoomVideo {
  const { room, options } = input;
  const identity = identityIn(room);
  const [port] = useState(() => livekitVideoPort(room));
  const [held, setHeld] = useState<Held>(() => hold(identity, input));
  if (held.identity !== identity) setHeld(hold(identity, input));
  // Everyone in our classroom follows a video; the switch only hides the entry to start one.
  const live = isLive(input, identity);
  useVideoSync(held.video, live ? port : null);
  const shown = useVideoOpen(held.video);
  return { video: held.video, open: live && shown, enabled: live && options.enabled };
}
