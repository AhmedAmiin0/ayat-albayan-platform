import {
  createVideoStore,
  useVideoOpen,
  useVideoSync,
  type VideoStore,
} from '@ab/client-core/video';
import { useState } from 'react';
import { nativeVideoPort } from './native-video.adapter';
import type { RoomVideo, RoomVideoInput } from './video.types';

interface Held {
  identity: string | null;
  video: VideoStore;
}

const identityIn = ({ snap }: RoomVideoInput): string | null =>
  snap.tiles.find((tile) => tile.local)?.identity ?? null;

/** In our classroom (not a Meet lesson), connected, and known in the room by identity. */
const isLive = (input: RoomVideoInput, identity: string | null): boolean =>
  !input.join.meet && identity !== null && input.snap.status === 'connected';

const hold = (identity: string | null, input: RoomVideoInput): Held => ({
  identity,
  video: createVideoStore({ identity: identity ?? '', role: input.join.role }),
});

/**
 * One video store per LiveKit identity, on the room while connected (the web's
 * use-classroom-video). The port listens from the first render.
 */
export function usePhoneRoomVideo(input: RoomVideoInput): RoomVideo {
  const identity = identityIn(input);
  const [port] = useState(() => nativeVideoPort(input.room));
  const [held, setHeld] = useState<Held>(() => hold(identity, input));
  if (held.identity !== identity) setHeld(hold(identity, input));
  // Everyone in our classroom follows a video; the switch only hides the entry to start one.
  const live = isLive(input, identity);
  useVideoSync(held.video, live ? port : null);
  const shown = useVideoOpen(held.video);
  return { video: held.video, open: live && shown, enabled: live && input.options.enabled };
}
